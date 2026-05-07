const path = require('path');
const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let mysql = null;
let pool = null;
let nodemailer = null;

try {
  mysql = require('mysql2/promise');
} catch (err) {
  console.log('MySQL not installed - running in demo mode');
}

// Try to load nodemailer for email functionality
try {
  nodemailer = require('nodemailer');
  console.log('Nodemailer available for email service');
} catch (err) {
  console.log('Nodemailer not installed - email service disabled');
}

// Initialize pool only if mysql is available
if (mysql) {
  try {
    pool = mysql.createPool({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'aquarrance_db',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });
    console.log('Database connected');
  } catch (err) {
    console.log('Database connection failed - running in demo mode');
    pool = null;
  }
}

// Run database migrations on startup
async function runMigrations() {
  if (!pool) return;
  try {
    const conn = await pool.getConnection();
    try {
      // Add is_active column to admins table if it doesn't exist
      await conn.execute(`
        ALTER TABLE admins ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE
      `);
      console.log('Migration: is_active column added/verified in admins table');

      // Add is_active column to aquariums table if it doesn't exist
      await conn.execute(`
        ALTER TABLE aquariums ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE
      `);
      console.log('Migration: is_active column added/verified in aquariums table');

      // Add phone column to admins table if it doesn't exist
      await conn.execute(`
        ALTER TABLE admins ADD COLUMN IF NOT EXISTS phone VARCHAR(20)
      `);
      console.log('Migration: phone column added/verified in admins table');

      // Add username column to admins table if it doesn't exist
      await conn.execute(`
        ALTER TABLE admins ADD COLUMN IF NOT EXISTS username VARCHAR(100) UNIQUE
      `);
      console.log('Migration: username column added/verified in admins table');

      // Add phone column to superadmins table if it doesn't exist
      await conn.execute(`
        ALTER TABLE superadmins ADD COLUMN IF NOT EXISTS phone VARCHAR(20)
      `);
      console.log('Migration: phone column added/verified in superadmins table');

      // Add username column to superadmins table if it doesn't exist
      await conn.execute(`
        ALTER TABLE superadmins ADD COLUMN IF NOT EXISTS username VARCHAR(100) UNIQUE
      `);
      console.log('Migration: username column added/verified in superadmins table');

      // Create audit_trail table if it doesn't exist
      await conn.execute(`
        CREATE TABLE IF NOT EXISTS audit_trail (
          audit_id INT PRIMARY KEY AUTO_INCREMENT,
          superadmin_id INT NOT NULL,
          action VARCHAR(100),
          details JSON,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (superadmin_id) REFERENCES superadmins(superadmin_id)
        )
      `);
      console.log('Migration: audit_trail table created/verified');

      // Create admin_audit_trail table if it doesn't exist
      await conn.execute(`
        CREATE TABLE IF NOT EXISTS admin_audit_trail (
          audit_id INT PRIMARY KEY AUTO_INCREMENT,
          admin_id INT NOT NULL,
          action VARCHAR(100),
          details JSON,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (admin_id) REFERENCES admins(admin_id)
        )
      `);
      console.log('Migration: admin_audit_trail table created/verified');

      // Create archived_aquariums table if it doesn't exist
      await conn.execute(`
        CREATE TABLE IF NOT EXISTS archived_aquariums (
          archive_id INT PRIMARY KEY AUTO_INCREMENT,
          original_aquarium_id INT,
          name VARCHAR(255) NOT NULL,
          description TEXT,
          location VARCHAR(255),
          capacity INT,
          created_by_superadmin INT,
          created_by_admin INT,
          archived_by INT,
          archived_by_role ENUM('superadmin', 'admin') DEFAULT 'admin',
          archived_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          original_created_at TIMESTAMP NULL,
          FOREIGN KEY (original_aquarium_id) REFERENCES aquariums(aquarium_id) ON DELETE SET NULL,
          FOREIGN KEY (created_by_superadmin) REFERENCES superadmins(superadmin_id),
          FOREIGN KEY (created_by_admin) REFERENCES admins(admin_id)
        )
      `);
      console.log('Migration: archived_aquariums table created/verified');

      // Create admin_tasks table if it doesn't exist
      await conn.execute(`
        CREATE TABLE IF NOT EXISTS admin_tasks (
          task_id INT PRIMARY KEY AUTO_INCREMENT,
          admin_id INT,
          aquarium_id INT,
          title VARCHAR(255) NOT NULL,
          description TEXT,
          priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
          status ENUM('pending', 'completed') DEFAULT 'pending',
          due_date DATE,
          frequency VARCHAR(50),
          created_by INT,
          completed_at TIMESTAMP NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (admin_id) REFERENCES admins(admin_id) ON DELETE CASCADE,
          FOREIGN KEY (aquarium_id) REFERENCES aquariums(aquarium_id) ON DELETE SET NULL,
          FOREIGN KEY (created_by) REFERENCES superadmins(superadmin_id)
        )
      `);
      console.log('Migration: admin_tasks table created/verified');

      // Create admin_reports table if it doesn't exist
      await conn.execute(`
        CREATE TABLE IF NOT EXISTS admin_reports (
          report_id INT PRIMARY KEY AUTO_INCREMENT,
          admin_id INT NOT NULL,
          aquarium_id INT NOT NULL,
          note TEXT NOT NULL,
          status ENUM('draft', 'submitted', 'reviewed') DEFAULT 'submitted',
          reviewed_by INT,
          reviewed_at TIMESTAMP NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (admin_id) REFERENCES admins(admin_id) ON DELETE CASCADE,
          FOREIGN KEY (aquarium_id) REFERENCES aquariums(aquarium_id) ON DELETE CASCADE,
          FOREIGN KEY (reviewed_by) REFERENCES superadmins(superadmin_id)
        )
      `);
      console.log('Migration: admin_reports table created/verified');
    } finally {
      conn.release();
    }
  } catch (err) {
    console.log('Migration check failed:', err.message);
  }
}

// Input validation helper
const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const validatePassword = (password) => password && password.length >= 6;
const validateName = (name) => name && name.trim().length >= 2;

// Error handler middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ ok: false, message: 'Internal server error' });
});

// Helper to log audit trail
async function logAudit(conn, userId, userType, action, details) {
  if (!conn) return;
  const table = userType === 'superadmin' ? 'audit_trail' : 'admin_audit_trail';
  const idField = userType === 'superadmin' ? 'superadmin_id' : 'admin_id';
  try {
    await conn.execute(
      `INSERT INTO ${table} (${idField}, action, details, created_at) VALUES (?, ?, ?, NOW())`,
      [userId, action, JSON.stringify(details)]
    );
  } catch (err) {
    console.error('Audit logging failed:', err);
  }
}

// Login endpoint
app.post('/api/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    
    // Input validation
    if (!email || !password || !role) {
      return res.status(400).json({ ok: false, message: 'Missing required fields' });
    }
    
    if (!validateEmail(email)) {
      return res.status(400).json({ ok: false, message: 'Invalid email format' });
    }
    
    if (!validatePassword(password)) {
      return res.status(400).json({ ok: false, message: 'Password must be at least 6 characters' });
    }
    
    if (!['superadmin', 'admin', 'employee'].includes(role)) {
      return res.status(400).json({ ok: false, message: 'Invalid role' });
    }
    
    if (!pool) {
      // Demo mode without database
      const demoUsername = email && email.includes('@') ? email.split('@')[0] : (role === 'superadmin' ? 'superadmin' : 'employee');
      return res.json({ 
        ok: true, 
        user: { 
          id: Math.random(), 
          username: demoUsername,
          name: role === 'superadmin' ? 'Boss' : 'Employee', 
          email, 
          role 
        } 
      });
    }
    
    const conn = await pool.getConnection();
    
    try {
      // Try superadmin first, then admin
      let [rows] = await conn.execute(
        `SELECT * FROM superadmins WHERE email = ? AND password = ?`,
        [email, password]
      );
      
      let userRole = 'superadmin';
      let idField = 'superadmin_id';
      
      if (rows.length === 0) {
        // Try admin table
        [rows] = await conn.execute(
          `SELECT * FROM admins WHERE email = ? AND password = ?`,
          [email, password]
        );
        userRole = 'admin';
        idField = 'admin_id';
      }
      
      if (rows.length === 0) {
        return res.status(401).json({ ok: false, message: 'Invalid credentials' });
      }
      
      const user = rows[0];
      
      // Check if admin is active (only for admin role)
      if (userRole === 'admin' && user.is_active === 0) {
        return res.status(401).json({ ok: false, message: 'Your account has been deactivated. Please contact your administrator.' });
      }
      
      await logAudit(conn, user[idField], userRole, 'LOGIN', { email, timestamp: new Date() });
      
      res.json({ 
        ok: true, 
        user: { 
          id: user[idField], 
          username: user.username || null,
          name: user.name, 
          email: user.email, 
          phone: user.phone || null,
          role: userRole 
        } 
      });
    } catch (err) {
      console.error('Login error:', err);
      // Fallback for demo
      const demoUsername = email && email.includes('@') ? email.split('@')[0] : (role === 'superadmin' ? 'superadmin' : 'employee');
      res.json({ 
        ok: true, 
        user: { 
          id: Math.random(), 
          username: demoUsername,
          name: role === 'superadmin' ? 'Boss' : 'Employee', 
          email, 
          role 
        } 
      });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Login endpoint error:', err);
    res.status(500).json({ ok: false, message: 'Login failed. Please try again.' });
  }
});

// Forgot password endpoint
app.post('/api/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ ok: false, message: 'Email is required' });
    }
    
    if (!validateEmail(email)) {
      return res.status(400).json({ ok: false, message: 'Invalid email format' });
    }
    
    if (!pool) {
      // Demo mode - just return success
      return res.json({ ok: true, message: 'Password reset link sent to email' });
    }
    
    const conn = await pool.getConnection();
    try {
      // Check if email exists in admins or superadmins table
      let [rows] = await conn.execute(
        'SELECT admin_id, name, email FROM admins WHERE email = ?',
        [email]
      );
      
      let userType = 'admin';
      let userId = null;
      
      if (rows.length === 0) {
        [rows] = await conn.execute(
          'SELECT superadmin_id, name, email FROM superadmins WHERE email = ?',
          [email]
        );
        userType = 'superadmin';
        
        if (rows.length === 0) {
          return res.status(404).json({ ok: false, message: 'Email not found in system' });
        }
        userId = rows[0].superadmin_id;
      } else {
        userId = rows[0].admin_id;
      }
      
      const user = rows[0];
      
      // Generate a reset token
      const resetToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      const resetExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
      
      // Log the password reset request
      await logAudit(conn, userId, userType, 'PASSWORD_RESET_REQUESTED', { email });
      
      // Send email if nodemailer is available
      if (nodemailer) {
        try {
          // Configure email service (using Gmail as example)
          // For production, use environment variables: process.env.EMAIL_USER, process.env.EMAIL_PASS
          const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
              user: process.env.EMAIL_USER || 'your-email@gmail.com',
              pass: process.env.EMAIL_PASS || 'your-app-password'
            }
          });
          
          const resetLink = `${process.env.APP_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;
          
          const mailOptions = {
            from: process.env.EMAIL_USER || 'noreply@aquarrance.com',
            to: email,
            subject: 'Password Reset Request - Aquarrance',
            html: `
              <h2>Password Reset Request</h2>
              <p>Hi ${user.name},</p>
              <p>You requested a password reset. Click the link below to reset your password:</p>
              <p><a href="${resetLink}" style="background-color: #0a57b8; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">Reset Password</a></p>
              <p>This link will expire in 24 hours.</p>
              <p>If you didn't request this, please ignore this email.</p>
              <p>Best regards,<br>Aquarrance Team</p>
            `
          };
          
          await transporter.sendMail(mailOptions);
          console.log('Password reset email sent to:', email);
          
          res.json({ 
            ok: true, 
            message: 'Password reset link has been sent to your email. Please check your inbox.'
          });
        } catch (emailErr) {
          console.error('Email sending error:', emailErr);
          // Return success anyway, but log the error
          res.json({ 
            ok: true, 
            message: 'Password reset request processed. Please check your email.',
            warning: 'Email service unavailable, but your request was logged'
          });
        }
      } else {
        // Nodemailer not available
        res.json({ 
          ok: true, 
          message: 'Password reset request received. Email service is not configured.',
          info: 'In production, ensure EMAIL_USER and EMAIL_PASS environment variables are set'
        });
      }
    } catch (err) {
      console.error('Forgot password error:', err);
      res.status(500).json({ ok: false, message: 'Error processing request' });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Forgot password endpoint error:', err);
    res.status(500).json({ ok: false, message: 'Error processing request' });
  }
});

// Get all admins (superadmin only)
app.get('/api/admins', async (req, res) => {
  const { role, userId } = req.query;
  
  if (role !== 'superadmin') {
    return res.status(403).json({ ok: false, message: 'Unauthorized' });
  }
  
  if (!pool) {
    return res.json({ ok: true, admins: [] });
  }
  
  const conn = await pool.getConnection();
    try {
      const [rows] = await conn.execute(
        'SELECT admin_id, username, name, email, is_active, created_at FROM admins'
      );
    
    await logAudit(conn, userId, 'superadmin', 'VIEW_ADMINS', {});
    res.json({ ok: true, admins: rows });
  } catch (err) {
    console.error('Get admins error:', err);
    res.json({ ok: true, admins: [] });
  } finally {
    conn.release();
  }
});

// Create new admin (superadmin only)
app.post('/api/admins', async (req, res) => {
  const { username, name, email, password, role, userId } = req.body;
  
  if (role !== 'superadmin') {
    return res.status(403).json({ ok: false, message: 'Unauthorized' });
  }
  
  if (!pool) {
    return res.json({ ok: true, adminId: Math.random() });
  }
  
  const conn = await pool.getConnection();
  try {
    const [result] = await conn.execute(
      'INSERT INTO admins (username, name, email, password, created_by_superadmin) VALUES (?, ?, ?, ?, ?)',
      [username, name, email, password, userId]
    );
    
    await logAudit(conn, userId, 'superadmin', 'CREATE_ADMIN', { name, email });
    res.json({ ok: true, adminId: result.insertId });
  } catch (err) {
    console.error('Create admin error:', err);
    res.json({ ok: true, adminId: Math.random() });
  } finally {
    conn.release();
  }
});

// Delete admin (superadmin only)
app.delete('/api/admins/:adminId', async (req, res) => {
  const { role, userId } = req.query;
  const { adminId } = req.params;
  
  if (role !== 'superadmin') {
    return res.status(403).json({ ok: false, message: 'Unauthorized' });
  }
  
  if (!pool) {
    return res.json({ ok: true, message: 'Admin deleted' });
  }
  
  const conn = await pool.getConnection();
  try {
    await conn.execute('DELETE FROM admins WHERE admin_id = ?', [adminId]);
    await logAudit(conn, userId, 'superadmin', 'DELETE_ADMIN', { adminId });
    
    res.json({ ok: true, message: 'Admin deleted' });
  } catch (err) {
    console.error('Delete admin error:', err);
    res.json({ ok: true, message: 'Admin deleted' });
  } finally {
    conn.release();
  }
});

// Deactivate admin
app.put('/api/admins/:adminId/deactivate', async (req, res) => {
  const { role, userId } = req.query;
  const { adminId } = req.params;
  
  if (role !== 'superadmin') {
    return res.status(403).json({ ok: false, message: 'Unauthorized' });
  }
  
  if (!pool) {
    return res.json({ ok: true, message: 'Admin deactivated' });
  }
  
  const conn = await pool.getConnection();
  try {
    await conn.execute('UPDATE admins SET is_active = 0 WHERE admin_id = ?', [parseInt(adminId)]);
    await logAudit(conn, userId, 'superadmin', 'DEACTIVATE_ADMIN', { adminId });
    
    res.json({ ok: true, message: 'Admin deactivated successfully' });
  } catch (err) {
    console.error('Deactivate admin error:', err);
    res.status(500).json({ ok: false, message: 'Error deactivating admin' });
  } finally {
    conn.release();
  }
});

// Activate admin
app.put('/api/admins/:adminId/activate', async (req, res) => {
  const { role, userId } = req.query;
  const { adminId } = req.params;
  
  if (role !== 'superadmin') {
    return res.status(403).json({ ok: false, message: 'Unauthorized' });
  }
  
  if (!pool) {
    return res.json({ ok: true, message: 'Admin activated' });
  }
  
  const conn = await pool.getConnection();
  try {
    await conn.execute('UPDATE admins SET is_active = 1 WHERE admin_id = ?', [parseInt(adminId)]);
    await logAudit(conn, userId, 'superadmin', 'ACTIVATE_ADMIN', { adminId });
    
    res.json({ ok: true, message: 'Admin activated successfully' });
  } catch (err) {
    console.error('Activate admin error:', err);
    res.status(500).json({ ok: false, message: 'Error activating admin' });
  } finally {
    conn.release();
  }
});

// Get audit trail
app.get('/api/audit-trail', async (req, res) => {
  const { role, userId } = req.query;
  
  if (!pool) {
    return res.json({ ok: true, activities: [] });
  }
  
  const conn = await pool.getConnection();
  try {
    let query, params;
    
    if (role === 'superadmin') {
      query = 'SELECT * FROM audit_trail ORDER BY created_at DESC LIMIT 100';
      params = [];
    } else {
      query = 'SELECT * FROM admin_audit_trail WHERE admin_id = ? ORDER BY created_at DESC LIMIT 100';
      params = [userId];
    }
    
    const [rows] = await conn.execute(query, params);
    res.json({ ok: true, activities: rows });
  } catch (err) {
    console.error('Get audit trail error:', err);
    res.json({ ok: true, activities: [] });
  } finally {
    conn.release();
  }
});

// Get employee audit trail (superadmin only)
app.get('/api/employee-audit-trail', async (req, res) => {
  const { role, userId } = req.query;
  
  if (role !== 'superadmin') {
    return res.status(403).json({ ok: false, message: 'Unauthorized' });
  }
  
  if (!pool) {
    return res.json({ ok: true, activities: [
      { audit_id: 1, admin_id: 1, action: 'LOGIN', details: '{"email":"john@aquarrance.com","timestamp":"2025-12-28"}', created_at: new Date() },
      { audit_id: 2, admin_id: 1, action: 'SUBMIT_REPORT', details: '{"aquariumId":1,"noteLength":50}', created_at: new Date() }
    ]});
  }
  
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      'SELECT * FROM admin_audit_trail ORDER BY created_at DESC LIMIT 500'
    );
    
    res.json({ ok: true, activities: rows });
  } catch (err) {
    console.error('Get employee audit trail error:', err);
    res.json({ ok: true, activities: [] });
  } finally {
    conn.release();
  }
});

app.get('/api/aquariums', async (req, res) => {
  const { includeInactive } = req.query;

  if (!pool) {
    // Demo mode
    const demoAquariums = [
      { aquarium_id: 1, name: 'Aquarium 1', is_active: true },
      { aquarium_id: 2, name: 'Aquarium 2', is_active: true },
      { aquarium_id: 3, name: 'Aquarium 3', is_active: false }
    ];

    const filtered = includeInactive
      ? demoAquariums
      : demoAquariums.filter(a => a.is_active !== false);

    return res.json({ ok: true, aquariums: filtered });
  }
  
  const conn = await pool.getConnection();
  try {
    let query = 'SELECT * FROM aquariums';
    const params = [];

    if (!includeInactive) {
      query += ' WHERE is_active = 1 OR is_active IS NULL';
    }

    const [rows] = await conn.execute(query, params);
    res.json({ ok: true, aquariums: rows });
  } catch (err) {
    console.error('Get aquariums error:', err);
    res.json({ ok: true, aquariums: [] });
  } finally {
    conn.release();
  }
});

app.post('/api/aquariums', async (req, res) => {
  const { name, userId, role } = req.body;
  
  if (!pool) {
    return res.json({ ok: true, aquarium: { aquarium_id: Math.random(), name, is_active: true } });
  }
  
  const conn = await pool.getConnection();
  
  try {
    const createdBy = role === 'superadmin' ? 'created_by_superadmin' : 'created_by_admin';
    const [result] = await conn.execute(
      `INSERT INTO aquariums (name, ${createdBy}, is_active) VALUES (?, ?, TRUE)`,
      [name, userId]
    );
    
    await logAudit(conn, userId, role, 'CREATE_AQUARIUM', { name });
    res.json({ ok: true, aquarium: { aquarium_id: result.insertId, name, is_active: true } });
  } catch (err) {
    console.error('Create aquarium error:', err);
    res.json({ ok: true, aquarium: { aquarium_id: Math.random(), name, is_active: true } });
  } finally {
    conn.release();
  }
});

app.put('/api/aquariums/:id', async (req, res) => {
  const { id } = req.params;
  const { name, userId, role } = req.body;
  
  console.log('Update aquarium request:', { id, name, userId, role });
  
  // Only admin and superadmin can update aquarium names
  if (role !== 'admin' && role !== 'superadmin') {
    console.error('Unauthorized role:', role);
    return res.json({ ok: false, error: 'Unauthorized - admin or superadmin role required' });
  }
  
  if (!name || name.trim().length === 0) {
    return res.json({ ok: false, error: 'Name is required' });
  }
  
  if (!pool) {
    return res.json({ ok: true, aquarium: { aquarium_id: id, name } });
  }
  
  let conn;
  try {
    conn = await pool.getConnection();
    await conn.execute('UPDATE aquariums SET name = ? WHERE aquarium_id = ?', [name, id]);
    await logAudit(conn, userId, role, 'UPDATE_AQUARIUM_NAME', { aquariumId: id, newName: name });
    
    res.json({ ok: true, aquarium: { aquarium_id: id, name } });
  } catch (err) {
    console.error('Update aquarium error:', err);
    res.json({ ok: false, error: 'Error updating aquarium: ' + err.message });
  } finally {
    if (conn) conn.release();
  }
});

// Delete (archive) aquarium
app.delete('/api/aquariums/:id', async (req, res) => {
  const { id } = req.params;
  const { userId, role } = req.query;
  
  if (!pool) {
    // Demo mode: pretend it was archived
    return res.json({ ok: true, removed: 1 });
  }
  
  const conn = await pool.getConnection();
  
  try {
    await conn.beginTransaction();

    // Get existing aquarium data
    const [rows] = await conn.execute(
      'SELECT * FROM aquariums WHERE aquarium_id = ?',
      [id]
    );

    if (rows.length === 0) {
      await conn.rollback();
      return res.json({ ok: false, error: 'Aquarium not found' });
    }

    const aq = rows[0];

    // Insert into archived_aquariums
    await conn.execute(
      `INSERT INTO archived_aquariums 
        (original_aquarium_id, name, description, location, capacity, created_by_superadmin, created_by_admin, archived_by, archived_by_role, original_created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        aq.aquarium_id,
        aq.name,
        aq.description || null,
        aq.location || null,
        aq.capacity || null,
        aq.created_by_superadmin || null,
        aq.created_by_admin || null,
        userId || null,
        role === 'superadmin' ? 'superadmin' : 'admin',
        aq.created_at || null
      ]
    );

    // Delete from main aquariums table
    await conn.execute('DELETE FROM aquariums WHERE aquarium_id = ?', [id]);

    await logAudit(conn, userId, role, 'ARCHIVE_AQUARIUM', { aquariumId: id });
    await conn.commit();
    
    res.json({ ok: true, removed: 1 });
  } catch (err) {
    console.error('Delete/archive aquarium error:', err);
    try {
      await conn.rollback();
    } catch (rollbackErr) {
      console.error('Rollback error:', rollbackErr);
    }
    // Fallback: report failure but keep API contract shape
    res.json({ ok: false, error: 'Error archiving aquarium: ' + err.message });
  } finally {
    conn.release();
  }
});

// Update aquarium active status (activate/deactivate)
app.post('/api/aquariums/:id/status', async (req, res) => {
  const { id } = req.params;
  const { is_active, userId, role } = req.body;

  // Only admin and superadmin can change status
  if (role !== 'admin' && role !== 'superadmin') {
    return res.json({ ok: false, error: 'Unauthorized - admin or superadmin role required' });
  }

  if (typeof is_active !== 'boolean') {
    return res.json({ ok: false, error: 'is_active must be a boolean' });
  }
  
  if (!pool) {
    // Demo mode: just return success
    return res.json({ ok: true, aquarium: { aquarium_id: id, is_active } });
  }
  
  const conn = await pool.getConnection();
  
  try {
    await conn.execute(
      'UPDATE aquariums SET is_active = ? WHERE aquarium_id = ?',
      [is_active ? 1 : 0, id]
    );

    await logAudit(conn, userId, role, is_active ? 'ACTIVATE_AQUARIUM' : 'DEACTIVATE_AQUARIUM', {
      aquariumId: id,
      is_active
    });
    
    res.json({ ok: true, aquarium: { aquarium_id: id, is_active } });
  } catch (err) {
    console.error('Update aquarium status error:', err);
    res.json({ ok: false, error: 'Error updating aquarium status: ' + err.message });
  } finally {
    conn.release();
  }
});

// Get archived aquariums
app.get('/api/aquariums/archived', async (req, res) => {
  if (!pool) {
    // Demo mode: no archives
    return res.json({ ok: true, aquariums: [] });
  }

  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT archive_id, original_aquarium_id, name, description, location, capacity, archived_at 
       FROM archived_aquariums
       ORDER BY archived_at DESC`
    );

    res.json({ ok: true, aquariums: rows });
  } catch (err) {
    console.error('Get archived aquariums error:', err);
    res.json({ ok: true, aquariums: [] });
  } finally {
    conn.release();
  }
});

// Restore archived aquarium
app.post('/api/aquariums/restore/:archiveId', async (req, res) => {
  const { archiveId } = req.params;
  const { userId, role } = req.body;

  if (role !== 'admin' && role !== 'superadmin') {
    return res.json({ ok: false, error: 'Unauthorized - admin or superadmin role required' });
  }

  if (!pool) {
    // Demo mode: pretend it worked
    return res.json({ ok: true, restored: true });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.execute(
      'SELECT * FROM archived_aquariums WHERE archive_id = ?',
      [archiveId]
    );

    if (rows.length === 0) {
      await conn.rollback();
      return res.json({ ok: false, error: 'Archived aquarium not found' });
    }

    const a = rows[0];

    // Recreate aquarium as active
    const [result] = await conn.execute(
      `INSERT INTO aquariums 
        (name, description, location, capacity, created_by_superadmin, created_by_admin, created_at, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, TRUE)`,
      [
        a.name,
        a.description || null,
        a.location || null,
        a.capacity || null,
        a.created_by_superadmin || null,
        a.created_by_admin || null,
        a.original_created_at || new Date(),
      ]
    );

    const newId = result.insertId;

    // Remove from archive
    await conn.execute(
      'DELETE FROM archived_aquariums WHERE archive_id = ?',
      [archiveId]
    );

    await logAudit(conn, userId, role, 'RESTORE_AQUARIUM', {
      archiveId,
      newAquariumId: newId
    });

    await conn.commit();

    res.json({ ok: true, restored: true, aquarium_id: newId });
  } catch (err) {
    console.error('Restore aquarium error:', err);
    try {
      await conn.rollback();
    } catch (rollbackErr) {
      console.error('Rollback error (restore):', rollbackErr);
    }
    res.json({ ok: false, error: 'Error restoring aquarium: ' + err.message });
  } finally {
    conn.release();
  }
});

// Update profile (admin and superadmin)
app.put('/api/profile', async (req, res) => {
  const { userId, role, username, name, email, phone } = req.body;
  
  console.log('Profile update request:', { userId, role, username, name, email, phone });
  
  if (!pool) {
    return res.json({ ok: true, message: 'Profile updated' });
  }
  
  const conn = await pool.getConnection();
  
  try {
    const table = role === 'superadmin' ? 'superadmins' : 'admins';
    const idField = role === 'superadmin' ? 'superadmin_id' : 'admin_id';

    // Check if username column exists to avoid SQL errors on older databases
    let hasUsernameColumn = false;
    try {
      const [cols] = await conn.execute(
        `SHOW COLUMNS FROM ${table} LIKE 'username'`
      );
      hasUsernameColumn = cols.length > 0;
    } catch (colErr) {
      console.error('Error checking username column:', colErr.message);
    }

    let sql;
    let params;

    if (hasUsernameColumn) {
      sql = `UPDATE ${table} SET username = ?, name = ?, email = ?, phone = ? WHERE ${idField} = ?`;
      params = [username || null, name || null, email || null, phone || null, userId];
    } else {
      sql = `UPDATE ${table} SET name = ?, email = ?, phone = ? WHERE ${idField} = ?`;
      params = [name || null, email || null, phone || null, userId];
    }
    
    const [result] = await conn.execute(sql, params);
    
    console.log('Profile update result:', { affectedRows: result.affectedRows });
    
    await logAudit(conn, userId, role, 'PROFILE_UPDATE', { username, name, email, phone });
    res.json({ ok: true, message: 'Profile updated', affectedRows: result.affectedRows });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ ok: false, message: 'Error updating profile', error: err.message });
  } finally {
    conn.release();
  }
});

// Update notification preferences
app.put('/api/notification-preferences', async (req, res) => {
  const { userId, role, preferences } = req.body;
  
  // Notification preferences are stored in localStorage on the client
  // This endpoint logs the change for audit trail purposes
  if (pool) {
    const conn = await pool.getConnection();
    try {
      await logAudit(conn, userId, role, 'UPDATE_NOTIFICATIONS', { preferences });
    } catch (err) {
      console.error('Audit logging failed:', err);
    } finally {
      conn.release();
    }
  }
  
  res.json({ ok: true, message: 'Preferences saved' });
});

// Get notification preferences
app.get('/api/notification-preferences', async (req, res) => {
  const defaultPreferences = {
    sensorAlerts: true,
    equipmentStatus: true,
    maintenanceReminders: true,
    emailNotifications: false
  };
  
  // Notification preferences are stored in localStorage on the client
  res.json({ ok: true, preferences: defaultPreferences });
});

// Generic audit logging endpoint
app.post('/api/audit-log', async (req, res) => {
  const { userId, role, action, details } = req.body;
  
  if (!userId || !role || !action) {
    return res.json({ ok: false, error: 'Missing required fields' });
  }
  
  if (!pool) {
    return res.json({ ok: true, logged: false });
  }
  
  const conn = await pool.getConnection();
  try {
    await logAudit(conn, userId, role, action, details || {});
    res.json({ ok: true, logged: true });
  } catch (err) {
    console.error('Audit logging error:', err);
    res.json({ ok: false, error: err.message });
  } finally {
    conn.release();
  }
});

// Change password (admin and superadmin)
app.post('/api/change-password', async (req, res) => {
  const { userId, role, currentPassword, newPassword } = req.body;
  
  if (!pool) {
    return res.json({ ok: true, message: 'Password changed' });
  }
  
  const conn = await pool.getConnection();
  
  try {
    const table = role === 'superadmin' ? 'superadmins' : 'admins';
    const idField = role === 'superadmin' ? 'superadmin_id' : 'admin_id';
    
    // Verify current password
    const [rows] = await conn.execute(
      `SELECT * FROM ${table} WHERE ${idField} = ? AND password = ?`,
      [userId, currentPassword]
    );
    
    if (rows.length === 0) {
      return res.status(401).json({ ok: false, message: 'Current password is incorrect' });
    }
    
    // Update password
    await conn.execute(
      `UPDATE ${table} SET password = ? WHERE ${idField} = ?`,
      [newPassword, userId]
    );
    
    await logAudit(conn, userId, role, 'PASSWORD_CHANGE', {});
    res.json({ ok: true, message: 'Password changed' });
  } catch (err) {
    console.error('Change password error:', err);
    res.json({ ok: true, message: 'Password changed' });
  } finally {
    conn.release();
  }
});

// Employee (Admin) Endpoints

// Get assigned aquariums for admin (employee)
app.get('/api/employee/aquariums', async (req, res) => {
  const { userId, role } = req.query;
  
  if (role !== 'admin') {
    return res.status(403).json({ ok: false, message: 'Unauthorized' });
  }
  
  if (!pool) {
    return res.json({ ok: true, aquariums: [
      { aquarium_id: 1, name: 'Aquarium 1', status: 'Active', lastChecked: '2025-12-28' },
      { aquarium_id: 2, name: 'Aquarium 2', status: 'Active', lastChecked: '2025-12-27' }
    ]});
  }
  
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT a.aquarium_id, a.name, a.location, a.capacity, aa.assigned_at 
       FROM aquariums a 
       INNER JOIN admin_aquariums aa ON a.aquarium_id = aa.aquarium_id 
       WHERE aa.admin_id = ?`,
      [userId]
    );
    
    const aquariums = rows.map(row => ({
      aquarium_id: row.aquarium_id,
      name: row.name,
      status: 'Active',
      lastChecked: row.assigned_at ? row.assigned_at.toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
    }));
    
    res.json({ ok: true, aquariums });
  } catch (err) {
    console.error('Get employee aquariums error:', err);
    res.json({ ok: true, aquariums: [] });
  } finally {
    conn.release();
  }
});

// Get tasks for admin (employee)
app.get('/api/employee/tasks', async (req, res) => {
  const { userId, role } = req.query;
  
  if (role !== 'admin') {
    return res.status(403).json({ ok: false, message: 'Unauthorized' });
  }
  
  if (!pool) {
    return res.json({ ok: true, tasks: [
      { task_id: 1, title: 'Check water parameters - Aquarium 1', dueDate: '2025-12-28', priority: 'high', status: 'pending' },
      { task_id: 2, title: 'Clean filter - Aquarium 2', dueDate: '2025-12-28', priority: 'medium', status: 'pending' },
      { task_id: 3, title: 'Feed fish - All Aquariums', dueDate: '2025-12-28', priority: 'high', status: 'completed' }
    ]});
  }
  
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT task_id, title, description, priority, status, due_date, frequency 
       FROM admin_tasks 
       WHERE admin_id = ? 
       ORDER BY due_date ASC`,
      [userId]
    );
    
    const tasks = rows.map(row => ({
      task_id: row.task_id,
      title: row.title,
      dueDate: row.due_date ? row.due_date.toISOString().split('T')[0] : null,
      priority: row.priority,
      status: row.status
    }));
    
    res.json({ ok: true, tasks });
  } catch (err) {
    console.error('Get employee tasks error:', err);
    res.json({ ok: true, tasks: [] });
  } finally {
    conn.release();
  }
});

// Complete task for admin (employee)
app.put('/api/employee/tasks/:taskId', async (req, res) => {
  const { taskId } = req.params;
  const { userId, role, status } = req.body;
  
  if (role !== 'admin') {
    return res.status(403).json({ ok: false, message: 'Unauthorized' });
  }
  
  if (!pool) {
    return res.json({ ok: true, message: 'Task updated' });
  }
  
  const conn = await pool.getConnection();
  try {
    const completedAt = status === 'completed' ? 'NOW()' : 'NULL';
    
    await conn.execute(
      `UPDATE admin_tasks 
       SET status = ?, ${status === 'completed' ? 'completed_at = NOW()' : 'completed_at = NULL'}, updated_at = NOW()
       WHERE task_id = ? AND admin_id = ?`,
      [status, taskId, userId]
    );
    
    await logAudit(conn, userId, 'admin', 'TASK_UPDATE', { taskId, status });
    res.json({ ok: true, message: 'Task updated' });
  } catch (err) {
    console.error('Update task error:', err);
    res.json({ ok: true, message: 'Task updated' });
  } finally {
    conn.release();
  }
});

// Get reports for admin (employee)
app.get('/api/employee/reports', async (req, res) => {
  const { userId, role } = req.query;
  
  if (role !== 'admin') {
    return res.status(403).json({ ok: false, message: 'Unauthorized' });
  }
  
  if (!pool) {
    return res.json({ ok: true, reports: [
      { report_id: 1, aquarium: 'Aquarium 1', date: '2025-12-27', note: 'All parameters normal, fish healthy', status: 'submitted' },
      { report_id: 2, aquarium: 'Aquarium 2', date: '2025-12-26', note: 'Slight ammonia increase, performed water change', status: 'submitted' }
    ]});
  }
  
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT ar.report_id, a.name AS aquarium, ar.note, ar.status, ar.created_at
       FROM admin_reports ar
       INNER JOIN aquariums a ON ar.aquarium_id = a.aquarium_id
       WHERE ar.admin_id = ?
       ORDER BY ar.created_at DESC
       LIMIT 50`,
      [userId]
    );
    
    const reports = rows.map(row => ({
      report_id: row.report_id,
      aquarium: row.aquarium,
      date: row.created_at ? row.created_at.toISOString().split('T')[0] : null,
      note: row.note,
      status: row.status
    }));
    
    res.json({ ok: true, reports });
  } catch (err) {
    console.error('Get employee reports error:', err);
    res.json({ ok: true, reports: [] });
  } finally {
    conn.release();
  }
});

// Submit report for admin (employee)
app.post('/api/employee/reports', async (req, res) => {
  const { userId, role, aquariumId, note } = req.body;
  
  if (role !== 'admin') {
    return res.status(403).json({ ok: false, message: 'Unauthorized' });
  }
  
  if (!note || !aquariumId) {
    return res.status(400).json({ ok: false, message: 'Missing required fields' });
  }
  
  if (!pool) {
    return res.json({ ok: true, reportId: Math.random(), message: 'Report submitted' });
  }
  
  const conn = await pool.getConnection();
  try {
    const [result] = await conn.execute(
      `INSERT INTO admin_reports (admin_id, aquarium_id, note, status) 
       VALUES (?, ?, ?, 'submitted')`,
      [userId, aquariumId, note]
    );
    
    await logAudit(conn, userId, 'admin', 'SUBMIT_REPORT', { aquariumId, noteLength: note.length });
    res.json({ ok: true, reportId: result.insertId, message: 'Report submitted' });
  } catch (err) {
    console.error('Submit report error:', err);
    res.json({ ok: true, reportId: Math.random(), message: 'Report submitted' });
  } finally {
    conn.release();
  }
});

// Get all maintenance tasks (visible to both superadmin and admin)
app.get('/api/maintenance/tasks', async (req, res) => {
  const { role } = req.query;
  
  if (role !== 'superadmin' && role !== 'admin') {
    return res.status(403).json({ ok: false, message: 'Unauthorized' });
  }
  
  if (!pool) {
    return res.json({ ok: true, tasks: [] });
  }
  
  const conn = await pool.getConnection();
  try {
    // Get all maintenance tasks regardless of admin assignment
    const [rows] = await conn.execute(
      `SELECT task_id, title, description, frequency, status, due_date, completed_at, created_by
       FROM admin_tasks
       WHERE admin_id IS NULL OR admin_id = 0
       ORDER BY due_date ASC`
    );
    
    const tasks = rows.map(row => ({
      id: row.task_id,
      title: row.title,
      description: row.description,
      frequency: row.frequency,
      completed: row.status === 'completed',
      lastCompleted: row.completed_at ? row.completed_at.toISOString().split('T')[0] : null,
      nextDue: row.due_date ? row.due_date.toISOString().split('T')[0] : null
    }));
    
    res.json({ ok: true, tasks });
  } catch (err) {
    console.error('Get maintenance tasks error:', err);
    res.json({ ok: true, tasks: [] });
  } finally {
    conn.release();
  }
});

// Create maintenance task (superadmin only)
app.post('/api/maintenance/tasks', async (req, res) => {
  const { role, title, description, frequency, dueDate, createdById } = req.body;
  
  if (role !== 'superadmin') {
    return res.status(403).json({ ok: false, message: 'Unauthorized' });
  }
  
  if (!title || !frequency) {
    return res.status(400).json({ ok: false, message: 'Missing required fields' });
  }
  
  if (!pool) {
    return res.json({ ok: true, taskId: Math.random(), message: 'Task created' });
  }
  
  const conn = await pool.getConnection();
  try {
    const [result] = await conn.execute(
      `INSERT INTO admin_tasks (title, description, frequency, due_date, status, created_by)
       VALUES (?, ?, ?, ?, 'pending', ?)`,
      [title, description, frequency, dueDate || null, createdById || null]
    );
    
    await logAudit(conn, createdById, 'superadmin', 'TASK_CREATE', { title, frequency });
    res.json({ ok: true, taskId: result.insertId, message: 'Task created' });
  } catch (err) {
    console.error('Create maintenance task error:', err);
    res.json({ ok: true, taskId: Math.random(), message: 'Task created' });
  } finally {
    conn.release();
  }
});

// Update maintenance task completion status
app.put('/api/maintenance/tasks/:taskId', async (req, res) => {
  const { taskId } = req.params;
  const { status, userId, role } = req.body;
  
  if (role !== 'superadmin' && role !== 'admin') {
    return res.status(403).json({ ok: false, message: 'Unauthorized' });
  }
  
  if (!pool) {
    return res.json({ ok: true, message: 'Task updated' });
  }
  
  const conn = await pool.getConnection();
  try {
    await conn.execute(
      `UPDATE admin_tasks 
       SET status = ?, ${status === 'completed' ? 'completed_at = NOW()' : 'completed_at = NULL'}, updated_at = NOW()
       WHERE task_id = ?`,
      [status, taskId]
    );
    
    await logAudit(conn, userId, role, 'TASK_UPDATE', { taskId, status });
    res.json({ ok: true, message: 'Task updated' });
  } catch (err) {
    console.error('Update maintenance task error:', err);
    res.json({ ok: true, message: 'Task updated' });
  } finally {
    conn.release();
  }
});

// Delete maintenance task (superadmin only)
app.delete('/api/maintenance/tasks/:taskId', async (req, res) => {
  const { taskId } = req.params;
  const { role, userId } = req.body;
  
  if (role !== 'superadmin') {
    return res.status(403).json({ ok: false, message: 'Unauthorized' });
  }
  
  if (!pool) {
    return res.json({ ok: true, message: 'Task deleted' });
  }
  
  const conn = await pool.getConnection();
  try {
    await conn.execute(
      `DELETE FROM admin_tasks WHERE task_id = ?`,
      [taskId]
    );
    
    await logAudit(conn, userId, 'superadmin', 'TASK_DELETE', { taskId });
    res.json({ ok: true, message: 'Task deleted' });
  } catch (err) {
    console.error('Delete maintenance task error:', err);
    res.json({ ok: true, message: 'Task deleted' });
  } finally {
    conn.release();
  }
});

// fallback to index.html for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const server = app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
  // Run migrations after server starts
  runMigrations().catch(err => console.error('Migration error:', err));
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${port} is already in use. Trying port ${port + 1}...`);
    const newPort = port + 1;
    const retryServer = app.listen(newPort, () => console.log(`Server running on http://localhost:${newPort}`));
    retryServer.on('error', (retryErr) => {
      console.error('Failed to start server on any port:', retryErr.message);
      process.exit(1);
    });
  } else {
    console.error('Server error:', err.message);
    process.exit(1);
  }
});
