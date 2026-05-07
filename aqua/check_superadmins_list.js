const mysql = require('mysql2/promise');

(async () => {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'aquarrance_db'
    });
    
    const [rows] = await connection.execute('SELECT superadmin_id, email, name FROM superadmins ORDER BY superadmin_id');
    console.log('Superadmins in database:');
    console.log('========================');
    rows.forEach(row => {
      console.log(`ID: ${row.superadmin_id}, Name: ${row.name}, Email: ${row.email}`);
    });
    
    if (rows.length === 0) {
      console.log('No superadmins found!');
    }
    
    connection.end();
  } catch (e) {
    console.error('Error:', e.message);
  }
})();
