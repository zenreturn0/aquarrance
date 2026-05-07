// Safe AUTO_INCREMENT reset for `aquariums` table.
// Usage: node scripts/reset_aquariums_autoinc_safe.js
// The script checks COUNT(*) and MAX(aquarium_id). If count === 0 it will ALTER TABLE AUTO_INCREMENT = 1.
// It does NOT truncate or delete data. It prompts before making changes.

const mysql = require('mysql2/promise');
const readline = require('readline');

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => rl.question(question, ans => { rl.close(); resolve(ans); }));
}

async function main() {
  const host = process.env.DB_HOST || 'localhost';
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASS || '';
  const database = process.env.DB_NAME || 'aquarrance_db';
  const port = process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306;

  console.log(`Connecting to database ${database} at ${host}:${port} as ${user}`);

  const conn = await mysql.createConnection({ host, user, password, database, port });
  try {
    const [rows] = await conn.query('SELECT COUNT(*) AS cnt, COALESCE(MAX(aquarium_id), 0) AS maxid FROM aquariums');
    const cnt = rows[0].cnt;
    const maxid = rows[0].maxid;

    console.log(`Table 'aquariums' rows: ${cnt}, max aquarium_id: ${maxid}`);

    if (cnt > 0) {
      console.log('\nAborting: table is not empty. Resetting AUTO_INCREMENT is only safe when the table is empty.');
      console.log('If you really want to force-reset, do a backup and use TRUNCATE or the destructive reset script.');
      process.exit(0);
    }

    const ans = await ask('\nTable is empty. Do you want to set AUTO_INCREMENT = 1 now? (yes/no) ');
    if (!/^(y|yes)$/i.test(ans)) {
      console.log('Cancelled by user. No changes made.');
      process.exit(0);
    }

    console.log('Setting AUTO_INCREMENT = 1...');
    await conn.query('ALTER TABLE `aquariums` AUTO_INCREMENT = 1');
    console.log('AUTO_INCREMENT successfully set to 1.');

    const testAns = await ask('\nWould you like to insert a small test row ("Test Aquarium") to verify id=1? (yes/no) ');
    if (/^(y|yes)$/i.test(testAns)) {
      const [res] = await conn.query("INSERT INTO aquariums (name, is_active) VALUES (?, TRUE)", ['Test Aquarium']);
      console.log('Inserted test row with aquarium_id =', res.insertId);
      const cleanup = await ask('Delete the test row now? (yes/no) ');
      if (/^(y|yes)$/i.test(cleanup)) {
        await conn.query('DELETE FROM aquariums WHERE aquarium_id = ?', [res.insertId]);
        console.log('Test row deleted. Table remains empty; AUTO_INCREMENT will next allocate id=1.');
      } else {
        console.log('Left test row in place. You can delete it later if desired.');
      }
    }

    console.log('\nDone.');
  } catch (err) {
    console.error('Error:', err.message || err);
    process.exitCode = 2;
  } finally {
    if (conn) await conn.end();
  }
}

if (require.main === module) main();
