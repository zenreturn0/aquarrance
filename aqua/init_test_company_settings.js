const mysql = require('mysql2/promise');

async function initCompanySettings() {
  try {
    const conn = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'aquarrance_db'
    });

    // Check current company settings for alice (superadmin ID 1)
    console.log('Checking current company settings for alice (ID: 1)...');
    const [rows] = await conn.execute(
      'SELECT * FROM company_settings WHERE superadmin_id = ?',
      [1]
    );

    if (rows.length > 0) {
      console.log('✓ Found existing settings:', rows[0]);
    } else {
      console.log('✗ No settings found, creating default...');
      // Insert default company settings for alice
      await conn.execute(
        'INSERT INTO company_settings (superadmin_id, company_name, company_logo) VALUES (?, ?, ?)',
        [1, 'Aquarrance', null]
      );
      console.log('✓ Created default company settings');
    }

    // Update company name to test value
    const testName = `TestCorp-${Date.now()}`;
    await conn.execute(
      'UPDATE company_settings SET company_name = ? WHERE superadmin_id = ?',
      [testName, 1]
    );
    console.log(`✓ Updated company name to: "${testName}"`);

    await conn.end();
  } catch (err) {
    console.error('Error:', err.message);
  }
}

initCompanySettings();
