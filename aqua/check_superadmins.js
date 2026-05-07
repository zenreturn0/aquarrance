const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'aquarrance_db'
  });
  
  console.log('\n=== ALL SUPERADMINS ===');
  const [superadmins] = await conn.execute('SELECT superadmin_id, username, email, password FROM superadmins');
  superadmins.forEach(s => {
    console.log(`ID: ${s.superadmin_id}, Username: ${s.username}, Email: ${s.email}, Password: "${s.password}"`);
  });
  
  conn.end();
})().catch(e => console.error('Error:', e.message));
