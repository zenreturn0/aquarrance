const { db } = require('./db');

if (!db) {
  console.error('Set DATABASE_URL to run this script');
  process.exit(1);
}

db.connect((err) => {
  if (err) {
    console.error('Connection failed:', err.message);
    process.exit(1);
  }

  console.log('Checking superadmins...\n');

  db.query('SELECT superadmin_id, username, name, email FROM superadmins', (err, results) => {
    if (err) {
      console.error('Error:', err.message);
      db.end();
      process.exit(1);
    }

    if (results.length === 0) {
      console.log('No superadmins found in database!');
    } else {
      console.log('Superadmins in database:');
      console.table(results);
    }

    db.end();
    process.exit(0);
  });
});
