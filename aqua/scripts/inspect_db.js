const mysql = require('mysql2/promise');

async function main() {
  const c = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'aquarrance_db'
  });

  const [a] = await c.query('SHOW CREATE TABLE aquariums');
  console.log(a[0]['Create Table']);

  const [s] = await c.query('SHOW CREATE TABLE sensor_readings');
  console.log('\n---\n' + s[0]['Create Table']);

  const [rows] = await c.query(
    'SELECT aquarium_id, name, is_active FROM aquariums ORDER BY aquarium_id LIMIT 10'
  );
  console.log('\nrows:', rows);

  const [ai] = await c.query(
    "SELECT AUTO_INCREMENT FROM information_schema.TABLES WHERE TABLE_SCHEMA='aquarrance_db' AND TABLE_NAME='aquariums'"
  );
  console.log('AUTO_INCREMENT:', ai[0] && ai[0].AUTO_INCREMENT);

  await c.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});


