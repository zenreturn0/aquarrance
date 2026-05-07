const mysql = require('mysql2/promise');

async function initTable() {
  try {
    const pool = await mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'aquarrance_db',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelayMs: 0
    });

    const conn = await pool.getConnection();
    
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS company_settings (
        setting_id INT PRIMARY KEY AUTO_INCREMENT,
        superadmin_id INT NOT NULL UNIQUE,
        company_name VARCHAR(255),
        company_logo VARCHAR(500),
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (superadmin_id) REFERENCES superadmins(superadmin_id) ON DELETE CASCADE
      )
    `;

    await conn.execute(createTableSQL);
    console.log('✓ company_settings table created successfully');
    
    conn.release();
    await pool.end();
  } catch (err) {
    console.error('Error creating table:', err.message);
    process.exit(1);
  }
}

initTable();
