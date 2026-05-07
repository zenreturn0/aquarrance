const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'aquarrance_db'
  });

  console.log('\n=== LOOKING FOR DEV USER ===');
  const [superadmins] = await conn.execute('SELECT * FROM superadmins WHERE username LIKE ?', ['%dev%']);
  if (superadmins.length > 0) {
    console.log('Dev as superadmin:');
    superadmins.forEach(s => console.log(`  ID: ${s.superadmin_id}, Name: ${s.name}, Username: ${s.username}`));
  }
  
  const [admins] = await conn.execute('SELECT admin_id, username, name, email, created_by_superadmin FROM admins WHERE username LIKE ?', ['%dev%']);
  if (admins.length > 0) {
    console.log('Dev as admin:');
    admins.forEach(a => console.log(`  ID: ${a.admin_id}, Name: ${a.name}, Username: ${a.username}, Created by superadmin: ${a.created_by_superadmin}`));
  }
  
  console.log('\n=== CHECKING ADMIN_AQUARIUMS FOR DEV ===');
  if (admins.length > 0) {
    const devId = admins[0].admin_id;
    const [aquariums] = await conn.execute('SELECT aquarium_id FROM admin_aquariums WHERE admin_id = ?', [devId]);
    console.log(`Dev (admin_id: ${devId}) is assigned to ${aquariums.length} aquariums`);
    aquariums.forEach(a => console.log(`  - Aquarium ID: ${a.aquarium_id}`));
  }
  
  console.log('\n=== ALL ADMINS IN SYSTEM ===');
  const [allAdmins] = await conn.execute('SELECT admin_id, username, created_by_superadmin FROM admins');
  allAdmins.forEach(a => console.log(`  Admin ID: ${a.admin_id}, Username: ${a.username}, Created by: ${a.created_by_superadmin}`));

  conn.end();
})().catch(e => console.error('Error:', e.message));
