const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'aquarrance_db'
  });

  console.log('\n=== ADMINS TABLE SCHEMA ===');
  const [rows] = await conn.execute('DESCRIBE admins');
  rows.forEach(r => console.log(r.Field + ' - ' + r.Type + (r.Key ? ' [' + r.Key + ']' : '')));

  console.log('\n=== ACTUAL ADMINS DATA ===');
  const [admins] = await conn.execute('SELECT admin_id, username, name, email, created_by_superadmin FROM admins');
  admins.forEach(a => console.log(`ID: ${a.admin_id}, Username: ${a.username}, Name: ${a.name}, Created by superadmin: ${a.created_by_superadmin}`));

  conn.end();
})().catch(e => console.error('Error:', e.message));
