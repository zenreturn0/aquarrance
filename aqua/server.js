const path = require('path');
const fs = require('fs');
const express = require('express');
const app = express();
const port = process.env.PORT || 3001;
const cors = require("cors");
const { Pool } = require("pg");

app.use(cors());
app.use(express.json());

// ================= POSTGRES CONNECTION =================
const db = new Pool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "",        
  database: process.env.DB_NAME || "aquarrance_db",
  port: process.env.DB_PORT || 5432
});

db.on('error', (err) => {
  console.error("Database connection error:", err);
});

db.on('connect', () => {
  console.log("Postgres Connected");
});

// Test connection
db.query('SELECT NOW()', (err, result) => {
  if (err) {
    console.error("Database query test failed:", err);
  } else {
    console.log("Database connection verified");
  }
});




// ================= ROUTES =================
const sensorsRoute = require("./sensors")(db);
const iotAuthRoute = require("./iot-auth")(db);
const iotDevicesRoute = require("./iot-devices")(db);
const iotSettingsRoute = require("./iot-settings")(db);

app.use("/api/sensors", sensorsRoute);
app.use("/api/iot/auth", iotAuthRoute);
app.use("/api/iot/devices", iotDevicesRoute);
app.use("/api/iot/settings", iotSettingsRoute);

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ 
    status: "Server is running", 
    port: port,
    timestamp: new Date().toISOString()
  });
});

app.use(express.static(path.join(__dirname, 'public')));

// Image upload directory for profile pictures
const UPLOAD_DIR = path.join(__dirname, 'public', 'images', 'avatars');
if (!fs.existsSync(UPLOAD_DIR)) {
  try { fs.mkdirSync(UPLOAD_DIR, { recursive: true }); } catch (e) { console.error('Unable to create upload dir:', e); }
}

// Image upload directory for task images
const TASK_IMAGES_DIR = path.join(__dirname, 'public', 'uploads', 'task_images');
if (!fs.existsSync(TASK_IMAGES_DIR)) {
  try { fs.mkdirSync(TASK_IMAGES_DIR, { recursive: true }); } catch (e) { console.error('Unable to create task images upload dir:', e); }
}


// Format a Date to YYYY-MM-DD in local time (avoids UTC shift making e.g. 28 become 27)
function formatDateLocal(d) {
  if (!d) return null;
  if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d)) return d.slice(0, 10);
  if (!(d instanceof Date)) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

let multer = null;
try {
  multer = require('multer');
} catch (err) {
  console.log('Multer not installed - image upload disabled');
}

// Configure multer for task image uploads
let uploadTaskImage = null;
if (multer) {
  const taskImageStorage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, TASK_IMAGES_DIR);
    },
    filename: (req, file, cb) => {
      const timestamp = Date.now();
      const ext = path.extname(file.originalname);
      const filename = `task_${timestamp}_${Math.random().toString(36).substr(2, 9)}${ext}`;
      cb(null, filename);
    }
  });

  const fileFilter = (req, file, cb) => {
    // Accept image files only
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only image files allowed.'), false);
    }
  };

  uploadTaskImage = multer({
    storage: taskImageStorage,
    fileFilter: fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
  }).fields([
    { name: 'image', maxCount: 1 },
    { name: 'uploadedBy', maxCount: 1 }
  ]);
}

let pool = null;
let nodemailer = null;
let mysqlPromise = null;

try {
  mysqlPromise = require('mysql2/promise');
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
if (mysqlPromise) {
  try {
    pool = mysqlPromise.createPool({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'aquarrance_db',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true
    });
    console.log('Database connected');
    
    // Add error handler to prevent unhandled errors from crashing
    pool.on('error', (err) => {
      // Silently ignore pool errors - they're expected in demo mode
    });
  } catch (err) {
    console.log('Database connection failed - running in demo mode');
    pool = null;
  }
}

// Run database migrations on startup
async function runMigrations() {
  if (!pool) return;
  let conn = null;
  try {
    conn = await pool.getConnection();
    if (!conn) {
      console.log('Migration: Unable to get database connection - skipping migrations');
      return;
    }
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

      // Add fish_type column to aquariums table if it doesn't exist
      await conn.execute(`
        ALTER TABLE aquariums ADD COLUMN IF NOT EXISTS fish_type VARCHAR(255)
      `);
      console.log('Migration: fish_type column added/verified in aquariums table');

      // Add water_type column to aquariums table if it doesn't exist
      await conn.execute(`
        ALTER TABLE aquariums ADD COLUMN IF NOT EXISTS water_type VARCHAR(50)
      `);
      console.log('Migration: water_type column added/verified in aquariums table');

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

      // Add indexes to audit_trail table for performance
      await conn.execute(`
        ALTER TABLE audit_trail ADD INDEX IF NOT EXISTS idx_superadmin_id (superadmin_id)
      `);
      await conn.execute(`
        ALTER TABLE audit_trail ADD INDEX IF NOT EXISTS idx_action (action)
      `);
      await conn.execute(`
        ALTER TABLE audit_trail ADD INDEX IF NOT EXISTS idx_created_at (created_at)
      `);
      await conn.execute(`
        ALTER TABLE audit_trail ADD INDEX IF NOT EXISTS idx_superadmin_created (superadmin_id, created_at)
      `);
      console.log('Migration: audit_trail indexes added/verified');

      // Add indexes to admin_audit_trail table for performance
      await conn.execute(`
        ALTER TABLE admin_audit_trail ADD INDEX IF NOT EXISTS idx_admin_id (admin_id)
      `);
      await conn.execute(`
        ALTER TABLE admin_audit_trail ADD INDEX IF NOT EXISTS idx_action (action)
      `);
      await conn.execute(`
        ALTER TABLE admin_audit_trail ADD INDEX IF NOT EXISTS idx_created_at (created_at)
      `);
      await conn.execute(`
        ALTER TABLE admin_audit_trail ADD INDEX IF NOT EXISTS idx_admin_created (admin_id, created_at)
      `);
      console.log('Migration: admin_audit_trail indexes added/verified');

      // Create archived_aquariums table if it doesn't exist
      await conn.execute(`
        CREATE TABLE IF NOT EXISTS archived_aquariums (
          archive_id INT PRIMARY KEY AUTO_INCREMENT,
          original_aquarium_id INT,
          name VARCHAR(255) NOT NULL,
          description TEXT,
          location VARCHAR(255),
          capacity INT,
          fish_type VARCHAR(255),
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

      // Add fish_type column to archived_aquariums table if it doesn't exist
      await conn.execute(`
        ALTER TABLE archived_aquariums ADD COLUMN IF NOT EXISTS fish_type VARCHAR(255)
      `);
      console.log('Migration: fish_type column added/verified in archived_aquariums table');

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

      // Create sensor_readings table if it doesn't exist
      // Stores time-series sensor values reported by Arduino/ESP.
      await conn.execute(`
        CREATE TABLE IF NOT EXISTS sensor_readings (
          reading_id INT PRIMARY KEY AUTO_INCREMENT,
          aquarium_id INT NOT NULL,
          sensor VARCHAR(32) NOT NULL,
          value DECIMAL(10,3) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_aquarium_sensor_time (aquarium_id, sensor, created_at),
          FOREIGN KEY (aquarium_id) REFERENCES aquariums(aquarium_id) ON DELETE CASCADE
        )
      `);
      console.log('Migration: sensor_readings table created/verified');

      // Chatbot sessions: organize messages into separate conversations
      await conn.execute(`
        CREATE TABLE IF NOT EXISTS chat_sessions (
          id INT PRIMARY KEY AUTO_INCREMENT,
          user_id INT NOT NULL,
          user_role ENUM('superadmin', 'admin') NOT NULL,
          title VARCHAR(255) DEFAULT 'Chat Session',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_chat_user (user_id, user_role, updated_at)
        )
      `);
      console.log('Migration: chat_sessions table created/verified');

      // Chatbot memory: one row per message, per user (by user_id + user_role)
      await conn.execute(`
        CREATE TABLE IF NOT EXISTS chatbot_messages (
          id INT PRIMARY KEY AUTO_INCREMENT,
          session_id INT,
          user_id INT NOT NULL,
          user_role ENUM('superadmin', 'admin') NOT NULL,
          message_type ENUM('user', 'bot') NOT NULL,
          content TEXT NOT NULL,
          link VARCHAR(512) NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE,
          INDEX idx_chatbot_user (user_id, user_role, created_at),
          INDEX idx_chatbot_session (session_id, created_at)
        )
      `);
      console.log('Migration: chatbot_messages table created/verified');

      // Add session_id column to chatbot_messages if it doesn't exist
      await conn.execute(`
        ALTER TABLE chatbot_messages ADD COLUMN IF NOT EXISTS session_id INT
      `);
      // Add foreign key constraint if it doesn't exist
      const [constraints] = await conn.execute(`
        SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
        WHERE TABLE_NAME = 'chatbot_messages' 
        AND COLUMN_NAME = 'session_id' 
        AND REFERENCED_TABLE_NAME = 'chat_sessions'
      `);
      if (constraints.length === 0) {
        try {
          await conn.execute(`
            ALTER TABLE chatbot_messages 
            ADD CONSTRAINT fk_chatbot_session 
            FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
          `);
        } catch (e) {
          // Foreign key might already exist, ignore
        }
      }
      // Add index on session_id if it doesn't exist
      const [indexes] = await conn.execute(`
        SELECT INDEX_NAME FROM INFORMATION_SCHEMA.STATISTICS 
        WHERE TABLE_NAME = 'chatbot_messages' AND COLUMN_NAME = 'session_id'
      `);
      if (indexes.length === 0) {
        try {
          await conn.execute(`
            ALTER TABLE chatbot_messages 
            ADD INDEX idx_chatbot_session (session_id, created_at)
          `);
        } catch (e) {
          // Index might already exist, ignore
        }
      }
      console.log('Migration: session_id column added/verified in chatbot_messages');

      // Create default sessions for orphaned messages (messages without session_id)
      const [orphanedCounts] = await conn.execute(`
        SELECT DISTINCT user_id, user_role FROM chatbot_messages 
        WHERE session_id IS NULL
      `);
      
      for (const row of orphanedCounts) {
        // Check if default session exists for this user
        const [existingSession] = await conn.execute(`
          SELECT id FROM chat_sessions 
          WHERE user_id = ? AND user_role = ? AND title = 'Default Session'
          LIMIT 1
        `, [row.user_id, row.user_role]);
        
        let sessionId;
        if (existingSession.length > 0) {
          sessionId = existingSession[0].id;
        } else {
          // Create new default session
          const [result] = await conn.execute(`
            INSERT INTO chat_sessions (user_id, user_role, title) 
            VALUES (?, ?, 'Default Session')
          `, [row.user_id, row.user_role]);
          sessionId = result.insertId;
        }
        
        // Assign all orphaned messages to this session
        await conn.execute(`
          UPDATE chatbot_messages 
          SET session_id = ? 
          WHERE user_id = ? AND user_role = ? AND session_id IS NULL
        `, [sessionId, row.user_id, row.user_role]);
      }
      
      if (orphanedCounts.length > 0) {
        console.log(`Migration: Created default sessions for ${orphanedCounts.length} user(s) with orphaned messages`);
      }

      // ⚠️ Data Isolation Fix: Make admin_id nullable in admin_tasks (allows superadmin-created unassigned tasks)
      try {
        await conn.execute(`
          ALTER TABLE admin_tasks MODIFY COLUMN admin_id INT NULL
        `);
        console.log('Migration: admin_id column modified to allow NULL values in admin_tasks');
      } catch (e) {
        // Column might already be nullable, that's ok
        if (!e.message.includes('Incorrect column specifier')) {
          console.log('Migration: admin_id nullable check completed (column may already allow NULL)');
        }
      }

      // Create tasks_images table for task proof photos
      await conn.execute(`
        CREATE TABLE IF NOT EXISTS tasks_images (
          id INT PRIMARY KEY AUTO_INCREMENT,
          task_id INT NOT NULL,
          image_filename VARCHAR(255) NOT NULL,
          image_path VARCHAR(512) NOT NULL,
          uploaded_by INT,
          uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          file_size INT,
          mime_type VARCHAR(100),
          INDEX idx_task_id (task_id),
          FOREIGN KEY (task_id) REFERENCES admin_tasks(task_id) ON DELETE CASCADE,
          FOREIGN KEY (uploaded_by) REFERENCES admins(admin_id) ON DELETE SET NULL
        )
      `);
      console.log('Migration: tasks_images table created/verified');
    } finally {
      if (conn) conn.release();
    }
  } catch (err) {
    console.log('Migration check failed:', err.message);
  }
}

// ============================================================
// Sensor ingestion (works both with DB and in demo mode)
// ============================================================
const SENSOR_ALIASES = {
  // Arduino might send variants; normalize to Dashboard keys.
  ph: 'pH',
  pH: 'pH',
  tds: 'TDS',
  TDS: 'TDS',
  ammonia: 'ammonia',
  nh3: 'ammonia',
  NH3: 'ammonia',
  turbidity: 'turbidity',
  Turbidity: 'turbidity',
  temp: 'temperature',
  Temp: 'temperature',
  temperature: 'temperature',
  Temperature: 'temperature'
};

function normalizeSensorName(sensor) {
  if (!sensor) return null;
  const s = String(sensor).trim();
  return SENSOR_ALIASES[s] || SENSOR_ALIASES[s.toLowerCase()] || null;
}

// Demo-mode storage: latest value per aquarium & sensor
const demoLatestSensors = new Map(); // aquariumId -> { pH, TDS, ammonia, turbidity, temperature, updated_at }

// Input validation helper
const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const validatePassword = (password) => password && password.length >= 6;
const validateName = (name) => name && name.trim().length >= 2;

// Error handler middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ ok: false, message: 'Internal server error' });
});

// Helper to log audit trail with improved error handling
async function logAudit(conn, userId, userType, action, details) {
  if (!conn || !userId || !userType) {
    // Silently skip if missing prerequisites
    return false;
  }
  
  const table = userType === 'superadmin' ? 'audit_trail' : 'admin_audit_trail';
  const idField = userType === 'superadmin' ? 'superadmin_id' : 'admin_id';
  
  try {
    await conn.execute(
      `INSERT INTO ${table} (${idField}, action, details, created_at) VALUES (?, ?, ?, NOW())`,
      [userId, action, JSON.stringify(details || {})]
    );
    return true;
  } catch (err) {
    console.error(`Audit logging failed for action ${action}:`, err.message);
    // Don't throw - logging failures shouldn't break the main operation
    return false;
  }
}

// Helper to determine user type by id (superadmin/admin)
async function getUserType(conn, userId) {
  if (!conn || !userId) return null;
  try {
    // Check superadmins table
    const [srows] = await conn.execute('SELECT superadmin_id FROM superadmins WHERE superadmin_id = ?', [userId]);
    if (srows && srows.length > 0) return 'superadmin';

    // Check admins table
    const [arows] = await conn.execute('SELECT admin_id FROM admins WHERE admin_id = ?', [userId]);
    if (arows && arows.length > 0) return 'admin';

    return null;
  } catch (err) {
    console.error('getUserType error:', err.message);
    return null;
  }
}

// Helper to verify user has access to an aquarium
// Returns true if user is superadmin OR assigned to the aquarium
async function userCanAccessAquarium(conn, userId, userRole, aquariumId) {
  if (!conn || !userId || !userRole || !aquariumId) return false;
  
  try {
    if (String(userRole).toLowerCase() === 'superadmin') {
      // Superadmins can access any aquarium they created
      const [rows] = await conn.execute(
        'SELECT aquarium_id FROM aquariums WHERE aquarium_id = ? AND created_by_superadmin = ?',
        [aquariumId, userId]
      );
      return rows && rows.length > 0;
    } else if (String(userRole).toLowerCase() === 'admin') {
      // Admins can only access aquariums they're assigned to
      const [rows] = await conn.execute(
        `SELECT aquarium_id FROM admin_aquariums WHERE aquarium_id = ? AND admin_id = ?`,
        [aquariumId, userId]
      );
      return rows && rows.length > 0;
    }
    return false;
  } catch (err) {
    console.error('userCanAccessAquarium error:', err.message);
    return false;
  }
}

// Login endpoint
app.post('/api/login', async (req, res) => {
  try {
    const { emailOrUsername, password, role } = req.body;
    console.log('Login attempt:', { emailOrUsername, password, role });
    
    // Input validation
    if (!emailOrUsername || !password) {
      return res.status(400).json({ ok: false, message: 'Missing required fields' });
    }
    
    // Check if input is email or username format
    const isEmail = emailOrUsername.includes('@');
    
    if (isEmail && !validateEmail(emailOrUsername)) {
      return res.status(400).json({ ok: false, message: 'Invalid email format' });
    }
    
    if (!validatePassword(password)) {
      return res.status(400).json({ ok: false, message: 'Password must be at least 6 characters' });
    }
    
    if (!pool) {
      // Demo mode without database
      const demoUsername = emailOrUsername && emailOrUsername.includes('@') ? emailOrUsername.split('@')[0] : (role === 'superadmin' ? 'superadmin' : 'employee');
      return res.json({ 
        ok: true, 
        user: { 
          id: Math.random(), 
          username: demoUsername,
          name: role === 'superadmin' ? 'Boss' : 'Employee', 
          email: isEmail ? emailOrUsername : `${emailOrUsername}@aquarrance.local`,
          profile_image: null,
          role: role || 'admin'
        } 
      });
    }
    
    const conn = await pool.getConnection();
    
    try {
      // Build query to check both email and username
      const whereClause = isEmail 
        ? `email = ? AND password = ?`
        : `username = ? AND password = ?`;
      
      console.log('Checking superadmins with query:', whereClause, [emailOrUsername, password]);
      
      // Try superadmin first, then admin
      let [rows] = await conn.execute(
        `SELECT * FROM superadmins WHERE ${whereClause}`,
        [emailOrUsername, password]
      );
      
      console.log('Superadmin query result:', rows.length, 'rows found');
      
      let userRole = 'superadmin';
      let idField = 'superadmin_id';
      
      if (rows.length === 0) {
        // Try admin table
        console.log('Checking admins with query:', whereClause, [emailOrUsername, password]);
        [rows] = await conn.execute(
          `SELECT * FROM admins WHERE ${whereClause}`,
          [emailOrUsername, password]
        );
        console.log('Admin query result:', rows.length, 'rows found');
        userRole = 'admin';
        idField = 'admin_id';
      }
      
      if (rows.length === 0) {
        console.log('No user found with credentials');
        return res.status(401).json({ ok: false, message: 'Invalid credentials' });
      }
      
      const user = rows[0];
      
      // Check if admin is active (only for admin role)
      if (userRole === 'admin' && user.is_active === 0) {
        return res.status(401).json({ ok: false, message: 'Your account has been deactivated. Please contact your administrator.' });
      }
      
      await logAudit(conn, user[idField], userRole, 'LOGIN', { emailOrUsername, timestamp: new Date() });
      
      const response = { 
        ok: true, 
        user: { 
          id: user[idField], 
          username: user.username || null,
          name: user.name, 
          email: user.email, 
          phone: user.phone || null,
          profile_image: user.profile_image || null,
          iot_pin: user.iot_pin || null,
          role: userRole 
        } 
      };
      console.log('Login successful:', response.user);
      res.json(response);
    } catch (err) {
      console.error('Login error:', err);
      // Return database error message
      return res.status(500).json({ ok: false, message: 'Login failed. Please try again.' });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Login endpoint error:', err);
    res.status(500).json({ ok: false, message: 'Login failed. Please try again.' });
  }
});

// Signup endpoint
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { firstName, lastName, email, password, companyName, iotPin } = req.body;
    
    // Validation
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({ ok: false, message: 'Missing required fields' });
    }
    
    if (!validateEmail(email)) {
      return res.status(400).json({ ok: false, message: 'Invalid email format' });
    }
    
    if (!validatePassword(password)) {
      return res.status(400).json({ ok: false, message: 'Password must be at least 6 characters' });
    }
    
    // Demo mode without database
    if (!pool) {
      return res.json({ 
        ok: true, 
        user: { 
          id: Math.random(), 
          firstName,
          lastName,
          email,
          companyName,
          iotPin: iotPin || null,
          role: 'superadmin'
        },
        message: 'Account created successfully'
      });
    }
    
    const conn = await pool.getConnection();
    
    try {
      // Check if email already exists in superadmins table
      const [existingSuperadmins] = await conn.execute(
        'SELECT superadmin_id FROM superadmins WHERE email = ?',
        [email]
      );
      
      if (existingSuperadmins.length > 0) {
        return res.status(400).json({ ok: false, message: 'Email already registered.' });
      }
      
      // Also check in admins table
      const [existingAdmins] = await conn.execute(
        'SELECT admin_id FROM admins WHERE email = ?',
        [email]
      );
      
      if (existingAdmins.length > 0) {
        return res.status(400).json({ ok: false, message: 'Email already registered.' });
      }
      
      // Create new superadmin account for newly signed up users
      const username = email.split('@')[0];

      const [result] = await conn.execute(
        `INSERT INTO superadmins (username, name, email, password, iot_pin, created_at) 
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [username, `${firstName} ${lastName}`, email, password, iotPin || null]
      );

      const superadminId = result.insertId;

      // Log the signup action (as superadmin signup)
      await logAudit(conn, superadminId, 'superadmin', 'SIGNUP', { email, firstName, lastName, companyName, iotPin, timestamp: new Date() });

      res.json({ 
        ok: true, 
        user: { 
          id: superadminId, 
          firstName,
          lastName,
          email,
          companyName,
          iotPin: iotPin || null,
          role: 'superadmin'
        },
        message: 'Account created successfully. You can now login.'
      });
    } catch (err) {
      console.error('Signup error:', err);
      return res.status(500).json({ ok: false, message: 'Signup failed. Please try again.' });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Signup endpoint error:', err);
    res.status(500).json({ ok: false, message: 'An error occurred. Please try again.' });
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
  const { userId } = req.query;

  if (!userId) return res.status(403).json({ ok: false, message: 'Unauthorized' });

  if (!pool) {
    return res.json({ ok: true, admins: [] });
  }

  const conn = await pool.getConnection();
  try {
    const userType = await getUserType(conn, userId);
    if (userType !== 'superadmin') {
      return res.status(403).json({ ok: false, message: 'Unauthorized' });
    }

    // IMPORTANT: Filter admins by who created them to prevent data leakage
    const [rows] = await conn.execute(
      'SELECT admin_id, username, name, email, is_active, created_at FROM admins WHERE created_by_superadmin = ?',
      [userId]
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
  const { username, name, email, password, userId } = req.body;

  if (!userId) return res.status(403).json({ ok: false, message: 'Unauthorized' });

  if (!pool) {
    return res.json({ ok: true, adminId: Math.random() });
  }

  const conn = await pool.getConnection();
  try {
    const userType = await getUserType(conn, userId);
    if (userType !== 'superadmin') {
      return res.status(403).json({ ok: false, message: 'Unauthorized' });
    }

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
  const { userId } = req.query;
  const { adminId } = req.params;

  if (!userId) return res.status(403).json({ ok: false, message: 'Unauthorized' });

  if (!pool) {
    return res.json({ ok: true, message: 'Admin deleted' });
  }

  const conn = await pool.getConnection();
  try {
    const userType = await getUserType(conn, userId);
    if (userType !== 'superadmin') {
      return res.status(403).json({ ok: false, message: 'Unauthorized' });
    }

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
  const { userId } = req.query;
  const { adminId } = req.params;
  
  const userType = await getUserType(conn, userId);
  if (userType !== 'superadmin') {
    return res.status(403).json({ ok: false, message: 'Unauthorized' });
  }
  
  if (!pool) return res.json({ ok: true, message: 'Admin deactivated' });
  
  const conn = await pool.getConnection();
  try {
    await conn.execute('UPDATE admins SET is_active = 0 WHERE admin_id = ?', [parseInt(adminId)]);
    await logAudit(conn, userId, userType, 'DEACTIVATE_ADMIN', { adminId });
    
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
    // Get admins created by this superadmin, then get their audit trails
    const [adminIds] = await conn.execute(
      'SELECT admin_id FROM admins WHERE created_by_superadmin = ?',
      [userId]
    );
    
    if (adminIds.length === 0) {
      return res.json({ ok: true, activities: [] });
    }
    
    const idList = adminIds.map(a => a.admin_id);
    const placeholders = idList.map(() => '?').join(',');
    
    // IMPORTANT: Only get audit trails for admins created by THIS superadmin
    const [rows] = await conn.execute(
      `SELECT * FROM admin_audit_trail WHERE admin_id IN (${placeholders}) ORDER BY created_at DESC LIMIT 500`,
      idList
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
  const { includeInactive, userId, userRole } = req.query;
  console.log('GET /api/aquariums called with includeInactive:', includeInactive, 'userId:', userId, 'userRole:', userRole);

  // ⚠️ REQUIRED: userId and userRole are mandatory to prevent data leakage
  if (!userId || !userRole) {
    console.warn('GET /api/aquariums called without userId or userRole - Unauthorized');
    return res.status(403).json({ ok: false, message: 'Unauthorized - userId and userRole are required' });
  }

  const validRoles = ['superadmin', 'admin'];
  if (!validRoles.includes(String(userRole).toLowerCase())) {
    return res.status(403).json({ ok: false, message: 'Invalid user role' });
  }

  if (!pool) {
    // Demo mode
    const demoAquariums = [
      { aquarium_id: 1, name: 'Aquarium 1', is_active: true },
      { aquarium_id: 2, name: 'Aquarium 2', is_active: true },
      { aquarium_id: 3, name: 'Aquarium 3', is_active: false }
    ];

    // Scope demo results: superadmin sees demo list, admins see none by default
    if (String(userRole) === 'superadmin') {
      const filtered = includeInactive ? demoAquariums : demoAquariums.filter(a => a.is_active !== false);
      return res.json({ ok: true, aquariums: filtered });
    }
    // regular admins have no assigned aquariums in demo
    return res.json({ ok: true, aquariums: [] });
  }
  
  const conn = await pool.getConnection();
  try {
    let query = 'SELECT * FROM aquariums WHERE 1=1';
    const params = [];

    // Filter by user based on role
    if (String(userRole) === 'superadmin') {
      // Superadmins see aquariums they created
      query += ' AND created_by_superadmin = ?';
      params.push(userId);
    } else if (String(userRole) === 'admin') {
      // Admins see aquariums created by their superadmin (automatic access)
      // PLUS any explicitly assigned aquariums
      query += ` AND (
        created_by_superadmin = (SELECT created_by_superadmin FROM admins WHERE admin_id = ?)
        OR aquarium_id IN (SELECT aquarium_id FROM admin_aquariums WHERE admin_id = ?)
      )`;
      params.push(userId, userId);
    }

    if (!includeInactive) {
      query += ' AND (is_active = 1 OR is_active IS NULL)';
    }

    const [rows] = await conn.execute(query, params);
    console.log('Aquariums query result:', rows.map(r => ({ id: r.aquarium_id, name: r.name, is_active: r.is_active })));
    res.json({ ok: true, aquariums: rows });
  } catch (err) {
    console.error('Get aquariums error:', err);
    res.json({ ok: true, aquariums: [] });
  } finally {
    conn.release();
  }
});

// Save sensor reading (Arduino/ESP POSTs here)
// Expected JSON: { aquarium_id: "1"|"2"|1, sensor: "pH"|"TDS"|..., value: 7.12 }
app.post('/api/save', async (req, res) => {
  try {
    const { aquarium_id, sensor, value } = req.body || {};
    const aquariumId = parseInt(aquarium_id, 10);
    const sensorKey = normalizeSensorName(sensor);
    const numericValue = typeof value === 'number' ? value : parseFloat(value);

    console.log('[api/save] incoming:', { aquarium_id, sensor, value });

    if (!aquariumId || Number.isNaN(aquariumId)) {
      return res.status(400).json({ ok: false, error: 'aquarium_id is required and must be a number' });
    }
    if (!sensorKey) {
      return res.status(400).json({ ok: false, error: 'sensor is required (pH, TDS, ammonia, turbidity, temperature)' });
    }
    if (Number.isNaN(numericValue)) {
      return res.status(400).json({ ok: false, error: 'value is required and must be a number' });
    }

    console.log('[api/save] normalized:', { aquariumId, sensorKey, numericValue });

    if (!pool) {
      const existing = demoLatestSensors.get(aquariumId) || {};
      demoLatestSensors.set(aquariumId, { ...existing, [sensorKey]: numericValue, updated_at: new Date().toISOString() });
      return res.json({ ok: true, saved: true, mode: 'demo' });
    }

    const conn = await pool.getConnection();
    try {
      // Ensure aquarium exists so the sensor_readings FK doesn't fail.
      // This allows Arduino devices to post readings for a numeric aquarium_id
      // even if the aquarium row hasn't been created via the UI yet.
      try {
        await conn.execute(
          `
            INSERT INTO aquariums (aquarium_id, name, is_active)
            VALUES (?, ?, TRUE)
            ON DUPLICATE KEY UPDATE aquarium_id = aquarium_id
          `,
          [aquariumId, `Aquarium ${aquariumId}`]
        );
      } catch (e) {
        console.error('[api/save] ensure aquarium failed:', e.message);
        // Continue; if the row truly doesn't exist, the FK insert below will fail and we’ll surface that.
      }

      try {
        await conn.execute(
          'INSERT INTO sensor_readings (aquarium_id, sensor, value) VALUES (?, ?, ?)',
          [aquariumId, sensorKey, numericValue]
        );
      } catch (e) {
        console.error('[api/save] insert reading failed:', e.message);
        throw e;
      }
      return res.json({ ok: true, saved: true, mode: 'db' });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Save sensor reading error:', err);
    return res.status(500).json({ ok: false, error: 'Error saving sensor reading: ' + err.message });
  }
});

// Get latest readings for an aquarium
// GET /api/sensors/latest?aquarium_id=1&userId=1&userRole=admin
app.get('/api/sensors/latest', async (req, res) => {
  try {
    const aquariumId = parseInt(req.query.aquarium_id, 10);
    const userId = req.query.userId;
    const userRole = req.query.userRole;
    
    if (!aquariumId || Number.isNaN(aquariumId)) {
      return res.status(400).json({ ok: false, error: 'aquarium_id query param is required' });
    }

    // ⚠️ REQUIRED: userId and userRole needed to validate access
    if (!userId || !userRole) {
      console.warn('GET /api/sensors/latest called without userId or userRole - Unauthorized');
      return res.status(403).json({ ok: false, error: 'Unauthorized - userId and userRole are required' });
    }

    if (!pool) {
      const latest = demoLatestSensors.get(aquariumId) || {};
      return res.json({
        ok: true,
        aquarium_id: aquariumId,
        sensors: {
          pH: latest.pH ?? null,
          TDS: latest.TDS ?? null,
          ammonia: latest.ammonia ?? null,
          turbidity: latest.turbidity ?? null,
          temperature: latest.temperature ?? null
        },
        updated_at: latest.updated_at || null,
        mode: 'demo'
      });
    }

    const conn = await pool.getConnection();
    try {
      // ⚠️ Verify user has access to this aquarium
      const hasAccess = await userCanAccessAquarium(conn, userId, userRole, aquariumId);
      if (!hasAccess) {
        return res.status(403).json({ ok: false, error: 'Unauthorized - no access to this aquarium' });
      }

      // Latest value per sensor
      const [rows] = await conn.execute(
        `
          SELECT sr.sensor, sr.value, sr.created_at
          FROM sensor_readings sr
          INNER JOIN (
            SELECT sensor, MAX(created_at) AS max_created_at
            FROM sensor_readings
            WHERE aquarium_id = ?
            GROUP BY sensor
          ) latest
          ON latest.sensor = sr.sensor AND latest.max_created_at = sr.created_at
          WHERE sr.aquarium_id = ?
        `,
        [aquariumId, aquariumId]
      );

      const sensors = { pH: null, TDS: null, ammonia: null, turbidity: null, temperature: null };
      let updatedAt = null;
      for (const r of rows) {
        const key = normalizeSensorName(r.sensor) || r.sensor;
        sensors[key] = typeof r.value === 'number' ? r.value : parseFloat(r.value);
        if (!updatedAt || (r.created_at && r.created_at > updatedAt)) updatedAt = r.created_at;
      }

      return res.json({ ok: true, aquarium_id: aquariumId, sensors, updated_at: updatedAt, mode: 'db' });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Get latest sensors error:', err);
    return res.status(500).json({ ok: false, error: 'Error loading sensors: ' + err.message });
  }
});

// Get historical sensor data for analytics
// GET /api/analytics/readings?aquarium_id=1&timeRange=daily&userId=1&userRole=admin
app.get('/api/analytics/readings', async (req, res) => {
  try {
    const { aquarium_id, timeRange, userId, userRole } = req.query;
    const aquariumId = parseInt(aquarium_id, 10);
    
    if (!aquariumId || Number.isNaN(aquariumId)) {
      return res.status(400).json({ ok: false, error: 'aquarium_id query param is required' });
    }

    // ⚠️ REQUIRED: userId and userRole needed to validate access
    if (!userId || !userRole) {
      console.warn('GET /api/analytics/readings called without userId or userRole - Unauthorized');
      return res.status(403).json({ ok: false, error: 'Unauthorized - userId and userRole are required' });
    }

    // Generate date range based on timeRange
    const now = new Date();
    let startDate;
    
    if (timeRange === 'daily') {
      startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000); // Last 24 hours
    } else if (timeRange === 'weekly') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); // Last 7 days
    } else if (timeRange === 'monthly') {
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); // Last 30 days
    } else {
      startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }

    if (!pool) {
      // Demo mode: generate sample data
      const samples = timeRange === 'daily' ? 7 : timeRange === 'weekly' ? 4 : 6;
      const result = {
        ok: true,
        pH: Array.from({ length: samples }, () => 6.8 + Math.random() * 0.4),
        Temperature: Array.from({ length: samples }, () => 24 + Math.random() * 2),
        TDS: Array.from({ length: samples }, () => 280 + Math.random() * 50),
        Ammonia: Array.from({ length: samples }, () => 0.02 + Math.random() * 0.02),
        Turbidity: Array.from({ length: samples }, () => 2 + Math.random() * 3),
        mode: 'demo'
      };
      return res.json(result);
    }

    const conn = await pool.getConnection();
    try {
      // ⚠️ Verify user has access to this aquarium
      const hasAccess = await userCanAccessAquarium(conn, userId, userRole, aquariumId);
      if (!hasAccess) {
        return res.status(403).json({ ok: false, error: 'Unauthorized - no access to this aquarium' });
      }

      // Fetch sensor readings grouped by sensor and ordered by date
      const [rows] = await conn.execute(
        `
          SELECT sensor, value, created_at
          FROM sensor_readings
          WHERE aquarium_id = ? AND created_at >= ?
          ORDER BY created_at ASC
        `,
        [aquariumId, startDate]
      );

      // Group by sensor
      const bySensor = {};
      for (const row of rows) {
        const sensor = row.sensor || 'unknown';
        if (!bySensor[sensor]) bySensor[sensor] = [];
        bySensor[sensor].push({
          value: parseFloat(row.value),
          created_at: row.created_at
        });
      }

      // Extract values for each sensor
      const result = {
        ok: true,
        pH: bySensor.pH ? bySensor.pH.map(r => r.value) : [],
        Temperature: bySensor.Temperature ? bySensor.Temperature.map(r => r.value) : [],
        TDS: bySensor.TDS ? bySensor.TDS.map(r => r.value) : [],
        Ammonia: bySensor.Ammonia ? bySensor.Ammonia.map(r => r.value) : [],
        Turbidity: bySensor.Turbidity ? bySensor.Turbidity.map(r => r.value) : [],
        mode: 'db'
      };

      return res.json(result);
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Get analytics readings error:', err);
    return res.status(500).json({ ok: false, error: 'Error loading analytics: ' + err.message });
  }
});

app.post('/api/aquariums', async (req, res) => {
  const { name, water_type, fish_type, userId, role } = req.body;
  
  // Validation
  if (!name || !userId || !role) {
    console.warn('POST /api/aquariums missing required fields:', { name, userId, role });
    return res.status(400).json({ ok: false, message: 'Missing required fields: name, userId, role' });
  }

  if (!['superadmin', 'admin'].includes(String(role).toLowerCase())) {
    console.warn('POST /api/aquariums invalid role:', role);
    return res.status(403).json({ ok: false, message: 'Invalid role' });
  }
  
  if (!pool) {
    // Demo mode
    return res.json({ ok: true, aquarium: { aquarium_id: Math.random(), name, water_type: water_type || 'Fresh Water', fish_type, is_active: true } });
  }

  const conn = await pool.getConnection();
  
  try {
    const createdBy = role === 'superadmin' ? 'created_by_superadmin' : 'created_by_admin';

    // Simplified approach: just insert directly without complex AUTO_INCREMENT logic
    const [result] = await conn.execute(
      `INSERT INTO aquariums (name, description, location, capacity, water_type, fish_type, ${createdBy}, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, TRUE)`,
      [name, name, '', 50, water_type || 'Fresh Water', fish_type || null, userId]
    );

    const insertedId = result.insertId;
    console.log(`✓ Aquarium created: ID=${insertedId}, name=${name}, createdBy=${createdBy}=${userId}`);
    
    await logAudit(conn, userId, role, 'CREATE_AQUARIUM', { name, water_type, fish_type, aquarium_id: insertedId });
    
    return res.json({ 
      ok: true, 
      aquariumId: insertedId,
      aquarium: { 
        aquarium_id: insertedId, 
        name, 
        description: name,
        water_type: water_type || 'Fresh Water', 
        fish_type, 
        is_active: true 
      } 
    });
  } catch (err) {
    console.error('✗ Create aquarium error:', err.message);
    return res.status(500).json({ ok: false, message: 'Failed to create aquarium: ' + err.message });
  } finally {
    conn.release();
  }
});

app.put('/api/aquariums/:id', async (req, res) => {
  const { id } = req.params;
  const { name, water_type, fish_type, userId, role } = req.body;
  
  console.log('Update aquarium request:', { id, name, water_type, fish_type, userId, role });
  
  // Only admin and superadmin can update aquarium names
  if (role !== 'admin' && role !== 'superadmin') {
    console.error('Unauthorized role:', role);
    return res.json({ ok: false, error: 'Unauthorized - admin or superadmin role required' });
  }
  
  if (!name || name.trim().length === 0) {
    return res.json({ ok: false, error: 'Name is required' });
  }
  
  if (!pool) {
    return res.json({ ok: true, aquarium: { aquarium_id: id, name, water_type: water_type || 'Fresh Water', fish_type } });
  }
  
  let conn;
  try {
    conn = await pool.getConnection();
    await conn.execute('UPDATE aquariums SET name = ?, water_type = ?, fish_type = ? WHERE aquarium_id = ?', [name, water_type || 'Fresh Water', fish_type || null, id]);
    await logAudit(conn, userId, role, 'UPDATE_AQUARIUM', { aquariumId: id, newName: name, water_type, fish_type });
    
    res.json({ ok: true, aquarium: { aquarium_id: id, name, water_type: water_type || 'Fresh Water', fish_type } });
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
    
    // DATA ISOLATION: Verify user owns this aquarium
    if (aq.created_by_superadmin != userId) {
      await conn.rollback();
      console.error('Unauthorized delete attempt:', { userId, aquariumOwnerId: aq.created_by_superadmin, aquariumId: id });
      return res.status(403).json({ ok: false, error: 'Unauthorized - you can only delete your own aquariums' });
    }

    // Insert into archived_aquariums
    await conn.execute(
      `INSERT INTO archived_aquariums 
        (original_aquarium_id, name, description, location, capacity, fish_type, created_by_superadmin, created_by_admin, archived_by, archived_by_role, original_created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        aq.aquarium_id,
        aq.name,
        aq.description || null,
        aq.location || null,
        aq.capacity || null,
        aq.fish_type || null,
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
  
  console.log('Status update request:', { id, is_active, userId, role });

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
    // DATA ISOLATION: Verify user owns this aquarium
    const [ownerCheck] = await conn.execute(
      'SELECT created_by_superadmin FROM aquariums WHERE aquarium_id = ?',
      [id]
    );
    
    if (ownerCheck.length === 0) {
      return res.json({ ok: false, error: 'Aquarium not found' });
    }
    
    if (ownerCheck[0].created_by_superadmin != userId) {
      console.error('Unauthorized status update attempt:', { userId, aquariumOwnerId: ownerCheck[0].created_by_superadmin, aquariumId: id });
      return res.status(403).json({ ok: false, error: 'Unauthorized - you can only update your own aquariums' });
    }
    
    const updateValue = is_active ? 1 : 0;
    console.log('Updating aquarium', id, 'is_active to', updateValue);
    
    const [result] = await conn.execute(
      'UPDATE aquariums SET is_active = ? WHERE aquarium_id = ?',
      [updateValue, id]
    );
    
    console.log('Update result:', result);

    // Verify the update was successful by reading it back
    const [rows] = await conn.execute(
      'SELECT aquarium_id, is_active FROM aquariums WHERE aquarium_id = ?',
      [id]
    );
    console.log('Verification query result:', rows);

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
  const { userId, userRole } = req.query;
  
  if (!pool) {
    // Demo mode: no archives
    return res.json({ ok: true, aquariums: [] });
  }

  const conn = await pool.getConnection();
  try {
    // DATA ISOLATION: Only return archived aquariums owned by the current user
    const [rows] = await conn.execute(
      `SELECT archive_id, original_aquarium_id, name, description, location, capacity, archived_at, created_by_superadmin
       FROM archived_aquariums
       WHERE created_by_superadmin = ?
       ORDER BY archived_at DESC`,
      [userId]
    );

    res.json({ ok: true, aquariums: rows });
  } catch (err) {
    console.error('Get archived aquariums error:', err);
    res.json({ ok: true, aquariums: [] });
  } finally {
    conn.release();
  }
});

// Permanently delete archived aquarium
app.delete('/api/aquariums/archive/:archiveId', async (req, res) => {
  const { archiveId } = req.params;
  const { userId, role } = req.body;

  console.log('[permanent delete] Request:', { archiveId, userId, role });

  if (!role || (role !== 'admin' && role !== 'superadmin')) {
    console.error('[permanent delete] Unauthorized role:', role);
    return res.status(403).json({ ok: false, error: 'Unauthorized - admin or superadmin role required' });
  }

  if (!pool) {
    // Demo mode: pretend it worked
    return res.json({ ok: true, deleted: true });
  }

  const conn = await pool.getConnection();
  try {
    // Check if archive exists
    const [rows] = await conn.execute(
      'SELECT * FROM archived_aquariums WHERE archive_id = ?',
      [archiveId]
    );

    if (rows.length === 0) {
      console.error('[permanent delete] Archive not found:', archiveId);
      return res.status(404).json({ ok: false, error: 'Archived aquarium not found' });
    }

    const a = rows[0];
    
    // DATA ISOLATION: Verify user owns this archived aquarium
    if (a.created_by_superadmin != userId) {
      console.error('[permanent delete] Unauthorized delete attempt:', { userId, archiveOwnerId: a.created_by_superadmin, archiveId });
      return res.status(403).json({ ok: false, error: 'Unauthorized - you can only delete your own archived aquariums' });
    }
    
    console.log('[permanent delete] Found archive:', { archive_id: a.archive_id, name: a.name });

    // Permanently delete from archive
    await conn.execute(
      'DELETE FROM archived_aquariums WHERE archive_id = ?',
      [archiveId]
    );

    await logAudit(conn, userId, role, 'PERMANENT_DELETE_AQUARIUM', {
      archiveId,
      aquariumName: a.name,
      originalAquariumId: a.original_aquarium_id
    });

    console.log('[permanent delete] Success:', { archiveId });
    res.json({ ok: true, deleted: true });
  } catch (err) {
    console.error('[permanent delete] Error:', err);
    console.error('[permanent delete] Error stack:', err.stack);
    res.status(500).json({ ok: false, error: 'Error permanently deleting aquarium: ' + err.message });
  } finally {
    conn.release();
  }
});

// Restore archived aquarium
app.post('/api/aquariums/restore/:archiveId', async (req, res) => {
  const { archiveId } = req.params;
  const { userId, role } = req.body;

  console.log('[restore] Request:', { archiveId, userId, role });

  if (!role || (role !== 'admin' && role !== 'superadmin')) {
    console.error('[restore] Unauthorized role:', role);
    return res.status(403).json({ ok: false, error: 'Unauthorized - admin or superadmin role required' });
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
      console.error('[restore] Archive not found:', archiveId);
      return res.status(404).json({ ok: false, error: 'Archived aquarium not found' });
    }

    const a = rows[0];
    
    // DATA ISOLATION: Verify user owns this archived aquarium
    if (a.created_by_superadmin != userId) {
      await conn.rollback();
      console.error('[restore] Unauthorized restore attempt:', { userId, archiveOwnerId: a.created_by_superadmin, archiveId });
      return res.status(403).json({ ok: false, error: 'Unauthorized - you can only restore your own archived aquariums' });
    }
    
    console.log('[restore] Found archive:', { archive_id: a.archive_id, name: a.name });

    // Handle date properly - convert to MySQL format if needed
    let createdAt = a.original_created_at;
    if (!createdAt) {
      createdAt = new Date();
    } else if (createdAt instanceof Date) {
      // Already a Date object, use as-is
    } else {
      // Convert string to Date if needed
      createdAt = new Date(createdAt);
    }

    // Recreate aquarium as active with original ID
    // Use INSERT with explicit ID to preserve uniqueness
    const originalId = a.original_aquarium_id;
    
    // Check if the original ID is available (not used by another active aquarium)
    const [existingCheck] = await conn.execute(
      'SELECT aquarium_id FROM aquariums WHERE aquarium_id = ?',
      [originalId]
    );
    
    let newId;
    if (existingCheck.length === 0 && originalId) {
      // Original ID is available, use it
      await conn.execute(
        `INSERT INTO aquariums 
          (aquarium_id, name, fish_type, created_by_superadmin, created_by_admin, created_at, is_active)
         VALUES (?, ?, ?, ?, ?, ?, TRUE)`,
        [
          originalId,
          a.name,
          a.fish_type || null,
          a.created_by_superadmin || null,
          a.created_by_admin || null,
          createdAt,
        ]
      );
      newId = originalId;
    } else {
      // Original ID is taken, use auto-increment (shouldn't happen, but safe fallback)
      const [result] = await conn.execute(
        `INSERT INTO aquariums 
          (name, fish_type, created_by_superadmin, created_by_admin, created_at, is_active)
         VALUES (?, ?, ?, ?, ?, TRUE)`,
        [
          a.name,
          a.fish_type || null,
          a.created_by_superadmin || null,
          a.created_by_admin || null,
          createdAt,
        ]
      );
      newId = result.insertId;
    }
    console.log('[restore] Created new aquarium:', newId);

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
    console.log('[restore] Success:', { archiveId, newId });

    res.json({ ok: true, restored: true, aquarium_id: newId });
  } catch (err) {
    console.error('[restore] Error:', err);
    console.error('[restore] Error stack:', err.stack);
    try {
      await conn.rollback();
    } catch (rollbackErr) {
      console.error('Rollback error (restore):', rollbackErr);
    }
    res.status(500).json({ ok: false, error: 'Error restoring aquarium: ' + err.message });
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
  const { userId } = req.query;

  if (!userId) return res.status(403).json({ ok: false, message: 'Unauthorized' });

  if (!pool) {
    return res.json({ ok: true, aquariums: [
      { aquarium_id: 1, name: 'Aquarium 1', status: 'Active', lastChecked: '2025-12-28' },
      { aquarium_id: 2, name: 'Aquarium 2', status: 'Active', lastChecked: '2025-12-27' }
    ]});
  }

  const conn = await pool.getConnection();
  try {
    const userType = await getUserType(conn, userId);
    if (userType !== 'admin') {
      return res.status(403).json({ ok: false, message: 'Unauthorized' });
    }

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
       OR aquarium_id IN (
         SELECT aquarium_id FROM aquariums 
         WHERE created_by_superadmin = (SELECT created_by_superadmin FROM admins WHERE admin_id = ?)
       )
       ORDER BY due_date ASC`,
      [userId, userId]
    );
    
    const tasks = rows.map(row => ({
      task_id: row.task_id,
      title: row.title,
      dueDate: formatDateLocal(row.due_date),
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

// Get maintenance tasks for the logged-in admin (assigned + shared)
app.get('/api/maintenance/tasks', async (req, res) => {
  const { role, userId } = req.query;
  
  // ⚠️ REQUIRED: Both role and userId are needed to prevent data leakage
  if (!role || !userId) {
    console.warn('GET /api/maintenance/tasks called without role or userId - Unauthorized');
    return res.status(403).json({ ok: false, message: 'Unauthorized - role and userId are required' });
  }
  
  if (role !== 'superadmin' && role !== 'admin') {
    return res.status(403).json({ ok: false, message: 'Unauthorized' });
  }
  
  if (!pool) {
    return res.json({ ok: true, tasks: [] });
  }
  
  const conn = await pool.getConnection();
  try {
    let query;
    const params = [];
    
    if (role === 'superadmin') {
      // Superadmin sees only:
      // - Tasks they created (created_by = userId)
      // - Tasks assigned to them (admin_id = userId)
      // ⚠️ Data isolation: Superadmins should NOT see their staff's tasks (unless assigned to them)
      query = `SELECT t.task_id, t.title, t.description, t.frequency, t.status, t.due_date, t.completed_at, t.created_by, t.aquarium_id, a.name AS aquarium_name
               FROM admin_tasks t
               LEFT JOIN aquariums a ON t.aquarium_id = a.aquarium_id
               WHERE t.created_by = ?
               OR t.admin_id = ?
               ORDER BY t.due_date ASC`;
      params.push(userId, userId);
    } else {
      // Admin sees:
      // - Tasks assigned to them (admin_id = userId)
      // - Shared tasks (admin_id IS NULL)
      // - Tasks for aquariums created by their superadmin (automatic access)
      query = `SELECT t.task_id, t.title, t.description, t.frequency, t.status, t.due_date, t.completed_at, t.created_by, t.aquarium_id, a.name AS aquarium_name
               FROM admin_tasks t
               LEFT JOIN aquariums a ON t.aquarium_id = a.aquarium_id
               WHERE t.admin_id = ? 
               OR t.admin_id IS NULL 
               OR t.aquarium_id IN (
                 SELECT aquarium_id FROM aquariums 
                 WHERE created_by_superadmin = (SELECT created_by_superadmin FROM admins WHERE admin_id = ?)
               )
               ORDER BY t.due_date ASC`;
      params.push(userId, userId);
    }
    
    const [rows] = await conn.execute(query, params);
    
    const tasks = rows.map(row => ({
      id: row.task_id,
      title: row.title,
      description: row.description,
      frequency: row.frequency,
      completed: row.status === 'completed',
      lastCompleted: formatDateLocal(row.completed_at),
      nextDue: formatDateLocal(row.due_date),
      aquariumId: row.aquarium_id || null,
      aquariumName: row.aquarium_name || null
    }));
    
    res.json({ ok: true, tasks });
  } catch (err) {
    console.error('Get maintenance tasks error:', err);
    res.json({ ok: true, tasks: [] });
  } finally {
    conn.release();
  }
});

// Create maintenance task (superadmin or admin/staff)
app.post('/api/maintenance/tasks', async (req, res) => {
  const { role, title, description, frequency, dueDate, aquariumId, createdById, assignedToAdminId } = req.body;
  
  if (role !== 'superadmin' && role !== 'admin') {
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
    const aquariumIdVal = aquariumId ? parseInt(aquariumId, 10) : null;
    // ⚠️ Data Isolation: Superadmins can only create tasks with created_by = themselves
    // For superadmins: admin_id should be NULL unless explicitly assigned
    // For admins: admin_id should be NULL unless assigning to a staff member
    const adminIdVal = role === 'superadmin' ? (assignedToAdminId || null) : (assignedToAdminId || createdById || null);
    
    const [result] = await conn.execute(
      `INSERT INTO admin_tasks (admin_id, title, description, frequency, due_date, status, created_by, aquarium_id)
       VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)`,
      [adminIdVal, title, description, frequency, dueDate || null, createdById || null, aquariumIdVal]
    );
    
    await logAudit(conn, createdById, role, 'TASK_CREATE', { title, frequency });
    res.json({ ok: true, taskId: result.insertId, message: 'Task created' });
  } catch (err) {
    console.error('Create maintenance task error:', err);
    res.status(500).json({ ok: false, message: 'Error creating task: ' + err.message });
  } finally {
    conn.release();
  }
});

// Update maintenance task completion status (superadmin or admin/staff)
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
    // Verify ownership: User must have created the task or it must be assigned to them/their staff
    let ownershipQuery;
    const ownershipParams = [taskId];
    
    if (role === 'superadmin') {
      ownershipQuery = `SELECT task_id FROM admin_tasks 
                        WHERE task_id = ? AND (
                          created_by = ?
                          OR admin_id IN (
                            SELECT admin_id FROM admins WHERE created_by_superadmin = ?
                          )
                        )`;
      ownershipParams.push(userId, userId);
    } else {
      ownershipQuery = `SELECT task_id FROM admin_tasks 
                        WHERE task_id = ? AND admin_id = ?`;
      ownershipParams.push(userId);
    }
    
    const [ownership] = await conn.execute(ownershipQuery, ownershipParams);
    if (!ownership || ownership.length === 0) {
      return res.status(403).json({ ok: false, message: 'Unauthorized - task not owned by user' });
    }
    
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

// Update maintenance task details (title, description, frequency, due date, aquarium) - superadmin or admin
app.patch('/api/maintenance/tasks/:taskId', async (req, res) => {
  const { taskId } = req.params;
  const { title, description, frequency, dueDate, aquariumId, role, userId } = req.body;
  
  if (role !== 'superadmin' && role !== 'admin') {
    return res.status(403).json({ ok: false, message: 'Unauthorized' });
  }
  
  if (!title || !title.trim()) {
    return res.status(400).json({ ok: false, message: 'Title is required' });
  }
  
  if (!pool) {
    return res.json({ ok: true, message: 'Task updated' });
  }
  
  const conn = await pool.getConnection();
  try {
    // Verify ownership: User must have created the task or it must be assigned to them/their staff
    let ownershipQuery;
    const ownershipParams = [taskId];
    
    if (role === 'superadmin') {
      ownershipQuery = `SELECT task_id FROM admin_tasks 
                        WHERE task_id = ? AND (
                          created_by = ?
                          OR admin_id IN (
                            SELECT admin_id FROM admins WHERE created_by_superadmin = ?
                          )
                        )`;
      ownershipParams.push(userId, userId);
    } else {
      ownershipQuery = `SELECT task_id FROM admin_tasks 
                        WHERE task_id = ? AND admin_id = ?`;
      ownershipParams.push(userId);
    }
    
    const [ownership] = await conn.execute(ownershipQuery, ownershipParams);
    if (!ownership || ownership.length === 0) {
      return res.status(403).json({ ok: false, message: 'Unauthorized - task not owned by user' });
    }
    
    const aquariumIdVal = aquariumId === '' || aquariumId === undefined ? null : parseInt(aquariumId, 10);
    await conn.execute(
      `UPDATE admin_tasks SET title = ?, description = ?, frequency = ?, due_date = ?, aquarium_id = ?, updated_at = NOW() WHERE task_id = ?`,
      [title.trim(), (description || '').trim() || null, frequency || 'Weekly', dueDate || null, aquariumIdVal || null, taskId]
    );
    await logAudit(conn, userId, 'superadmin', 'TASK_EDIT', { taskId, title: title.trim() });
    res.json({ ok: true, message: 'Task updated' });
  } catch (err) {
    console.error('Edit maintenance task error:', err);
    res.json({ ok: false, message: 'Error updating task' });
  } finally {
    conn.release();
  }
});

// Delete maintenance task (superadmin or admin)
app.delete('/api/maintenance/tasks/:taskId', async (req, res) => {
  const { taskId } = req.params;
  const { role, userId } = req.body;
  
  if (role !== 'superadmin' && role !== 'admin') {
    return res.status(403).json({ ok: false, message: 'Unauthorized' });
  }
  
  if (!pool) {
    return res.json({ ok: true, message: 'Task deleted' });
  }
  
  const conn = await pool.getConnection();
  try {
    // Verify ownership: User must have created the task or it must be assigned to them/their staff
    let ownershipQuery;
    const ownershipParams = [taskId];
    
    if (role === 'superadmin') {
      ownershipQuery = `SELECT task_id FROM admin_tasks 
                        WHERE task_id = ? AND (
                          created_by = ?
                          OR admin_id IN (
                            SELECT admin_id FROM admins WHERE created_by_superadmin = ?
                          )
                        )`;
      ownershipParams.push(userId, userId);
    } else {
      ownershipQuery = `SELECT task_id FROM admin_tasks 
                        WHERE task_id = ? AND admin_id = ?`;
      ownershipParams.push(userId);
    }
    
    const [ownership] = await conn.execute(ownershipQuery, ownershipParams);
    if (!ownership || ownership.length === 0) {
      return res.status(403).json({ ok: false, message: 'Unauthorized - task not owned by user' });
    }
    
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

// ====== TASK IMAGE UPLOAD ENDPOINTS ======

// Upload image for a task (proof photo)
app.post('/api/maintenance/tasks/:taskId/upload-image', (req, res) => {
  const { taskId } = req.params;

  if (!uploadTaskImage) {
    return res.status(500).json({ ok: false, error: 'File upload not available' });
  }

  if (!taskId) {
    return res.status(400).json({ ok: false, error: 'Missing taskId' });
  }

  // Use multer middleware to handle file upload
  uploadTaskImage(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ ok: false, error: err.message || 'File upload failed' });
    }

    // Extract file and uploadedBy from multer fields
    const imageFile = req.files?.image?.[0];
    const uploadedByField = req.body?.uploadedBy || req.files?.uploadedBy?.[0]?.fieldname;
    const uploadedBy = parseInt(uploadedByField) || 1; // Default to 1 if not provided

    if (!imageFile) {
      return res.status(400).json({ ok: false, error: 'No image file uploaded' });
    }

    if (!pool) {
      return res.json({
        ok: true,
        message: 'Image uploaded successfully',
        image: {
          id: Math.random(),
          task_id: taskId,
          image_filename: imageFile.filename,
          image_path: `/uploads/task_images/${imageFile.filename}`,
          uploaded_by: uploadedBy,
          uploaded_at: new Date().toISOString()
        }
      });
    }

    const conn = await pool.getConnection();
    try {
      const imagePath = `/uploads/task_images/${imageFile.filename}`;
      const imageMimeType = imageFile.mimetype;
      const fileSize = imageFile.size;

      const [result] = await conn.execute(
        `INSERT INTO tasks_images (task_id, image_filename, image_path, uploaded_by, mime_type, file_size)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [taskId, imageFile.filename, imagePath, uploadedBy, imageMimeType, fileSize]
      );

      const imageId = result.insertId;

      res.json({
        ok: true,
        message: 'Image uploaded successfully',
        image: {
          id: imageId,
          task_id: taskId,
          image_filename: imageFile.filename,
          image_path: imagePath,
          uploaded_by: uploadedBy,
          uploaded_at: new Date().toISOString()
        }
      });

      await logAudit(conn, uploadedBy, 'admin', 'TASK_IMAGE_UPLOAD', { taskId, imageId });
    } catch (err) {
      console.error('Image upload database error:', err);
      // File was saved but database insert failed - clean up the file
      try {
        fs.unlinkSync(path.join(TASK_IMAGES_DIR, imageFile.filename));
      } catch (e) {
        console.error('Failed to delete uploaded file:', e);
      }
      res.status(500).json({ ok: false, error: 'Failed to save image information' });
    } finally {
      conn.release();
    }
  });
});

// Get images for a task
app.get('/api/maintenance/tasks/:taskId/images', async (req, res) => {
  const { taskId } = req.params;
  const { userId, userRole } = req.query;

  // ⚠️ REQUIRED: userId and userRole needed to prevent data leakage
  if (!userId || !userRole) {
    return res.status(403).json({ ok: false, message: 'Unauthorized - userId and userRole are required' });
  }

  if (!pool) {
    return res.json({ ok: true, images: [] });
  }

  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT ti.id, ti.task_id, ti.image_filename, ti.image_path, ti.uploaded_by, ti.uploaded_at, 
              a.name as uploaded_by_name
       FROM tasks_images ti
       LEFT JOIN admins a ON ti.uploaded_by = a.admin_id
       WHERE ti.task_id = ?
       ORDER BY ti.uploaded_at DESC`,
      [taskId]
    );

    const images = rows.map(row => ({
      id: row.id,
      image_id: row.id,
      task_id: row.task_id,
      image_filename: row.image_filename,
      image_path: row.image_path,
      uploaded_by: row.uploaded_by_name || 'Unknown',
      uploaded_at: row.uploaded_at
    }));

    res.json({ ok: true, images });
  } catch (err) {
    console.error('Fetch task images error:', err);
    res.json({ ok: true, images: [] });
  } finally {
    conn.release();
  }
});

// Delete image from a task
app.delete('/api/maintenance/tasks/:taskId/images/:imageId', async (req, res) => {
  const { taskId, imageId } = req.params;
  const { userId, role } = req.body;

  if (!pool) {
    return res.json({ ok: true, message: 'Image deleted successfully' });
  }

  const conn = await pool.getConnection();
  try {
    // Get image info first
    const [rows] = await conn.execute(
      `SELECT image_path, uploaded_by FROM tasks_images WHERE id = ? AND task_id = ?`,
      [imageId, taskId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ ok: false, error: 'Image not found' });
    }

    const imagePath = rows[0].image_path;
    const uploadedBy = rows[0].uploaded_by;

    // Check permissions - only uploader, superadmin, or user can delete
    if (role !== 'superadmin' && userId !== uploadedBy) {
      return res.status(403).json({ ok: false, error: 'Unauthorized - you cannot delete this image' });
    }

    // Delete from database
    await conn.execute(
      `DELETE FROM tasks_images WHERE id = ? AND task_id = ?`,
      [imageId, taskId]
    );

    // Delete file from disk
    const fullPath = path.join(__dirname, 'public', imagePath);
    if (fs.existsSync(fullPath)) {
      try {
        fs.unlinkSync(fullPath);
      } catch (err) {
        console.error('Failed to delete image file:', err);
        // Don't fail the request if file deletion fails
      }
    }

    await logAudit(conn, userId, role, 'TASK_IMAGE_DELETE', { taskId, imageId });

    res.json({ ok: true, message: 'Image deleted successfully' });
  } catch (err) {
    console.error('Delete image error:', err);
    res.status(500).json({ ok: false, error: 'Failed to delete image' });
  } finally {
    conn.release();
  }
});

// ====== WATER CHANGE LOGGING ENDPOINTS ======

// Log a water change event
app.post('/api/maintenance/water-change', async (req, res) => {
  const { aquariumId, userId, percentageChanged, notes } = req.body;
  
  if (!aquariumId || !userId) {
    return res.status(400).json({ ok: false, message: 'Missing aquariumId or userId' });
  }
  
  if (!pool) {
    // Demo mode
    return res.json({ ok: true, message: 'Water change logged', logId: Math.random() });
  }
  
  const conn = await pool.getConnection();
  try {
    const today = new Date().toISOString().split('T')[0];
    const [result] = await conn.execute(
      `INSERT INTO water_change_logs (aquarium_id, admin_id, logged_date, percentage_changed, notes)
       VALUES (?, ?, ?, ?, ?)`,
      [parseInt(aquariumId, 10), parseInt(userId, 10), today, percentageChanged || 25, notes || null]
    );
    
    await logAudit(conn, userId, 'admin', 'WATER_CHANGE_LOG', { 
      aquariumId, 
      percentage: percentageChanged || 25,
      notes 
    });
    
    res.json({ 
      ok: true, 
      message: 'Water change logged successfully', 
      logId: result.insertId,
      loggedDate: today
    });
  } catch (err) {
    console.error('Log water change error:', err);
    res.status(500).json({ ok: false, message: 'Error logging water change' });
  } finally {
    conn.release();
  }
});

// Get water change history for an aquarium
app.get('/api/maintenance/water-change/history/:aquariumId', async (req, res) => {
  const { aquariumId } = req.params;
  const { limit = 20, userId, userRole } = req.query;
  
  // ⚠️ REQUIRED: userId and userRole needed to prevent data leakage
  if (!userId || !userRole) {
    return res.status(403).json({ ok: false, message: 'Unauthorized - userId and userRole are required' });
  }
  
  if (!pool) {
    // Demo mode
    return res.json({ 
      ok: true, 
      history: [
        { id: 1, logged_date: '2026-03-25', percentage_changed: 25, notes: 'Routine change' }
      ] 
    });
  }
  
  const conn = await pool.getConnection();
  try {
    // ⚠️ Verify user has access to this aquarium
    const hasAccess = await userCanAccessAquarium(conn, userId, userRole, parseInt(aquariumId, 10));
    if (!hasAccess) {
      return res.status(403).json({ ok: false, message: 'Unauthorized - no access to this aquarium' });
    }

    const [rows] = await conn.execute(
      `SELECT id, logged_date, percentage_changed, notes, logged_time 
       FROM water_change_logs 
       WHERE aquarium_id = ? 
       ORDER BY logged_time DESC 
       LIMIT ?`,
      [parseInt(aquariumId, 10), Math.min(parseInt(limit, 10), 100)]
    );
    
    res.json({ ok: true, history: rows || [] });
  } catch (err) {
    console.error('Get water change history error:', err);
    res.json({ ok: true, history: [] });
  } finally {
    conn.release();
  }
});

// Get water change stats for an aquarium (last 30 days)
app.get('/api/maintenance/water-change/stats/:aquariumId', async (req, res) => {
  const { aquariumId } = req.params;
  const { userId, userRole } = req.query;
  
  // ⚠️ REQUIRED: userId and userRole needed to prevent data leakage
  if (!userId || !userRole) {
    return res.status(403).json({ ok: false, message: 'Unauthorized - userId and userRole are required' });
  }
  
  if (!pool) {
    return res.json({ 
      ok: true, 
      stats: { 
        totalChanges: 4, 
        averagePercentage: 25, 
        lastChange: '2026-03-25' 
      } 
    });
  }
  
  const conn = await pool.getConnection();
  try {
    // ⚠️ Verify user has access to this aquarium
    const hasAccess = await userCanAccessAquarium(conn, userId, userRole, parseInt(aquariumId, 10));
    if (!hasAccess) {
      return res.status(403).json({ ok: false, message: 'Unauthorized - no access to this aquarium' });
    }

    const [stats] = await conn.execute(
      `SELECT 
        COUNT(*) as totalChanges, 
        AVG(percentage_changed) as averagePercentage,
        MAX(logged_date) as lastChange
       FROM water_change_logs 
       WHERE aquarium_id = ? 
       AND logged_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)`,
      [parseInt(aquariumId, 10)]
    );
    
    res.json({ ok: true, stats: stats[0] || {} });
  } catch (err) {
    console.error('Get water change stats error:', err);
    res.json({ ok: true, stats: {} });
  } finally {
    conn.release();
  }
});

// Profile GET/POST endpoints (supports image upload if multer is available)
if (multer) {
  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname) || '';
      const name = Date.now() + '-' + Math.round(Math.random() * 1e6) + ext;
      cb(null, name);
    }
  });
  const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

  app.post('/api/profile', upload.single('picture'), async (req, res) => {
    try {
      const { id, role, name, email, phone } = req.body || {};
      console.log('POST /api/profile received:', { id, role, name, email, phone, hasFile: !!req.file });
      
      if (!id || !role) {
        console.error('Missing required fields:', { id, role });
        return res.status(400).json({ ok: false, message: 'Missing id or role' });
      }

      const imageUrl = req.file ? `/images/avatars/${req.file.filename}` : null;

      if (!pool) {
        // Demo mode - return updated user
        const demoUser = { id, name: name || 'Demo User', email: email || 'demo@example.com', phone: phone || null, role, profile_image: imageUrl };
        return res.json({ ok: true, user: demoUser });
      }

      const conn = await pool.getConnection();
      try {
        const table = role === 'superadmin' ? 'superadmins' : 'admins';
        const idField = role === 'superadmin' ? 'superadmin_id' : 'admin_id';

        await conn.execute(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS profile_image VARCHAR(255)`);

        const updateSql = `UPDATE ${table} SET name = ?, email = ?, phone = ?, profile_image = ? WHERE ${idField} = ?`;
        await conn.execute(updateSql, [name || null, email || null, phone || null, imageUrl || null, id]);

        await logAudit(conn, id, role, 'PROFILE_UPDATE', { name, email, phone, profile_image: imageUrl });

        res.json({ ok: true, user: { id, name, email, phone, role, profile_image: imageUrl } });
      } finally {
        conn.release();
      }
    } catch (err) {
      console.error('Profile update error:', err);
      res.status(500).json({ ok: false, message: 'Profile update failed: ' + err.message });
    }
  });
} else {
  // Multer not available - accept JSON updates without image
  app.post('/api/profile', async (req, res) => {
    try {
      const { id, role, name, email, phone, profile_image } = req.body || {};
      if (!id || !role) return res.status(400).json({ ok: false, message: 'Missing id or role' });

      if (!pool) return res.json({ ok: true, user: { id, name, email, phone, role, profile_image: profile_image || null } });

      const conn = await pool.getConnection();
      try {
        const table = role === 'superadmin' ? 'superadmins' : 'admins';
        const idField = role === 'superadmin' ? 'superadmin_id' : 'admin_id';
        await conn.execute(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS profile_image VARCHAR(255)`);
        const updateSql = `UPDATE ${table} SET name = ?, email = ?, phone = ?, profile_image = ? WHERE ${idField} = ?`;
        await conn.execute(updateSql, [name || null, email || null, phone || null, profile_image || null, id]);
        await logAudit(conn, id, role, 'PROFILE_UPDATE', { name, email, phone, profile_image });
        res.json({ ok: true, user: { id, name, email, phone, role, profile_image: profile_image || null } });
      } finally {
        conn.release();
      }
    } catch (err) {
      console.error('Profile update error:', err);
      res.status(500).json({ ok: false, message: 'Profile update failed' });
    }
  });

}

// Fetch profile
app.get('/api/profile', async (req, res) => {
  try {
    const { userId, role } = req.query;
    if (!userId || !role) return res.status(400).json({ ok: false, message: 'Missing userId or role' });

    if (!pool) {
      return res.json({ ok: true, user: { id: userId, name: 'Demo User', email: 'demo@example.com', role, profile_image: null, iot_pin: null } });
    }

    const conn = await pool.getConnection();
    try {
      const table = role === 'superadmin' ? 'superadmins' : 'admins';
      const idField = role === 'superadmin' ? 'superadmin_id' : 'admin_id';
      const [rows] = await conn.execute(`SELECT ${idField} AS id, name, email, phone, profile_image, iot_pin FROM ${table} WHERE ${idField} = ?`, [userId]);
      if (rows.length === 0) return res.status(404).json({ ok: false, message: 'User not found' });
      const user = rows[0];
      res.json({ ok: true, user });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Profile fetch error:', err);
    res.status(500).json({ ok: false, message: 'Unable to fetch profile' });
  }
});

// Configure multer for company logo uploads
let logoUpload = null;
if (multer) {
  const logoStorage = multer.diskStorage({
    destination: (req, file, cb) => {
      const logoDir = path.join(__dirname, 'public', 'uploads', 'logos');
      if (!fs.existsSync(logoDir)) {
        fs.mkdirSync(logoDir, { recursive: true });
      }
      cb(null, logoDir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname) || '';
      const name = Date.now() + '-' + Math.round(Math.random() * 1e6) + ext;
      cb(null, name);
    }
  });
  logoUpload = multer({ storage: logoStorage, limits: { fileSize: 5 * 1024 * 1024 } });
}

// Get Company Settings - supports both superadminId and adminId
app.get('/api/company-settings', async (req, res) => {
  try {
    const { superadminId, adminId } = req.query;
    
    if (!superadminId && !adminId) {
      return res.status(400).json({ ok: false, message: 'Missing superadminId or adminId' });
    }

    if (!pool) {
      return res.json({ ok: true, settings: { company_name: 'Demo Company', company_logo: null } });
    }

    const conn = await pool.getConnection();
    try {
      let actualSuperadminId = superadminId;
      
      // If adminId is provided, get the superadmin_id from the admin's record
      if (adminId && !superadminId) {
        const [adminRows] = await conn.execute(
          `SELECT created_by_superadmin FROM admins WHERE admin_id = ?`,
          [adminId]
        );
        if (adminRows.length === 0) {
          return res.status(404).json({ ok: false, message: 'Admin not found' });
        }
        actualSuperadminId = adminRows[0].created_by_superadmin;
      }
      
      const [rows] = await conn.execute(
        `SELECT company_name, company_logo FROM company_settings WHERE superadmin_id = ?`,
        [actualSuperadminId]
      );
      const settings = rows.length > 0 ? rows[0] : { company_name: '', company_logo: null };
      res.json({ ok: true, settings });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Company settings fetch error:', err);
    res.status(500).json({ ok: false, message: 'Unable to fetch company settings' });
  }
});

// Update Company Settings (without logo)
app.put('/api/company-settings', async (req, res) => {
  try {
    const { superadminId, company_name } = req.body;
    if (!superadminId || !company_name) {
      return res.status(400).json({ ok: false, message: 'Missing required fields' });
    }

    if (!pool) {
      return res.json({ ok: true, settings: { company_name } });
    }

    const conn = await pool.getConnection();
    try {
      // Check if record exists
      const [existing] = await conn.execute(`SELECT setting_id FROM company_settings WHERE superadmin_id = ?`, [superadminId]);
      
      if (existing.length > 0) {
        // Update existing
        await conn.execute(`UPDATE company_settings SET company_name = ? WHERE superadmin_id = ?`, 
          [company_name, superadminId]);
      } else {
        // Insert new
        await conn.execute(`INSERT INTO company_settings (superadmin_id, company_name) VALUES (?, ?)`, 
          [superadminId, company_name]);
      }

      res.json({ ok: true, settings: { company_name } });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Company settings update error:', err);
    res.status(500).json({ ok: false, message: 'Unable to update company settings' });
  }
});

// Save Company Settings (with logo upload)
app.post('/api/company-settings', logoUpload ? logoUpload.single('company_logo') : (req, res, next) => next(), async (req, res) => {
  try {
    const { superadminId, company_name } = req.body;
    if (!superadminId || !company_name) {
      return res.status(400).json({ ok: false, message: 'Missing required fields' });
    }

    if (!pool) {
      return res.json({ ok: true, settings: { company_name, company_logo: null } });
    }

    const conn = await pool.getConnection();
    try {
      let companyLogoPath = null;
      if (req.file) {
        companyLogoPath = `/uploads/logos/${req.file.filename}`;
      }

      // Check if record exists
      const [existing] = await conn.execute(`SELECT setting_id FROM company_settings WHERE superadmin_id = ?`, [superadminId]);
      
      if (existing.length > 0) {
        // Update existing
        if (companyLogoPath) {
          await conn.execute(`UPDATE company_settings SET company_name = ?, company_logo = ? WHERE superadmin_id = ?`, 
            [company_name, companyLogoPath, superadminId]);
        } else {
          await conn.execute(`UPDATE company_settings SET company_name = ? WHERE superadmin_id = ?`, 
            [company_name, superadminId]);
        }
      } else {
        // Insert new
        await conn.execute(`INSERT INTO company_settings (superadmin_id, company_name, company_logo) VALUES (?, ?, ?)`, 
          [superadminId, company_name, companyLogoPath]);
      }

      res.json({ ok: true, settings: { company_name, company_logo: companyLogoPath } });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Company settings save error:', err);
    res.status(500).json({ ok: false, message: 'Unable to save company settings' });
  }
});

// Aquassistance response cache (in-memory) for common questions
const chatbotCache = new Map();
const CACHE_TTL = 1000 * 60 * 30; // 30 minutes
const CACHE_MAX_SIZE = 500; // Maximum cached responses

// Normalize question for cache lookup
function normalizeQuestion(text) {
  return text.toLowerCase().trim().replace(/[?!.,]/g, '').substring(0, 100);
}

// Chatbot health check endpoint - now using Tuqlas
app.get('/api/chatbot/health', async (req, res) => {
  res.json({
    ok: true,
    chatbotProvider: 'Tuqlas',
    available: true,
    message: 'Chatbot is powered by Tuqlas widget',
    tuqlasKey: 'tq_live_6c98f0e0afa319df327983cc5849712caca8a61c',
    tuqlasApi: 'https://www.tuqlas.com'
  });
});

// Get all chat sessions for a user
app.get('/api/chatbot/sessions', async (req, res) => {
  try {
    const { userId, role } = req.query;
    if (!userId || !role) return res.status(400).json({ ok: false, message: 'Missing userId or role' });
    const r = String(role).toLowerCase();
    if (r !== 'superadmin' && r !== 'admin') return res.status(400).json({ ok: false, message: 'Invalid role' });

    if (!pool) {
      return res.json({ ok: true, sessions: [] });
    }

    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.execute(
        `SELECT id, title, created_at, updated_at
         FROM chat_sessions
         WHERE user_id = ? AND user_role = ?
         ORDER BY updated_at DESC`,
        [userId, r]
      );
      const sessions = rows.map(row => ({
        id: row.id,
        title: row.title,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      }));
      res.json({ ok: true, sessions });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Get chat sessions error:', err);
    res.status(500).json({ ok: false, message: 'Failed to load chat sessions', error: err.message });
  }
});

// Create a new chat session
app.post('/api/chatbot/sessions', async (req, res) => {
  try {
    const { userId, role, title } = req.body;
    if (!userId || !role) return res.status(400).json({ ok: false, message: 'Missing userId or role' });
    const r = String(role).toLowerCase();
    if (r !== 'superadmin' && r !== 'admin') return res.status(400).json({ ok: false, message: 'Invalid role' });

    if (!pool) {
      return res.json({ ok: true, sessionId: 0 });
    }

    const conn = await pool.getConnection();
    try {
      const sessionTitle = title || `Chat - ${new Date().toLocaleDateString()}`;
      const [result] = await conn.execute(
        `INSERT INTO chat_sessions (user_id, user_role, title) VALUES (?, ?, ?)`,
        [userId, r, sessionTitle]
      );
      res.json({ ok: true, sessionId: result.insertId });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Create chat session error:', err);
    res.status(500).json({ ok: false, message: 'Failed to create chat session', error: err.message });
  }
});

// Get messages for a specific chat session
app.get('/api/chatbot/sessions/:sessionId/messages', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { userId, role } = req.query;
    
    if (!sessionId || !userId || !role) {
      return res.status(400).json({ ok: false, message: 'Missing sessionId, userId, or role' });
    }
    
    const r = String(role).toLowerCase();
    if (r !== 'superadmin' && r !== 'admin') {
      return res.status(400).json({ ok: false, message: 'Invalid role' });
    }

    if (!pool) {
      return res.json({ ok: true, messages: [] });
    }

    const conn = await pool.getConnection();
    try {
      // Verify session belongs to this user
      const [sessionRows] = await conn.execute(
        `SELECT id FROM chat_sessions WHERE id = ? AND user_id = ? AND user_role = ?`,
        [sessionId, userId, r]
      );
      
      if (sessionRows.length === 0) {
        return res.status(403).json({ ok: false, message: 'Session not found or unauthorized' });
      }

      // Get messages
      const [rows] = await conn.execute(
        `SELECT message_type AS type, content, link, created_at AS timestamp
         FROM chatbot_messages
         WHERE session_id = ?
         ORDER BY created_at ASC`,
        [sessionId]
      );

      const messages = rows.map(row => ({
        type: row.type,
        content: row.content,
        link: row.link || null,
        timestamp: row.timestamp
      }));

      res.json({ ok: true, messages });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Get session messages error:', err);
    res.status(500).json({ ok: false, message: 'Failed to load session messages', error: err.message });
  }
});

// Delete a chat session
app.delete('/api/chatbot/sessions/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { userId, role } = req.query;
    if (!userId || !role) return res.status(400).json({ ok: false, message: 'Missing userId or role' });
    const r = String(role).toLowerCase();
    if (r !== 'superadmin' && r !== 'admin') return res.status(400).json({ ok: false, message: 'Invalid role' });

    if (!pool) {
      return res.json({ ok: true, deleted: true });
    }

    const conn = await pool.getConnection();
    try {
      await conn.execute(
        `DELETE FROM chat_sessions WHERE id = ? AND user_id = ? AND user_role = ?`,
        [sessionId, userId, r]
      );
      res.json({ ok: true, deleted: true });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Delete chat session error:', err);
    res.status(500).json({ ok: false, message: 'Failed to delete chat session', error: err.message });
  }
});

// Update POST endpoint for messages to support sessionId
// Chatbot memory: append one message for the current user - UPDATED to support session_id
app.post('/api/chatbot/messages', async (req, res) => {
  try {
    const { userId, role, type, content, link, sessionId } = req.body;
    if (!userId || !role || !type || content === undefined) {
      return res.status(400).json({ ok: false, message: 'Missing userId, role, type, or content' });
    }
    const r = String(role).toLowerCase();
    if (r !== 'superadmin' && r !== 'admin') return res.status(400).json({ ok: false, message: 'Invalid role' });
    if (type !== 'user' && type !== 'bot') return res.status(400).json({ ok: false, message: 'Invalid type (user|bot)' });

    if (!pool) {
      return res.json({ ok: true, saved: true });
    }

    const conn = await pool.getConnection();
    try {
      await conn.execute(
        `INSERT INTO chatbot_messages (session_id, user_id, user_role, message_type, content, link) VALUES (?, ?, ?, ?, ?, ?)`,
        [sessionId || null, userId, r, type, String(content), link || null]
      );
      res.json({ ok: true, saved: true });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Chatbot messages POST error:', err);
    res.status(500).json({ ok: false, message: 'Failed to save message', error: err.message });
  }
});

// Legacy: Get all messages for the current user (for backward compatibility)
app.get('/api/chatbot/messages', async (req, res) => {
  try {
    const { userId, role } = req.query;
    if (!userId || !role) return res.status(400).json({ ok: false, message: 'Missing userId or role' });
    const r = String(role).toLowerCase();
    if (r !== 'superadmin' && r !== 'admin') return res.status(400).json({ ok: false, message: 'Invalid role' });

    if (!pool) {
      return res.json({ ok: true, messages: [] });
    }

    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.execute(
        `SELECT message_type AS type, content, link, created_at AS timestamp
         FROM chatbot_messages
         WHERE user_id = ? AND user_role = ?
         ORDER BY created_at ASC`,
        [userId, r]
      );
      const messages = rows.map(row => ({
        type: row.type,
        content: row.content,
        link: row.link || null,
        timestamp: row.timestamp
      }));
      res.json({ ok: true, messages });
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error('Chatbot messages GET error:', err);
    res.status(500).json({ ok: false, message: 'Failed to load chatbot history', error: err.message });
  }
});

// Chatbot API endpoint with aquarium knowledge base
app.post('/api/chatbot', async (req, res) => {
  try {
    const { message, conversationHistory } = req.body;
    
    if (!message || !message.trim()) {
      return res.status(400).json({ ok: false, message: 'Message is required' });
    }

    // Aquarium knowledge base
    const knowledgeBase = {
      'setting up fishtanks': {
        response: `🐠 SETTING UP YOUR FIRST AQUARIUM

✅ DO's:
• Choose appropriate tank size (20+ gallons for beginners)
• Use dechlorinated water
• Cycle tank for 6-8 weeks before adding fish
• Install proper filtration and aeration
• Add substrate and live plants

❌ DON'Ts:
• Rush the nitrogen cycle
• Overcrowd the tank
• Use tap water directly
• Skip maintenance routines`,
        link: 'https://thefilipinodoctor.com/article/setting-up-your-first-aquarium'
      },
      "do's and don'ts": {
        response: `✅ DO's:
• Perform 25-30% weekly water changes
• Test water parameters regularly
• Feed fish once or twice daily
• Clean filter media in old tank water
• Quarantine new fish before adding

❌ DON'Ts:
• Overfeed (causes water quality issues)
• Use soap or chemicals to clean
• Perform large water changes suddenly
• Mix incompatible fish species
• Place tank in direct sunlight`,
        link: 'https://www.aqueon.com/articles/dos-donts'
      },
      'water quality': {
        response: `💧 WATER QUALITY PARAMETERS

🌡️ Temperature: 72-78°F (22-26°C)
📊 pH Level: 6.5-7.5
☠️ Ammonia: 0 ppm (toxic!)
💀 Nitrite: 0 ppm (toxic!)
🌱 Nitrate: 5-20 ppm (safe)

Test regularly with quality test kits.
High ammonia/nitrite = cycle issues`,
        link: 'https://www.liveaquaria.com/article/35/?aid=35'
      },
      'common problems': {
        response: `⚠️ COMMON AQUARIUM PROBLEMS

🐟 Fish Gasping at Surface
→ Poor oxygen; check aeration

🌫️ Cloudy Water
→ Bacterial bloom; 25% water change

💛 Yellow/Brown Water
→ Tannins; use activated carbon

🦠 White Spots on Fish
→ Ich disease; isolate, raise temp

🍃 Algae Overgrowth
→ Reduce light, increase water changes

💀 Fish Dying
→ Check parameters, test ammonia`,
        link: 'https://www.aqueon.com/articles/15-common-fish-tank-problems-and-how-to-avoid-them'
      },
      'maintenance': {
        response: `🧹 AQUARIUM MAINTENANCE SCHEDULE

📅 DAILY:
• Check water temperature
• Observe fish behavior
• Feed appropriately

📅 WEEKLY:
• 25-30% water change
• Clean filter media
• Test parameters
• Remove uneaten food

📅 MONTHLY:
• Deep clean substrate
• Clean tank walls
• Check equipment
• Trim live plants

📅 QUARTERLY:
• Replace filter cartridge
• Deep clean decorations`,
        link: 'https://aquascape.ph/blog/maintaining-aquarium-ph-level/'
      },
      'beginner fish': {
        response: `🐟 BEST BEGINNER FISH SPECIES

🏆 GUPPIES
• Size: 1-2 inches | Tank: 10+ gallons
• Hardy, colorful, easy to care for
• Great for first-timers!

🏆 NEON TETRAS
• Size: 1-1.5 inches | Tank: 10+ gallons
• Peaceful schooling fish
• Stunning blue-red coloring

🏆 CORYDORAS CATFISH
• Size: 1-2 inches | Tank: 20+ gallons
• Bottom feeders, clean substrate
• Very docile & useful

🏆 DWARF GOURAMIS
• Size: 2 inches | Tank: 10+ gallons
• Peaceful, colorful
• Male can be territorial

🏆 MOLLY & PLATY FISH
• Size: 2-3 inches | Tank: 10+ gallons
• Hardy, colorful, prolific breeders`,
        link: 'https://www.aqueon.com/articles/17-best-beginner-fish'
      },
      'goldfish': {
        response: `🐠 GOLDFISH CARE GUIDE

⚠️ TANK REQUIREMENTS:
• First goldfish: 20 gallons minimum
• Each additional: +10 gallons
• Need strong filtration
• Prefer cooler water (60-72°F)

✅ CHARACTERISTICS:
• Lifespan: 10-20+ years
• Messy eaters, produce lots of waste
• Need frequent water changes (25-50%)
• Outgrow small bowls quickly

🚫 COMMON MISTAKES:
• Keep in bowls (WRONG!)
• Overfeeding
• Lack of proper filtration
• Housing with tropical fish (temp difference)

💡 PRO TIP: Goldfish need a LOT of space and care. Not beginner-friendly!`,
        link: 'https://www.petco.com/content/petco/PetcoStore/en_US/pet-services/resource-center/fish/goldfish-care'
      },
      'betta fish': {
        response: `🐠 BETTA FISH (SIAMESE FIGHTING FISH)

📊 TANK REQUIREMENTS:
• Minimum: 5 gallons (10+ is better!)
• Temperature: 75-80°F (heater needed)
• Must have filter & hiding spots
• Never in bowls!

✅ CHARACTERISTICS:
• Beautiful flowing fins
• Aggressive toward other males
• Can live 3-5 years with proper care
• Solo fish (except females in "sorority")

⚠️ IMPORTANT:
• Males MUST be housed alone
• Cannot be with fin-nippers
• Slow current (not strong filters)
• Feed high-protein pellets

🎨 TYPES: Red, Blue, Green, Yellow, Koi & more!`,
        link: 'https://www.bettafish.com/betta-fish-care/'
      },
      'tropical fish': {
        response: `🌴 TROPICAL FISH GUIDE

🌡️ WATER REQUIREMENTS:
• Temperature: 74-80°F (heater needed)
• pH: 6.0-8.0 (varies by species)
• Needs filtration & aeration
• 10+ gallon tank recommended

🐠 POPULAR TROPICAL FISH:

🔶 DANIOS - Fast, active, colorful
🟡 TETRAS - Small, peaceful, schooling
🟠 RASBORAS - Tiny, beautiful schoolers
🟤 LOACHES - Bottom dwellers, friendly
🟣 HATCHETFISH - Unique shape, peaceful

✅ CARE TIPS:
• Create hiding spots with plants
• Keep compatible species together
• Regular water changes (20-30% weekly)
• Feed 1-2 times daily`,
        link: 'https://www.thesprucepets.com/tropical-fish-5081253'
      },
      'fish compatibility': {
        response: `⚠️ FISH COMPATIBILITY GUIDE

✅ PEACEFUL COMBOS:
✓ Tetras + Corydoras + Pleco
✓ Guppies + Mollies + Platies
✓ Danios + Rasboras + Loaches
✓ Peaceful community tanks

❌ INCOMPATIBLE MIXES:
✗ Males of same aggressive species
✗ Bettas with colorful/nippy fish
✗ Large cichlids + small fish
✗ Goldfish + tropical fish (temp)
✗ Fast swimmers + slow fish
✗ Carnivores + small fish (food!)

🎯 COMPATIBILITY FACTORS:
• Aggression level
• Size differences
• Temperature needs
• Water pH/hardness
• Dietary requirements
• Territorial behavior

💡 RULE: If unsure, research before mixing!`,
        link: 'https://www.aquariumcoop.com/blogs/aquarium/fish-tank-compatibility'
      },
      'fish feeding': {
        response: `🍽️ FISH FEEDING GUIDE

📋 FEEDING SCHEDULE:
• Most fish: Once or twice daily
• Feed only what they eat in 2-5 mins
• Skip one day per week (fasting)
• Remove uneaten food

🥘 FOOD TYPES:
• Pellets: Staple for most fish
• Flakes: Good but lower quality
• Frozen: Bloodworms, brine shrimp
• Vegetables: For herbivores (algae wafers)
• Live: Occasional treat

⚠️ OVERFEEDING RISKS:
• Excess waste → Ammonia spike
• Bloating & constipation
• Cloudy water & algae
• Fish death from starvation? NO! From waste

💡 TIPS:
• Use pinch test (feed small amount)
• Different fish need different foods
• Vary diet for nutrition
• Store food in cool, dry place`,
        link: 'https://www.aqueon.com/articles/betta-fish-feeding'
      },
      'algae': {
        response: `🍃 ALGAE CONTROL IN AQUARIUMS

🔍 TYPES OF ALGAE:
🟢 Green Algae - Most common, usually harmless
🟤 Brown Algae - Common in new tanks
🔴 Red/Blue-Green - Harder to control, toxic!
⚫ Black Brush Algae - Stubborn, slow growing

📋 CAUSES:
• Too much light (8+ hours daily)
• High nitrate levels (overfeeding)
• Inconsistent water changes
• Poor filtration

✅ PREVENTION & CONTROL:
• Reduce light to 6-8 hours/day
• 25-30% weekly water changes
• Don't overfeed
• Add algae-eating fish (pleco, otocinclus)
• Use algae scraper weekly
• Remove manually when possible

🐠 ALGAE-EATING FISH:
• Plecos (get big!)
• Otocinclus catfish
• Amano shrimp
• Chinese algae eaters`,
        link: 'https://www.aqueon.com/articles/how-to-control-algae-in-an-aquarium'
      },
      'tilapia': {
        response: `🐠 TILAPIA FISH GUIDE

📊 BASIC INFO:
• Size: 4-10 inches (species dependent)
• Tank: 40+ gallons for single, 75+ for pairs
• Lifespan: 5-8 years
• Temperature: 77-82°F

✅ CHARACTERISTICS:
• Hardy & fast-growing
• Excellent for beginners (once established)
• Can be aggressive & territorial
• Prolific breeders
• Great for aquaponics systems

🍽️ DIET:
• Omnivorous - pellets, vegetables, insects
• High protein needs
• Will eat aquatic plants
• Feed 2-3 times daily

⚠️ IMPORTANT:
• Aggressive toward smaller fish
• Males territorial, may fight
• Need quality filtration (heavy waste)
• Keep separate if aggression issues`,
        link: 'https://www.liveaquaria.com/article/176/'
      },
      'angelfish': {
        response: `🐠 ANGELFISH CARE GUIDE

📊 TANK REQUIREMENTS:
• Minimum: 20 gallons (taller is better)
• Temperature: 74-82°F
• pH: 6.5-7.5
• Lifespan: 8-10 years

✅ CHARACTERISTICS:
• Beautiful flowing fins
• Semi-aggressive (will hunt small fish)
• Peaceful with similar-sized fish
• Mate for life & excellent parents
• Active & interactive

🐟 TANK MATES:
✓ Other angels, tetras, corydoras
✗ Small fish, neon tetras (eaten!)
✗ Barbs (fin nippers)

🍽️ FEEDING:
• High-quality pellets
• Live or frozen foods (mosquito larvae)
• Feed 2-3 times daily
• Supplement with vegetables`,
        link: 'https://www.aqueon.com/articles/freshwater-angelfish'
      },
      'discus': {
        response: `🐠 DISCUS FISH (KINGS OF AQUARIUM)

📊 CARE REQUIREMENTS:
• Tank: 50+ gallons (tall setup)
• Temperature: 82-88°F (warm!)
• pH: 5.0-7.0 (acidic)
• Lifespan: 10+ years

✅ CHARACTERISTICS:
• Stunning round disc shape
• Require consistent conditions
• Peaceful but timid
• School together (keep 6+ for best behavior)
• Need excellent filtration

⚠️ IMPORTANT NOTES:
• NOT beginner-friendly!
• Very sensitive to water changes
• Require pristine water quality
• Expensive ($20-50+ each)
• Daily feeding crucial

🐟 COMPATIBLE TANK MATES:
✓ Other discus, cardinal tetras, corydoras
✗ Aggressive fish
✗ Fin nippers`,
        link: 'https://www.discusfish.info/'
      },
      'cichlids': {
        response: `🐠 CICHLID FISH OVERVIEW

📊 GENERAL INFO:
• Diverse family (500+ species)
• Sizes: 2 inches to 3+ feet
• Temperature: 68-82°F (species dependent)
• Lifespan: 5-20+ years

🎨 POPULAR TYPES:
🔵 Oscar - Large, intelligent, 12" | 55+ gal
🟡 Convict - Colorful, aggressive, 5" | 20+ gal
🟠 Ram - Dwarf, peaceful, 3" | 20+ gal
🟣 Peacock - African, colorful, 4-5" | 40+ gal

✅ GENERAL TRAITS:
• Intelligent & interactive
• Often territorial & aggressive
• Many are prolific breeders
• Require quality diet

⚠️ IMPORTANT:
• Research specific species
• Tank size is critical
• Compatibility varies widely
• Not community fish (mostly)`,
        link: 'https://www.liveaquaria.com/product/category/5/'
      },
      'shrimp': {
        response: `🦐 AQUARIUM SHRIMP GUIDE

📊 POPULAR SHRIMP SPECIES:

🔴 CHERRY SHRIMP
• Size: 1-1.5 inches | Tank: 10+ gallons
• Easy care, colorful, prolific
• Best for beginners!

🟠 AMANO SHRIMP
• Size: 2 inches | Tank: 10+ gallons
• Excellent algae eaters
• Live longer (2-3 years)

🟡 GHOST SHRIMP
• Size: 1.5 inches | Tank: 5+ gallons
• Cheap & hardy
• Good cleaners but short-lived

⚠️ CARE REQUIREMENTS:
• Temperature: 72-78°F
• pH: 6.5-8.0
• Gentle water flow
• Hiding spots essential
• Keep away from fish that eat shrimp

🍽️ FEEDING:
• Vegetables (blanched), pellets, algae
• Feed sparingly
• Scavenge leftover food`,
        link: 'https://www.aquariumcoop.com/blogs/aquarium/freshwater-shrimp'
      },
      'arowana': {
        response: `🐠 AROWANA FISH 💧 FRESHWATER/BRACKISH

📊 TANK: 75+ gal | Size: 24-36" | Temp: 72-82°F | Lifespan: 10-20 yrs
✅ Ancient predatory fish, graceful, aggressive to smaller fish
🍽️ Diet: Live fish, frozen shrimp, large pellets
⚠️ VERY expensive ($50-500+), need jumper covers`,
        link: 'https://www.liveaquaria.com/article/54/'
      },
      'flowerhorn': {
        response: `🐠 FLOWERHORN CICHLID 💧 FRESHWATER

📊 TANK: 55+ gal | Size: 6-12" | Temp: 75-81°F | Lifespan: 4-8 yrs
✅ Colorful, intelligent, unique head bump (nuchal hump)
⚠️ CANNOT be with other fish - extremely aggressive & territorial!
🍽️ Diet: High-protein pellets, shrimp, vegetables
💡 EXPERT-ONLY fish!`,
        link: 'https://www.liveaquaria.com/article/135/'
      },
      'oscar': {
        response: `🐠 OSCAR FISH 💧 FRESHWATER

📊 TANK: 55+ gal | Size: 12" | Temp: 74-81°F | Lifespan: 10-15 yrs
✅ Large colorful cichlid, intelligent, recognize owner
✓ Tank mates: Similar-sized peaceful fish, large plecos
✗ NOT with: Small fish (eaten!), fin-nippers
🍽️ Quality cichlid pellets, live/frozen shrimp & fish`,
        link: 'https://www.liveaquaria.com/article/136/'
      },
      'gourami': {
        response: `🐠 GOURAMI FISH 💧 FRESHWATER

🔵 DWARF: 2" | 10+ gal | Peaceful | BEST for community
🟡 HONEY: 1.5" | 5+ gal | Shy, good for planted tanks
🟠 BLUE: 4-5" | 20+ gal | Semi-aggressive, colorful

✅ Labyrinth fish (breathe air), interactive
⚠️ Males may fight, need surface access, prefer planted tanks
🍽️ Feed quality food 1-2x daily, temp 72-82°F`,
        link: 'https://www.aqueon.com/articles/dwarf-gourami'
      },
      'tetra': {
        response: `🐠 TETRA FISH 💧 FRESHWATER

🔴 NEON: 1-1.5" | 10+ gal | Stunning neon blue & red
🟡 CARDINAL: 1.5-2" | 20+ gal | More colorful than neon  
🟠 RUMMY NOSE: 1.5" | 10+ gal | Red nose, great schoolers

✅ Small peaceful fish, MUST be in groups (6-10+)
✓ Excellent community fish
⚠️ Cannot be kept alone (stressed), avoid large predatory fish`,
        link: 'https://www.liveaquaria.com/article/27/'
      },
      'catfish': {
        response: `🐠 CATFISH 💧 FRESHWATER

🔵 CORYDORAS: 1-2" | 20+ gal | Bottom feeder | BEST beginner!
🟡 PLECOS: 3-24" | Varies | Algae eaters | Some HUGE!
🟠 UPSIDE-DOWN: 3" | 10+ gal | Unique behavior, nocturnal

✅ Bottom dwellers, scavengers, helpful
⚠️ Research species size! Some grow very large. Nocturnal
🍽️ Sinking pellets & algae wafers`,
        link: 'https://www.liveaquaria.com/product/category/95/'
      },
      'knifefish': {
        response: `🐠 KNIFEFISH 💧 FRESHWATER/BRACKISH

📊 TANK: 40+ gal | Size: 4-12" | Temp: 72-82°F | Lifespan: 5-10 yrs
✅ Unique flat body, nocturnal, use electricity to navigate
⚠️ Aggressive to same species, territorial, shy, stress-prone
❌ Not for small fish, need hiding spots & dim lighting
🍽️ Live/frozen worms & shrimp, sinking pellets`,
        link: 'https://www.liveaquaria.com/article/65/'
      },
      'parrotfish': {
        response: `🐠 PARROTFISH 💧 FRESHWATER

📊 TANK: 30+ gal | Size: 3-10" | Temp: 72-82°F | Lifespan: 5-15 yrs
✅ Unique beak mouth, hardy, colorful (red, blue, yellow)
⚠️ HIGHLY aggressive - CANNOT be with other fish!
🍽️ Cichlid pellets, live/frozen shrimp, vegetables`,
        link: 'https://www.liveaquaria.com/article/202/'
      },
      'bichir': {
        response: `🐠 BICHIR FISH 💧 FRESHWATER/BRACKISH

📊 TANK: 40+ gal | Size: 4-24" | Temp: 72-82°F | Lifespan: 10-15 yrs
✅ Ancient predatory eel-like fish, intelligent, interactive
⚠️ AGGRESSIVE carnivore! Will eat smaller fish, solitary
🍽️ Live/frozen fish & shrimp, high-protein sinking pellets
⚠️ Escape artists - secure your tank!`,
        link: 'https://www.liveaquaria.com/article/64/'
      },
      'water type': {
        response: `💧 AQUARIUM WATER TYPES GUIDE

🌊 FRESHWATER (Most Common - Best for Beginners!)
• pH: 6.0-7.5 | Temp: 68-82°F | Easy setup
• Fish: Tetras, Bettas, Guppies, Goldfish, Angels, Oscars
• Equipment: Standard filters, heater, thermometer
• Cost: Low-moderate | Maintenance: Easy

🌊 SALTWATER (Advanced)
• pH: 8.0-8.4 | Salinity: 1.020-1.025 | Temp: 72-78°F
• Fish: Clownfish, Surgeonfish, Pufferfish
• Equipment: Skimmer, RO filter, hydrometer, test kits
• Cost: High | Maintenance: Complex

🌊 BRACKISH (Fresh + Salt Mix)
• pH: 7.0-8.0 | Salinity: 1.005-1.018 | Temp: 72-78°F
• Fish: Mollies, Scats, Monos, Arowana, Bichir
• Cost: Moderate | Maintenance: Medium

💡 START WITH FRESHWATER - easier & cheaper!`,
        link: 'https://www.liveaquaria.com/article/117/'
      },
      'snails': {
        response: `🐌 AQUARIUM SNAILS 💧 FRESHWATER

📊 POPULAR SNAIL TYPES:

🔴 MYSTERY SNAILS
• Size: 1-2 inches | Tank: 10+ gal | Temp: 72-82°F
• Colorful (gold, blue, black, white), algae eaters
• Live 2-3 years, can climb out (lid needed!)

🟡 NERITE SNAILS
• Size: 1 inch | Tank: 5+ gal | Temp: 72-82°F
• Best algae eaters, don't reproduce in FW
• Hardy & long-lived (3-5 years)

🟠 RAMSHORN SNAILS
• Size: 0.5-1 inch | Tank: 5+ gal | Temp: 72-82°F
• Fast breeders (can overpopulate!)
• Various colors, good algae eaters

✅ CHARACTERISTICS:
• Peaceful, helpful scavengers
• Eat algae, leftover food, dead plants
• Need calcium for shells (crushed cuttlebone)
• Can escape - keep tank covered!

⚠️ IMPORTANT:
• Some fish eat snails (loaches, pufferfish)
• Ramshorn snails breed quickly
• Need sinking pellets & vegetables
• Temp & water quality matter!`,
        link: 'https://www.aquariumcoop.com/blogs/aquarium/aquarium-snails'
      },
      'analytics': {
        response: `📊 AQUARIUMS ANALYTICS & MONITORING

🔍 WHAT IS ANALYTICS?
Analytics tracks your aquarium's water quality over time. Monitor sensor data trends to catch problems early!

📈 KEY METRICS TO TRACK:

🌡️ TEMPERATURE
• Ideal: 72-78°F for freshwater
• Trends: Should be stable (±2°F)
• Why track: Fish stress in extreme temps
• Action: If rising/falling = check heater/cooler

📊 pH LEVEL
• Ideal FW: 6.5-7.5 | Ideal SW: 8.0-8.4
• Trends: Gradual decline is normal (needs buffer)
• Why track: Sudden drops = ammonia spike
• Action: Water change if pH < 6.0 or > 8.0

☠️ AMMONIA (NH3)
• Ideal: 0 ppm (toxic at any level!)
• Trends: Should stay at zero after cycling
• Why track: Rising ammonia = cycle crash
• Action: 25-50% water change immediately!

💀 NITRITE (NO2-)
• Ideal: 0 ppm (highly toxic!)
• Trends: Should stay at zero after cycling
• Why track: Indicates cycle problem
• Action: Large water change + reduce feeding

🌱 NITRATE (NO3-)
• Ideal: < 20 ppm | Acceptable: < 40 ppm
• Trends: Slowly rises over weeks
• Why track: Accumulates from fish waste
• Action: Water changes when > 40 ppm

💧 TDS (Total Dissolved Solids)
• Freshwater: 50-300 ppm (varies by region)
• Saltwater: 30,000-40,000 ppm
• Trends: Should be stable
• Why track: Indicates mineral buildup
• Action: Water change if TDS climbs too high

🌫️ TURBIDITY (Water Clarity)
• Ideal: 0-5 NTU (clear water)
• Trends: Should be stable (not cloudy)
• Why track: Cloudiness = bacterial bloom
• Action: 25% water change + reduce feeding

📅 TIME RANGES:

⏰ DAILY VIEW
• See last 7 days of data
• Good for: Spotting sudden changes
• Watch for: Spikes = problems!
• Best for: Daily monitoring

📆 WEEKLY VIEW  
• See last 4 weeks of data
• Good for: Spotting trends & patterns
• Watch for: Gradual increases
• Best for: Long-term stability

🗓️ MONTHLY VIEW
• See last 6 months of data
• Good for: Overall aquarium health
• Watch for: Seasonal patterns
• Best for: Planning maintenance

🎯 HOW TO USE ANALYTICS:

1️⃣ CHECK DAILY - Quick health check
2️⃣ COMPARE TRENDS - Is ammonia rising?
3️⃣ ACT EARLY - Fix problems before fish die
4️⃣ LOG CHANGES - Note water changes, feeding adjustments
5️⃣ PREVENT CRISIS - Data saves your fish!

⚠️ RED FLAGS IN ANALYTICS:

🔴 Ammonia/Nitrite > 0 = Water change NOW!
🟠 pH dropping fast = Cycle crashing
🟡 Temp swings > 5°F = Heater problem?
🟤 TDS climbing fast = Overstocking/overfeeding
⚪ Turbidity increasing = Bacterial bloom

✅ HEALTHY SIGNS:

✓ All parameters stable day-to-day
✓ Ammonia & Nitrite always zero
✓ Nitrate slowly increasing (normal!)
✓ pH stable (slight drop OK after months)
✓ Temperature consistent
✓ Clear water (turbidity low)

💡 PRO TIPS:

• Test water 2-3x per week initially
• Keep a log to track changes
• Screenshot analytics weekly
• Share trends with your vet if fish sick
• Better data = Better decisions!`,
        link: 'https://www.aqueon.com/articles/aquarium-water-quality'
      }
    };

    const messageLower = message.toLowerCase().trim();
    
    // Check for keyword matches
    let response = null;
    let link = null;

    // First pass: exact keyword matching
    for (const [keyword, data] of Object.entries(knowledgeBase)) {
      if (messageLower.includes(keyword)) {
        response = data.response;
        link = data.link;
        break;
      }
    }

    // Second pass: if no match, detect if user is asking about a fish type
    if (!response) {
      const fishKeywords = ['fish', 'care', 'type', 'species', 'aquarium'];
      const isFishQuestion = fishKeywords.some(kw => messageLower.includes(kw));
      
      // Extract potential fish name from message
      const words = messageLower.split(/\s+/);
      const customFishType = words[0]; // Get the first word as potential fish name
      
      if (isFishQuestion && customFishType && customFishType.length > 2) {
        // User is asking about a custom/unknown fish type
        response = `🐠 CUSTOM FISH TYPE: ${customFishType.toUpperCase()}

I don't have specific info on this fish yet, but here's general guidance:

✅ FIRST STEPS:
• Research online: LiveAquaria.com, FishLore.com
• Check: Water type (freshwater/brackish/saltwater)
• Tank size, temperature, pH requirements
• Compatibility with other fish
• Dietary needs & feeding schedule

💡 COMMON QUESTIONS:
• Is it freshwater, brackish, or saltwater?
• How big will it get? (affects tank size!)
• Is it aggressive or peaceful?
• Can it live with other fish?
• What temperature does it prefer?
• What does it eat?

📝 TIP: Use species-specific care guides before adding to tank!`;
        link = 'https://www.liveaquaria.com/find/freshwater';
      }
    }

    // If still no match, provide general greeting
    if (!response) {
      response = `🐠 Hi! I'm Aquassistance, your aquarium care expert!

I can help you with:
**TANK BASICS:** Setting up • Do's & Don'ts • Maintenance
**WATER:** Water Quality • Algae Control • Water Types
**PROBLEMS:** Common problems • Fish Feeding
**FISH TYPES:** Beginner fish • Bettas • Goldfish • Tropical • Tilapia
• Angelfish • Discus • Cichlids • Oscar • Gourami • Tetra
• Arowana • Flowerhorn • Knifefish • Parrotfish • Bichir • Catfish • Snails
**ADVANCED:** Fish Compatibility • Shrimp care

Ask me anything! 🐟`;
    }

    // Cache the response
    const cacheKey = normalizeQuestion(message);
    if (chatbotCache.size >= CACHE_MAX_SIZE) {
      const firstKey = chatbotCache.keys().next().value;
      chatbotCache.delete(firstKey);
    }
    chatbotCache.set(cacheKey, {
      response: response,
      timestamp: Date.now()
    });

    res.json({
      ok: true,
      message: response,
      response: response,
      link: link
    });
  } catch (error) {
    console.error('Chatbot API Error:', error);
    res.status(500).json({
      ok: false,
      message: 'Error processing your message. Please try again.'
    });
  }
});

// fallback to index.html for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const server = app.listen(port, '0.0.0.0', () => {
  console.log(`Server running on http://localhost:${port}`);
  console.log(`AquaBot chatbot is ready with aquarium knowledge base`);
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
