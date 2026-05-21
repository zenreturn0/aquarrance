const { pool: conn } = require('./db');

(async () => {
  if (!conn) { console.error('Set DATABASE_URL to run this script'); process.exit(1); }

  console.log('\n=== ADMINS TABLE SCHEMA ===');
  const [rows] = await conn.execute(`
    SELECT column_name AS field, data_type AS type, is_nullable AS nullable
    FROM information_schema.columns
    WHERE table_name = 'admins'
    ORDER BY ordinal_position
  `);
  rows.forEach(r => console.log(`${r.field} - ${r.type}${r.nullable === 'NO' ? ' NOT NULL' : ''}`));

  console.log('\n=== ACTUAL ADMINS DATA ===');
  const [admins] = await conn.execute('SELECT admin_id, username, name, email, created_by_superadmin FROM admins');
  admins.forEach(a => console.log(`ID: ${a.admin_id}, Username: ${a.username}, Name: ${a.name}, Created by superadmin: ${a.created_by_superadmin}`));

  await conn.end();
})().catch(e => console.error('Error:', e.message));
