const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function main() {
  const sqlPath = path.join(__dirname, '..', 'fix_aquarium_id_and_names.sql');
  let sql = fs.readFileSync(sqlPath, 'utf8');
  sql = sql
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
    .replace(/USE\s+aquarrance_db\s*;/gi, '')
    .trim();

  const statements = sql
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);

  const c = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'aquarrance_db',
  });

  for (const stmt of statements) {
    try {
      await c.query(stmt + ';');
    } catch (e) {
      if (e.code === 'ER_NO_SUCH_TABLE') {
        console.log('Skip (table missing):', stmt.slice(0, 60) + '...');
      } else {
        throw e;
      }
    }
  }
  console.log('fix_aquarium_id_and_names.sql ran successfully.');
  await c.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
