const express = require("express");

module.exports = (db) => {
  const router = express.Router();

  // GET /api/sensors - list active aquariums
  router.get("/", (req, res) => {
    db.query(
      "SELECT aquarium_id, name FROM aquariums WHERE is_active = TRUE ORDER BY aquarium_id",
      (err, results) => {
        if (err) {
          console.error("[DB ERROR - GET AQUARIUMS]", err);
          return res.status(500).json({ error: err.message });
        }

        res.json({
          message: "Valid aquariums",
          aquariums: results,
        });
      }
    );
  });

  // GET /api/sensors/readings
  router.get("/readings", (req, res) => {
    db.query(
      `
      SELECT sr.reading_id, sr.aquarium_id, a.name AS aquarium_name,
             sr.sensor, sr.value, sr.created_at
      FROM sensor_readings sr
      LEFT JOIN aquariums a ON sr.aquarium_id = a.aquarium_id
      ORDER BY sr.created_at DESC
      LIMIT 50
    `,
      (err, results) => {
        if (err) {
          console.error("[DB ERROR - GET READINGS]", err);
          return res.status(500).json({ error: err.message });
        }

        res.json({
          total: results.length,
          readings: results,
        });
      }
    );
  });

  // POST /api/sensors
  // IoT Device Submission: Send sensor data with authentication
  // Required fields: account_id, iot_pin, sensor, value
  // account_id: superadmin_id or admin_id
  // iot_pin: password (numbers/*/# only)
  router.post("/", (req, res) => {
    let { account_id, iot_pin, sensor, value, aquarium_id } = req.body;

    console.log("[SENSOR POST RECEIVED]", { account_id, sensor, value });

    // 🔒 VALIDATION
    if (!iot_pin || !sensor || value === undefined) {
      return res.status(400).json({
        message: "Missing required fields: iot_pin, sensor, value",
      });
    }

    // Validate PIN format: numbers, *, # only
    if (!/^[0-9*#]+$/.test(iot_pin)) {
      return res.status(400).json({
        message: "Invalid PIN format. Use numbers (0-9), * and # only",
      });
    }

    if (sensor.length > 50) {
      return res.status(400).json({
        message: "Sensor name too long (max 50 characters)",
      });
    }

    // convert value to proper type
value = parseFloat(value);
if (isNaN(value)) {
  return res.status(400).json({
    message: "Invalid value (must be a number)",
  });
}

// Format value based on sensor type
  const sensorLower = sensor.toLowerCase();
  if (sensorLower === "ph") {
    value = parseFloat(value.toFixed(2));
  } else if (sensorLower === "ammonia" || sensorLower === "turbidity" || sensorLower === "tds") {
    value = parseFloat(value.toFixed(2)); // stored as ppm/ntu, 2 decimal
  } else if (sensorLower === "temperature") {
    value = parseFloat(value.toFixed(2)); // stored as °C, 2 decimal
  }

    const accountIdNum = parseInt(account_id);
    if (isNaN(accountIdNum)) {
      return res.status(400).json({
        message: "Invalid account_id. Must be a number",
      });
    }

    // ✅ AUTHENTICATE: Check superadmins first
    db.query(
      `SELECT superadmin_id, iot_pin FROM superadmins WHERE iot_pin = ? LIMIT 1`,
      [iot_pin],
      (err, superadminResults) => {
        if (err) {
          console.error("[DB ERROR - AUTH SUPERADMIN]", err);
          return res.status(500).json({ error: err.message });
        }

        if (superadminResults.length > 0) {
          const account = superadminResults[0];
          
          // Verify PIN
          if (account.iot_pin !== iot_pin) {
            return res.status(401).json({
              message: "Invalid IoT PIN",
            });
          }
          
          // Superadmin found and PIN valid
          return submitSensorData(accountIdNum, null, "superadmin");
        }

        // ✅ AUTHENTICATE: Check admins
        db.query(
          `SELECT admin_id, iot_pin, is_active FROM admins WHERE iot_pin = ? LIMIT 1`,
          [iot_pin],
          (err, adminResults) => {
            if (err) {
              console.error("[DB ERROR - AUTH ADMIN]", err);
              return res.status(500).json({ error: err.message });
            }

            if (adminResults.length > 0) {
              const account = adminResults[0];
              
              // Check if admin is active
              if (!account.is_active) {
                return res.status(401).json({
                  message: "Admin account is inactive",
                });
              }

              // Verify PIN
              if (account.iot_pin !== iot_pin) {
                return res.status(401).json({
                  message: "Invalid IoT PIN",
                });
              }
              
              // Admin found and PIN valid - get their assigned aquarium
              db.query(
                `SELECT aquarium_id FROM admin_aquariums WHERE admin_id = ? LIMIT 1`,
                [accountIdNum],
                (err, aquariumResults) => {
                  if (err) {
                    console.error("[DB ERROR - GET ADMIN AQUARIUM]", err);
                    return res.status(500).json({ error: err.message });
                  }

                  const assignedAquariumId = aquariumResults.length > 0 ? aquariumResults[0].aquarium_id : null;
                  return submitSensorData(accountIdNum, assignedAquariumId, "admin");
                }
              );
              return;
            }

            // Account not found
            return res.status(401).json({
              message: "Invalid account_id or IoT PIN",
            });
          }
        );
      }
    );

    function submitSensorData(accountId, assignedAquariumId, accountType) {
      const finalAquariumId = aquarium_id || assignedAquariumId;

      if (!finalAquariumId) {
        return res.status(400).json({
          message: `${accountType === 'admin' ? 'Admin' : 'Superadmin'} has no assigned aquarium and none provided in request`,
        });
      }

      // Convert to int
      const aqId = parseInt(finalAquariumId);
      if (isNaN(aqId)) {
        return res.status(400).json({
          message: "Invalid aquarium_id (must be integer)",
        });
      }

      // ✅ Check if aquarium exists and is active
      db.query(
        "SELECT aquarium_id FROM aquariums WHERE aquarium_id = ? AND is_active = TRUE",
        [aqId],
        (err, results) => {
          if (err) {
            console.error("[DB ERROR - CHECK AQUARIUM]", err);
            return res.status(500).json({ error: err.message });
          }

          if (results.length === 0) {
            return res.status(404).json({
              message: "Aquarium not found or inactive",
            });
          }

          // ✅ Insert sensor data
          const sql = `
            INSERT INTO sensor_readings (aquarium_id, sensor, value)
            VALUES (?, ?, ?)
          `;

          db.query(sql, [aqId, sensor, value], (insertErr, result) => {
            if (insertErr) {
              console.error("[DB ERROR - INSERT]", insertErr);
              return res.status(500).json({
                message: "Database insert failed",
                error: insertErr.message,
              });
            }

            console.log("[SUCCESS] Sensor reading saved - ID:", result.insertId);

            res.status(201).json({
              message: "Sensor data saved successfully",
              insertId: result.insertId,
              aquarium_id: aqId,
              sensor: sensor,
              value: value,
              submitted_by: accountType,
            });
          });
        }
      );
    }
  });

  return router;
};