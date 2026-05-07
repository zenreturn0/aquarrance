const mysql = require('mysql2');

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'aquarrance_db'
});

db.connect((err) => {
  if (err) {
    console.error('❌ Connection failed:', err.message);
    process.exit(1);
  }
  
  console.log('✅ Connected to database');
  
  // Add iot_pin to superadmins
  db.query('ALTER TABLE superadmins ADD COLUMN IF NOT EXISTS iot_pin VARCHAR(20)', (err) => {
    if (err) {
      console.error('❌ Error adding iot_pin to superadmins:', err.message);
    } else {
      console.log('✅ Added iot_pin column to superadmins table');
    }
    
    // Add iot_pin to admins
    db.query('ALTER TABLE admins ADD COLUMN IF NOT EXISTS iot_pin VARCHAR(20)', (err) => {
      if (err) {
        console.error('❌ Error adding iot_pin to admins:', err.message);
      } else {
        console.log('✅ Added iot_pin column to admins table');
      }
      
      console.log('\n✅ Migration complete!');
      db.end();
      process.exit(0);
    });
  });
});
