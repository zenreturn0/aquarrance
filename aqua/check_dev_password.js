const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'aquarrance_db'
  });
  
  const [admins] = await conn.execute('SELECT admin_id, username, email, password FROM admins WHERE username = ?', ['Dev']);
  console.log('Dev admin record:');
  admins.forEach(a => {
    console.log(`  Admin ID: ${a.admin_id}`);
    console.log(`  Username: ${a.username}`);
    console.log(`  Email: ${a.email}`);
    console.log(`  Password: "${a.password}"`);
  });
  
  conn.end();
})().catch(e => console.error('Error:', e.message));
