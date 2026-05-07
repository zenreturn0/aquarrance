const express = require("express");

module.exports = (db) => {
  const router = express.Router();

  // ================= CREATE IoT DEVICE =================
  // POST /api/iot/devices (requires superadmin authentication)
  // Create a new IoT device with account_id and iot_pin
  router.post("/", (req, res) => {
    const { account_id, iot_pin, device_name, aquarium_id, superadmin_id } = req.body;

    console.log("[CREATE IoT DEVICE]", { account_id, device_name, aquarium_id });

    // 🔒 VALIDATION
    if (!account_id || !iot_pin || !superadmin_id) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: account_id, iot_pin, superadmin_id",
      });
    }

    if (account_id.length < 3 || account_id.length > 50) {
      return res.status(400).json({
        success: false,
        message: "account_id must be between 3 and 50 characters",
      });
    }

    // Validate PIN format: numbers, *, # only
    if (!/^[0-9*#]+$/.test(iot_pin)) {
      return res.status(400).json({
        success: false,
        message: "Invalid PIN format. Use numbers (0-9), * and # only",
      });
    }

    if (iot_pin.length < 4 || iot_pin.length > 50) {
      return res.status(400).json({
        success: false,
        message: "iot_pin must be between 4 and 50 characters",
      });
    }

    // ✅ Verify superadmin exists
    db.query(
      "SELECT superadmin_id FROM superadmins WHERE superadmin_id = ?",
      [superadmin_id],
      (err, superadminResults) => {
        if (err) {
          console.error("[DB ERROR - CHECK SUPERADMIN]", err);
          return res.status(500).json({ success: false, error: err.message });
        }

        if (superadminResults.length === 0) {
          return res.status(403).json({
            success: false,
            message: "Superadmin not found or not authorized",
          });
        }

        // ✅ If aquarium_id provided, verify it exists
        if (aquarium_id) {
          db.query(
            "SELECT aquarium_id FROM aquariums WHERE aquarium_id = ? AND is_active = 1",
            [aquarium_id],
            (err, aquariumResults) => {
              if (err) {
                console.error("[DB ERROR - CHECK AQUARIUM]", err);
                return res.status(500).json({ success: false, error: err.message });
              }

              if (aquariumResults.length === 0) {
                return res.status(404).json({
                  success: false,
                  message: "Aquarium not found or inactive",
                });
              }

              insertIoTDevice(aquarium_id);
            }
          );
        } else {
          insertIoTDevice(null);
        }

        function insertIoTDevice(aqId) {
          const sql = `
            INSERT INTO iot_devices (account_id, iot_pin, device_name, aquarium_id, created_by_superadmin)
            VALUES (?, ?, ?, ?, ?)
          `;

          db.query(
            sql,
            [account_id, iot_pin, device_name || null, aqId, superadmin_id],
            (insertErr, result) => {
              if (insertErr) {
                console.error("[DB ERROR - INSERT IoT DEVICE]", insertErr);

                // Check if it's a duplicate account_id error
                if (insertErr.code === "ER_DUP_ENTRY") {
                  return res.status(409).json({
                    success: false,
                    message: "account_id already exists",
                  });
                }

                return res.status(500).json({
                  success: false,
                  error: insertErr.message,
                });
              }

              console.log("[SUCCESS] IoT Device created:", result.insertId);

              res.status(201).json({
                success: true,
                message: "IoT device created successfully",
                device: {
                  iot_device_id: result.insertId,
                  account_id: account_id,
                  device_name: device_name || null,
                  aquarium_id: aqId,
                },
              });
            }
          );
        }
      }
    );
  });

  // ================= GET ALL IoT DEVICES =================
  // GET /api/iot/devices (requires superadmin authentication)
  // Get list of all IoT devices created by superadmin
  router.get("/", (req, res) => {
    const { superadmin_id } = req.query;

    if (!superadmin_id) {
      return res.status(400).json({
        success: false,
        message: "Missing superadmin_id parameter",
      });
    }

    db.query(
      `SELECT iot_device_id, account_id, device_name, aquarium_id, is_active, last_login, created_at
       FROM iot_devices 
       WHERE created_by_superadmin = ?
       ORDER BY created_at DESC`,
      [superadmin_id],
      (err, results) => {
        if (err) {
          console.error("[DB ERROR - GET IoT DEVICES]", err);
          return res.status(500).json({ success: false, error: err.message });
        }

        res.status(200).json({
          success: true,
          devices: results,
          total: results.length,
        });
      }
    );
  });

  // ================= GET SINGLE IoT DEVICE =================
  // GET /api/iot/devices/:iot_device_id
  router.get("/:iot_device_id", (req, res) => {
    const { iot_device_id } = req.params;

    db.query(
      `SELECT iot_device_id, account_id, device_name, aquarium_id, is_active, last_login, created_at
       FROM iot_devices 
       WHERE iot_device_id = ?`,
      [iot_device_id],
      (err, results) => {
        if (err) {
          console.error("[DB ERROR - GET IoT DEVICE]", err);
          return res.status(500).json({ success: false, error: err.message });
        }

        if (results.length === 0) {
          return res.status(404).json({
            success: false,
            message: "IoT device not found",
          });
        }

        res.status(200).json({
          success: true,
          device: results[0],
        });
      }
    );
  });

  // ================= UPDATE IoT DEVICE =================
  // PUT /api/iot/devices/:iot_device_id
  // Update device name, aquarium, or iot_pin
  router.put("/:iot_device_id", (req, res) => {
    const { iot_device_id } = req.params;
    const { device_name, aquarium_id, iot_pin, superadmin_id } = req.body;

    if (!superadmin_id) {
      return res.status(400).json({
        success: false,
        message: "superadmin_id required",
      });
    }

    // Build dynamic update query
    const updates = [];
    const values = [];

    if (device_name !== undefined) {
      updates.push("device_name = ?");
      values.push(device_name);
    }

    if (aquarium_id !== undefined) {
      updates.push("aquarium_id = ?");
      values.push(aquarium_id);
    }

    if (iot_pin !== undefined) {
      // Validate PIN format: numbers, *, # only
      if (!/^[0-9*#]+$/.test(iot_pin)) {
        return res.status(400).json({
          success: false,
          message: "Invalid PIN format. Use numbers (0-9), * and # only",
        });
      }
      if (iot_pin.length < 4 || iot_pin.length > 50) {
        return res.status(400).json({
          success: false,
          message: "iot_pin must be between 4 and 50 characters",
        });
      }
      updates.push("iot_pin = ?");
      values.push(iot_pin);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No fields to update",
      });
    }

    updates.push("updated_at = CURRENT_TIMESTAMP");
    values.push(iot_device_id);

    const sql = `UPDATE iot_devices SET ${updates.join(", ")} WHERE iot_device_id = ?`;

    db.query(sql, values, (err, result) => {
      if (err) {
        console.error("[DB ERROR - UPDATE IoT DEVICE]", err);
        return res.status(500).json({ success: false, error: err.message });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "IoT device not found",
        });
      }

      res.status(200).json({
        success: true,
        message: "IoT device updated successfully",
      });
    });
  });

  // ================= DELETE IoT DEVICE =================
  // DELETE /api/iot/devices/:iot_device_id
  router.delete("/:iot_device_id", (req, res) => {
    const { iot_device_id } = req.params;
    const { superadmin_id } = req.body;

    if (!superadmin_id) {
      return res.status(400).json({
        success: false,
        message: "superadmin_id required",
      });
    }

    db.query(
      `DELETE FROM iot_devices 
       WHERE iot_device_id = ? AND created_by_superadmin = ?`,
      [iot_device_id, superadmin_id],
      (err, result) => {
        if (err) {
          console.error("[DB ERROR - DELETE IoT DEVICE]", err);
          return res.status(500).json({ success: false, error: err.message });
        }

        if (result.affectedRows === 0) {
          return res.status(404).json({
            success: false,
            message: "IoT device not found or not authorized to delete",
          });
        }

        res.status(200).json({
          success: true,
          message: "IoT device deleted successfully",
        });
      }
    );
  });

  // ================= TOGGLE IoT DEVICE ACTIVE STATUS =================
  // PATCH /api/iot/devices/:iot_device_id/toggle
  // Activate or deactivate device
  router.patch("/:iot_device_id/toggle", (req, res) => {
    const { iot_device_id } = req.params;
    const { is_active, superadmin_id } = req.body;

    if (is_active === undefined || !superadmin_id) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: is_active, superadmin_id",
      });
    }

    db.query(
      `UPDATE iot_devices 
       SET is_active = ?, updated_at = CURRENT_TIMESTAMP 
       WHERE iot_device_id = ? AND created_by_superadmin = ?`,
      [is_active ? 1 : 0, iot_device_id, superadmin_id],
      (err, result) => {
        if (err) {
          console.error("[DB ERROR - TOGGLE IoT DEVICE]", err);
          return res.status(500).json({ success: false, error: err.message });
        }

        if (result.affectedRows === 0) {
          return res.status(404).json({
            success: false,
            message: "IoT device not found or not authorized",
          });
        }

        res.status(200).json({
          success: true,
          message: `IoT device ${is_active ? "activated" : "deactivated"} successfully`,
        });
      }
    );
  });

  return router;
};
