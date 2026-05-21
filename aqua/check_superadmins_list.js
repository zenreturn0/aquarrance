const { pool: connection } = require('./db');

(async () => {
  try {
    if (!connection) { console.error('Set DATABASE_URL to run this script'); process.exit(1); }

    const [rows] = await connection.execute('SELECT superadmin_id, email, name FROM superadmins ORDER BY superadmin_id');
    console.log('Superadmins in database:');
    console.log('========================');
    rows.forEach(row => {
      console.log(`ID: ${row.superadmin_id}, Name: ${row.name}, Email: ${row.email}`);
    });

    if (rows.length === 0) {
      console.log('No superadmins found!');
    }

    await connection.end();
  } catch (e) {
    console.error('Error:', e.message);
  }
})();
