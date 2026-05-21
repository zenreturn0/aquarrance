const { db } = require('./db');

if (!db) { console.error('Set DATABASE_URL to run this script'); process.exit(1); }

db.connect((err) => {
  if (err) {
    console.error('Connection failed:', err.message);
    process.exit(1);
  }

  console.log('Connected to database');

  db.query('ALTER TABLE superadmins ADD COLUMN IF NOT EXISTS iot_pin VARCHAR(20)', (err) => {
    if (err) {
      console.error('Error adding iot_pin to superadmins:', err.message);
    } else {
      console.log('Added iot_pin column to superadmins table');
    }

    db.query('ALTER TABLE admins ADD COLUMN IF NOT EXISTS iot_pin VARCHAR(20)', (err) => {
      if (err) {
        console.error('Error adding iot_pin to admins:', err.message);
      } else {
        console.log('Added iot_pin column to admins table');
      }

      console.log('\nMigration complete!');
      db.end();
      process.exit(0);
    });
  });
});
