const express = require("express");

module.exports = (db) => {
  const router = express.Router();

  // ================= IoT LOGIN WITH ACCOUNT ID + PIN =================
  // POST /api/iot/auth/login
  // Authenticate with account_id (superadmin/admin ID) and iot_pin (password)
  router.post("/login", (req, res) => {
    const { account_id, iot_pin } = req.body;

    console.log("[IoT LOGIN ATTEMPT]", { account_id, iot_pin });

    // 🔒 VALIDATION
    if (!account_id || !iot_pin) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: account_id, iot_pin",
      });
    }

    // Validate PIN format: numbers, *, # only
    if (!/^[0-9*#]+$/.test(iot_pin)) {
      return res.status(400).json({
        success: false,
        message: "Invalid PIN format. Use numbers (0-9), * and # only",
      });
    }

    const accountIdNum = parseInt(account_id);
    if (isNaN(accountIdNum)) {
      return res.status(400).json({
        success: false,
        message: "Invalid account_id. Must be a number",
      });
    }

    // ✅ Check superadmins first
    db.query(
      `SELECT superadmin_id, username, name, iot_pin 
       FROM superadmins 
       WHERE superadmin_id = ?`,
      [accountIdNum],
      (err, superadminResults) => {
        if (err) {
          console.error("[DB ERROR - IoT LOGIN SUPERADMIN]", err);
          return res.status(500).json({ 
            success: false, 
            error: err.message 
          });
        }

        if (superadminResults.length > 0) {
          const account = superadminResults[0];
          
          // Verify PIN matches
          if (account.iot_pin !== iot_pin) {
            return res.status(401).json({
              success: false,
              message: "Invalid IoT PIN",
            });
          }
          
          // Update last login
          db.query(
            "UPDATE superadmins SET updated_at = CURRENT_TIMESTAMP WHERE superadmin_id = ?",
            [account.superadmin_id],
            (updateErr) => {
              if (updateErr) {
                console.error("[DB ERROR - UPDATE SUPERADMIN LOGIN]", updateErr);
              }
            }
          );

          return res.status(200).json({
            success: true,
            message: "IoT device authenticated successfully. Please provide aquarium_id when submitting sensor data.",
            account: {
              account_type: "superadmin",
              account_id: account.superadmin_id,
              username: account.username,
              name: account.name,
            },
            next_step: "Submit sensor data with aquarium_id",
          });
        }

        // ✅ Check admins if not found in superadmins
        db.query(
          `SELECT admin_id, username, name, iot_pin, is_active 
           FROM admins 
           WHERE admin_id = ?`,
          [accountIdNum],
          (err, adminResults) => {
            if (err) {
              console.error("[DB ERROR - IoT LOGIN ADMIN]", err);
              return res.status(500).json({ 
                success: false, 
                error: err.message 
              });
            }

            if (adminResults.length > 0) {
              const account = adminResults[0];
              
              // Check if admin is active
              if (!account.is_active) {
                return res.status(401).json({
                  success: false,
                  message: "Admin account is inactive",
                });
              }

              // Verify PIN matches
              if (account.iot_pin !== iot_pin) {
                return res.status(401).json({
                  success: false,
                  message: "Invalid IoT PIN",
                });
              }
              
              // Update last login
              db.query(
                "UPDATE admins SET updated_at = CURRENT_TIMESTAMP WHERE admin_id = ?",
                [account.admin_id],
                (updateErr) => {
                  if (updateErr) {
                    console.error("[DB ERROR - UPDATE ADMIN LOGIN]", updateErr);
                  }
                }
              );

              return res.status(200).json({
                success: true,
                message: "IoT device authenticated successfully. Please provide aquarium_id when submitting sensor data.",
                account: {
                  account_type: "admin",
                  account_id: account.admin_id,
                  username: account.username,
                  name: account.name,
                },
                next_step: "Submit sensor data with aquarium_id",
              });
            }

            // Account not found
            return res.status(401).json({
              success: false,
              message: "Invalid account_id or IoT PIN",
            });
          }
        );
      }
    );
  });

  // ================= GET ACCOUNT STATUS =================
  // POST /api/iot/auth/status
  // Check account status using account_id and iot_pin
  router.post("/status", (req, res) => {
    const { account_id, iot_pin } = req.body;

    console.log("[IoT STATUS CHECK]", { account_id });

    if (!account_id || !iot_pin) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: account_id, iot_pin",
      });
    }

    const accountIdNum = parseInt(account_id);
    if (isNaN(accountIdNum)) {
      return res.status(400).json({
        success: false,
        message: "Invalid account_id. Must be a number",
      });
    }

    // Check superadmins
    db.query(
      `SELECT superadmin_id, username, name, iot_pin 
       FROM superadmins 
       WHERE superadmin_id = ?`,
      [accountIdNum],
      (err, superadminResults) => {
        if (err) {
          console.error("[DB ERROR - STATUS SUPERADMIN]", err);
          return res.status(500).json({ 
            success: false, 
            error: err.message 
          });
        }

        if (superadminResults.length > 0) {
          const account = superadminResults[0];
          
          if (account.iot_pin !== iot_pin) {
            return res.status(401).json({
              success: false,
              message: "Invalid IoT PIN",
            });
          }
          
          return res.status(200).json({
            success: true,
            account: {
              account_type: "superadmin",
              account_id: account.superadmin_id,
              username: account.username,
              name: account.name,
              status: "active",
            },
          });
        }

        // Check admins
        db.query(
          `SELECT admin_id, username, name, iot_pin, is_active 
           FROM admins 
           WHERE admin_id = ?`,
          [accountIdNum],
          (err, adminResults) => {
            if (err) {
              console.error("[DB ERROR - STATUS ADMIN]", err);
              return res.status(500).json({ 
                success: false, 
                error: err.message 
              });
            }

            if (adminResults.length > 0) {
              const account = adminResults[0];
              
              if (account.iot_pin !== iot_pin) {
                return res.status(401).json({
                  success: false,
                  message: "Invalid IoT PIN",
                });
              }
              
              return res.status(200).json({
                success: true,
                account: {
                  account_type: "admin",
                  account_id: account.admin_id,
                  username: account.username,
                  name: account.name,
                  status: account.is_active ? "active" : "inactive",
                },
              });
            }

            return res.status(401).json({
              success: false,
              message: "Invalid account_id or IoT PIN",
            });
          }
        );
      }
    );
  });

  // ================= SET AQUARIUM ID =================
  // POST /api/iot/auth/set-aquarium
  // After successful login, device can set the target aquarium_id for sensor submissions
  router.post("/set-aquarium", (req, res) => {
    const { account_id, iot_pin, aquarium_id } = req.body;

    console.log("[IoT SET AQUARIUM]", { account_id, aquarium_id });

    if (!account_id || !iot_pin || !aquarium_id) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: account_id, iot_pin, aquarium_id",
      });
    }

    const accountIdNum = parseInt(account_id);
    const aqId = parseInt(aquarium_id);

    if (isNaN(accountIdNum)) {
      return res.status(400).json({
        success: false,
        message: "Invalid account_id. Must be a number",
      });
    }

    if (isNaN(aqId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid aquarium_id. Must be a number",
      });
    }

    // ✅ Authenticate first (superadmin or admin)
    db.query(
      `SELECT superadmin_id, iot_pin FROM superadmins WHERE superadmin_id = ?`,
      [accountIdNum],
      (err, superadminResults) => {
        if (err) {
          console.error("[DB ERROR - SET AQUARIUM SUPERADMIN]", err);
          return res.status(500).json({ success: false, error: err.message });
        }

        if (superadminResults.length > 0) {
          const account = superadminResults[0];
          if (account.iot_pin !== iot_pin) {
            return res.status(401).json({
              success: false,
              message: "Invalid IoT PIN",
            });
          }

          // Verify aquarium exists
          return verifyAndSetAquarium(aqId, "superadmin");
        }

        // Check admins
        db.query(
          `SELECT admin_id, iot_pin, is_active FROM admins WHERE admin_id = ?`,
          [accountIdNum],
          (err, adminResults) => {
            if (err) {
              console.error("[DB ERROR - SET AQUARIUM ADMIN]", err);
              return res.status(500).json({ success: false, error: err.message });
            }

            if (adminResults.length > 0) {
              const account = adminResults[0];

              if (!account.is_active) {
                return res.status(401).json({
                  success: false,
                  message: "Admin account is inactive",
                });
              }

              if (account.iot_pin !== iot_pin) {
                return res.status(401).json({
                  success: false,
                  message: "Invalid IoT PIN",
                });
              }

              // For admins, check if they have access to this aquarium
              return verifyAdminAquariumAccess(accountIdNum, aqId);
            }

            return res.status(401).json({
              success: false,
              message: "Invalid account_id or IoT PIN",
            });
          }
        );
      }
    );

    function verifyAdminAquariumAccess(adminId, aquariumId) {
      db.query(
        `SELECT aquarium_id FROM admin_aquariums 
         WHERE admin_id = ? AND aquarium_id = ?`,
        [adminId, aquariumId],
        (err, results) => {
          if (err) {
            console.error("[DB ERROR - CHECK ADMIN ACCESS]", err);
            return res.status(500).json({ success: false, error: err.message });
          }

          if (results.length === 0) {
            return res.status(403).json({
              success: false,
              message: "Admin does not have access to this aquarium",
            });
          }

          verifyAndSetAquarium(aquariumId, "admin");
        }
      );
    }

    function verifyAndSetAquarium(aquariumId, accountType) {
      db.query(
        `SELECT aquarium_id FROM aquariums WHERE aquarium_id = ? AND is_active = TRUE`,
        [aquariumId],
        (err, results) => {
          if (err) {
            console.error("[DB ERROR - CHECK AQUARIUM]", err);
            return res.status(500).json({ success: false, error: err.message });
          }

          if (results.length === 0) {
            return res.status(404).json({
              success: false,
              message: "Aquarium not found or inactive",
            });
          }

          return res.status(200).json({
            success: true,
            message: `Aquarium ID set successfully. Ready to submit sensor data.`,
            aquarium_id: aquariumId,
            account_type: accountType,
            next_step: "POST sensor data to /api/sensors with account_id, iot_pin, aquarium_id, sensor, value",
          });
        }
      );
    }
  });

  return router;
};
