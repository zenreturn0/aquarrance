const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'aquarrance_db'
  });

  console.log('\n=== ALICE AQUARIUMS ===');
  const [aliceAquariums] = await conn.execute('SELECT aquarium_id, name FROM aquariums WHERE created_by_superadmin = 1');
  aliceAquariums.forEach(a => console.log(`  Aquarium ID: ${a.aquarium_id}, Name: ${a.name}`));
  
  if (aliceAquariums.length > 0) {
    console.log('\n=== ASSIGNING FIRST AQUARIUM TO DEV ===');
    const firstAquariumId = aliceAquariums[0].aquarium_id;
    
    // Check if dev is already assigned
    const [existing] = await conn.execute('SELECT * FROM admin_aquariums WHERE admin_id = 2 AND aquarium_id = ?', [firstAquariumId]);
    
    if (existing.length === 0) {
      // Alice (superadmin_id=1) assigns aquarium to Dev (admin_id=2)
      const [result] = await conn.execute(
        'INSERT INTO admin_aquariums (admin_id, aquarium_id, assigned_by, assigned_at) VALUES (?, ?, ?, NOW())',
        [2, firstAquariumId, 1]
      );
      console.log(`✓ Dev (admin_id: 2) assigned to aquarium ID ${firstAquariumId}`);
    } else {
      console.log('Dev is already assigned to this aquarium');
    }
  }
  
  // Verify assignment
  console.log('\n=== VERIFYING DEV ASSIGNMENTS ===');
  const [devAquariums] = await conn.execute(`
    SELECT a.aquarium_id, a.name 
    FROM aquariums a 
    JOIN admin_aquariums aa ON a.aquarium_id = aa.aquarium_id 
    WHERE aa.admin_id = 2
  `);
  console.log(`Dev is now assigned to ${devAquariums.length} aquariums:`);
  devAquariums.forEach(a => console.log(`  - ${a.name} (ID: ${a.aquarium_id})`));
  
  conn.end();
})().catch(e => console.error('Error:', e.message));
