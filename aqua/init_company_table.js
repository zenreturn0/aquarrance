const { pool } = require('./db');

async function initTable() {
  try {
    if (!pool) { console.error('Set DATABASE_URL to run this script'); process.exit(1); }

    const conn = await pool.getConnection();

    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS company_settings (
        setting_id     SERIAL PRIMARY KEY,
        superadmin_id  INT NOT NULL UNIQUE REFERENCES superadmins(superadmin_id) ON DELETE CASCADE,
        company_name   VARCHAR(255),
        company_logo   VARCHAR(500),
        updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    await conn.execute(createTableSQL);
    console.log('company_settings table created successfully');

    conn.release();
    await pool.end();
  } catch (err) {
    console.error('Error creating table:', err.message);
    process.exit(1);
  }
}

initTable();
