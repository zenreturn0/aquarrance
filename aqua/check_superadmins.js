const { pool: conn } = require('./db');

(async () => {
  if (!conn) { console.error('Set DATABASE_URL to run this script'); process.exit(1); }

  console.log('\n=== ALL SUPERADMINS ===');
  const [superadmins] = await conn.execute('SELECT superadmin_id, username, email, password FROM superadmins');
  superadmins.forEach(s => {
    console.log(`ID: ${s.superadmin_id}, Username: ${s.username}, Email: ${s.email}, Password: "${s.password}"`);
  });

  await conn.end();
})().catch(e => console.error('Error:', e.message));
