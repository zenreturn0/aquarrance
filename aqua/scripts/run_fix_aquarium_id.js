const { pool: c } = require('../db');
const fs = require('fs');
const path = require('path');

async function main() {
  if (!c) { console.error('Set DATABASE_URL to run this script'); process.exit(1); }

  const sqlPath = path.join(__dirname, '..', 'fix_aquarium_id_and_names.sql');
  let sql = fs.readFileSync(sqlPath, 'utf8');
  sql = sql
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
    // USE <db> is MySQL-specific; Postgres uses \c or the connection-level db.
    .replace(/USE\s+\w+\s*;/gi, '')
    .trim();

  const statements = sql
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const stmt of statements) {
    try {
      await c.query(stmt + ';');
    } catch (e) {
      // Postgres equivalent of ER_NO_SUCH_TABLE is "42P01" (undefined_table).
      if (e && e.code === '42P01') {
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
