const express = require("express");

module.exports = (db) => {
  const router = express.Router();

  // ================= SET SUPERADMIN IoT PIN =================
  // PUT /api/iot/superadmin/:superadmin_id/pin
  // Set or update IoT PIN for superadmin account
  router.put("/superadmin/:superadmin_id/pin", (req, res) => {
    const { superadmin_id } = req.params;
    const { iot_pin } = req.body;

    console.log("[SET SUPERADMIN IoT PIN]", { superadmin_id });

    // 🔒 VALIDATION
    if (!iot_pin) {
      return res.status(400).json({
        success: false,
        message: "Missing required field: iot_pin",
      });
    }

    // Validate PIN format: numbers, *, # only
    if (!/^[0-9*#]+$/.test(iot_pin)) {
      return res.status(400).json({
        success: false,
        message: "Invalid PIN format. Use numbers (0-9), * and # only",
      });
    }

    if (iot_pin.length < 4 || iot_pin.length > 20) {
      return res.status(400).json({
        success: false,
        message: "PIN must be between 4 and 20 characters",
      });
    }

    // ✅ Verify superadmin exists
    db.query(
      "SELECT superadmin_id FROM superadmins WHERE superadmin_id = ?",
      [superadmin_id],
      (err, results) => {
        if (err) {
          console.error("[DB ERROR - CHECK SUPERADMIN]", err);
          return res.status(500).json({ success: false, error: err.message });
        }

        if (results.length === 0) {
          return res.status(404).json({
            success: false,
            message: "Superadmin not found",
          });
        }

        // ✅ Update PIN
        db.query(
          "UPDATE superadmins SET iot_pin = ?, updated_at = CURRENT_TIMESTAMP WHERE superadmin_id = ?",
          [iot_pin, superadmin_id],
          (updateErr) => {
            if (updateErr) {
              console.error("[DB ERROR - UPDATE SUPERADMIN PIN]", updateErr);
              return res.status(500).json({
                success: false,
                error: updateErr.message,
              });
            }

            console.log("[SUCCESS] Superadmin IoT PIN updated");

            res.status(200).json({
              success: true,
              message: "IoT PIN set successfully",
              superadmin_id: parseInt(superadmin_id),
            });
          }
        );
      }
    );
  });

  // ================= SET ADMIN IoT PIN =================
  // PUT /api/iot/admin/:admin_id/pin
  // Set or update IoT PIN for admin account
  router.put("/admin/:admin_id/pin", (req, res) => {
    const { admin_id } = req.params;
    const { iot_pin } = req.body;

    console.log("[SET ADMIN IoT PIN]", { admin_id });

    // 🔒 VALIDATION
    if (!iot_pin) {
      return res.status(400).json({
        success: false,
        message: "Missing required field: iot_pin",
      });
    }

    // Validate PIN format: numbers, *, # only
    if (!/^[0-9*#]+$/.test(iot_pin)) {
      return res.status(400).json({
        success: false,
        message: "Invalid PIN format. Use numbers (0-9), * and # only",
      });
    }

    if (iot_pin.length < 4 || iot_pin.length > 20) {
      return res.status(400).json({
        success: false,
        message: "PIN must be between 4 and 20 characters",
      });
    }

    // ✅ Verify admin exists
    db.query(
      "SELECT admin_id FROM admins WHERE admin_id = ?",
      [admin_id],
      (err, results) => {
        if (err) {
          console.error("[DB ERROR - CHECK ADMIN]", err);
          return res.status(500).json({ success: false, error: err.message });
        }

        if (results.length === 0) {
          return res.status(404).json({
            success: false,
            message: "Admin not found",
          });
        }

        // ✅ Update PIN
        db.query(
          "UPDATE admins SET iot_pin = ?, updated_at = CURRENT_TIMESTAMP WHERE admin_id = ?",
          [iot_pin, admin_id],
          (updateErr) => {
            if (updateErr) {
              console.error("[DB ERROR - UPDATE ADMIN PIN]", updateErr);
              return res.status(500).json({
                success: false,
                error: updateErr.message,
              });
            }

            console.log("[SUCCESS] Admin IoT PIN updated");

            res.status(200).json({
              success: true,
              message: "IoT PIN set successfully",
              admin_id: parseInt(admin_id),
            });
          }
        );
      }
    );
  });

  // ================= GET SUPERADMIN IoT PIN STATUS =================
  // GET /api/iot/superadmin/:superadmin_id/pin
  router.get("/superadmin/:superadmin_id/pin", (req, res) => {
    const { superadmin_id } = req.params;

    db.query(
      "SELECT superadmin_id, iot_pin FROM superadmins WHERE superadmin_id = ?",
      [superadmin_id],
      (err, results) => {
        if (err) {
          console.error("[DB ERROR - GET SUPERADMIN PIN]", err);
          return res.status(500).json({ success: false, error: err.message });
        }

        if (results.length === 0) {
          return res.status(404).json({
            success: false,
            message: "Superadmin not found",
          });
        }

        const account = results[0];
        res.status(200).json({
          success: true,
          superadmin_id: account.superadmin_id,
          has_iot_pin: !!account.iot_pin,
          iot_pin: account.iot_pin ? "***" : null, // Don't expose actual PIN
        });
      }
    );
  });

  // ================= GET ADMIN IoT PIN STATUS =================
  // GET /api/iot/admin/:admin_id/pin
  router.get("/admin/:admin_id/pin", (req, res) => {
    const { admin_id } = req.params;

    db.query(
      "SELECT admin_id, iot_pin FROM admins WHERE admin_id = ?",
      [admin_id],
      (err, results) => {
        if (err) {
          console.error("[DB ERROR - GET ADMIN PIN]", err);
          return res.status(500).json({ success: false, error: err.message });
        }

        if (results.length === 0) {
          return res.status(404).json({
            success: false,
            message: "Admin not found",
          });
        }

        const account = results[0];
        res.status(200).json({
          success: true,
          admin_id: account.admin_id,
          has_iot_pin: !!account.iot_pin,
          iot_pin: account.iot_pin ? "***" : null, // Don't expose actual PIN
        });
      }
    );
  });

  // ================= CLEAR IoT PIN =================
  // DELETE /api/iot/superadmin/:superadmin_id/pin
  // Remove IoT PIN from superadmin account
  router.delete("/superadmin/:superadmin_id/pin", (req, res) => {
    const { superadmin_id } = req.params;

    db.query(
      "UPDATE superadmins SET iot_pin = NULL, updated_at = CURRENT_TIMESTAMP WHERE superadmin_id = ?",
      [superadmin_id],
      (err, result) => {
        if (err) {
          console.error("[DB ERROR - DELETE SUPERADMIN PIN]", err);
          return res.status(500).json({ success: false, error: err.message });
        }

        if (result.affectedRows === 0) {
          return res.status(404).json({
            success: false,
            message: "Superadmin not found",
          });
        }

        res.status(200).json({
          success: true,
          message: "IoT PIN cleared successfully",
        });
      }
    );
  });

  // ================= CLEAR ADMIN IoT PIN =================
  // DELETE /api/iot/admin/:admin_id/pin
  // Remove IoT PIN from admin account
  router.delete("/admin/:admin_id/pin", (req, res) => {
    const { admin_id } = req.params;

    db.query(
      "UPDATE admins SET iot_pin = NULL, updated_at = CURRENT_TIMESTAMP WHERE admin_id = ?",
      [admin_id],
      (err, result) => {
        if (err) {
          console.error("[DB ERROR - DELETE ADMIN PIN]", err);
          return res.status(500).json({ success: false, error: err.message });
        }

        if (result.affectedRows === 0) {
          return res.status(404).json({
            success: false,
            message: "Admin not found",
          });
        }

        res.status(200).json({
          success: true,
          message: "IoT PIN cleared successfully",
        });
      }
    );
  });

  return router;
};
