(async () => {
  const baseUrl = 'http://localhost:3001';
  
  console.log('=== CHECKING WHAT BOB SEES ===\n');
  
  const archRes = await fetch(baseUrl + '/api/aquariums/archived?userId=3&userRole=superadmin');
  const archData = await archRes.json();
  
  console.log('Bob (user=3) archived aquariums:', archData.aquariums?.length || 0);
  if (archData.aquariums && archData.aquariums.length > 0) {
    archData.aquariums.forEach(a => {
      console.log('  Archive ID', a.archive_id, ':', a.name, '| Owner:', a.created_by_superadmin);
    });
  }
  
  console.log('\n=== CHECKING DATABASE ===\n');
  
  // Also check what's actually in the database
  const mysql = require('mysql2/promise');
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'aquarrance_db'
  });
  
  const [allArchived] = await conn.execute('SELECT archive_id, name, created_by_superadmin FROM archived_aquariums WHERE created_by_superadmin = 3');
  console.log('Bob archives in database:', allArchived.length);
  allArchived.forEach(a => console.log('  ' + a.name + ' (owner:' + a.created_by_superadmin + ')'));
  
  await conn.end();
})().catch(e => console.error('Error:', e.message));
