const { pool: conn } = require("./db");

(async () => {
  if (!conn) { console.error("Set DATABASE_URL to run this script"); process.exit(1); }

  const [admins] = await conn.execute('SELECT admin_id, username, email, password FROM admins WHERE username = ?', ['Dev']);
  console.log('Dev admin record:');
  admins.forEach(a => {
    console.log(`  Admin ID: ${a.admin_id}`);
    console.log(`  Username: ${a.username}`);
    console.log(`  Email: ${a.email}`);
    console.log(`  Password: "${a.password}"`);
  });
  
  await conn.end()();
})().catch(e => console.error('Error:', e.message));
