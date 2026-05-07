const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'aquarrance_db'
  });
  
  console.log('\n=== ALL ADMINS IN DATABASE ===');
  const [admins] = await conn.execute('SELECT admin_id, username, email, password, created_by_superadmin FROM admins');
  admins.forEach(a => {
    console.log(`ID: ${a.admin_id}, Username: ${a.username}, Email: ${a.email}, Created by: ${a.created_by_superadmin}`);
  });
  
  console.log('\n=== ADMIN ASSIGNMENTS ===');
  const [assignments] = await conn.execute(`
    SELECT aa.admin_id, a.username, aa.aquarium_id, aq.name 
    FROM admin_aquariums aa
    JOIN admins a ON aa.admin_id = a.admin_id
    JOIN aquariums aq ON aa.aquarium_id = aq.aquarium_id
  `);
  console.log('Admin to Aquarium Assignments:');
  assignments.forEach(a => {
    console.log(`  - ${a.username} (ID: ${a.admin_id}) -> ${a.name} (Aquarium ID: ${a.aquarium_id})`);
  });
  
  conn.end();
})().catch(e => console.error('Error:', e.message));
