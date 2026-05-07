const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'aquarrance_db'
  });

  console.log('\n=== SUPERADMINS ===');
  const [superadmins] = await conn.execute('SELECT superadmin_id, username, name, email FROM superadmins');
  superadmins.forEach(s => console.log(`ID: ${s.superadmin_id}, Username: ${s.username}, Name: ${s.name}`));

  console.log('\n=== AQUARIUMS ===');
  const [aquariums] = await conn.execute('SELECT aquarium_id, name, created_by_superadmin FROM aquariums WHERE is_active = 1 ORDER BY aquarium_id');
  aquariums.forEach(a => console.log(`ID: ${a.aquarium_id}, Name: ${a.name}, Owner (superadmin_id): ${a.created_by_superadmin}`));

  console.log('\n=== PROBLEM CHECK: Aquariums with NULL owner (visible to nobody!) ===');
  const [nullOwner] = await conn.execute('SELECT aquarium_id, name FROM aquariums WHERE created_by_superadmin IS NULL AND is_active = 1');
  if (nullOwner.length > 0) {
    console.log('WARNING: These aquariums have no owner!');
    nullOwner.forEach(a => console.log(`  - ID: ${a.aquarium_id}, Name: ${a.name}`));
  } else {
    console.log('GOOD: No aquariums with NULL owner');
  }

  console.log('\n=== DATA ISOLATION: WHO SEES WHAT ===');
  for (const admin of superadmins) {
    const [owned] = await conn.execute('SELECT aquarium_id, name FROM aquariums WHERE created_by_superadmin = ? AND is_active = 1', [admin.superadmin_id]);
    const names = owned.map(o => `${o.name} (ID: ${o.aquarium_id})`).join(', ');
    console.log(`${admin.username} (superadmin_id: ${admin.superadmin_id}) SHOULD SEE: ${names || 'NOTHING'}`);
  }

  conn.end();
})().catch(e => console.error('Error:', e.message));
