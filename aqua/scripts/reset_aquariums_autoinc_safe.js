// Safe ID-sequence reset for the `aquariums` table (Postgres).
// Usage: node scripts/reset_aquariums_autoinc_safe.js
// In Postgres, SERIAL columns are backed by a sequence. To "reset auto-increment
// to 1" we restart that sequence with ALTER SEQUENCE ... RESTART WITH 1.
// The script checks COUNT(*) before doing anything destructive. It does NOT
// truncate or delete data.

const { pool: conn } = require('../db');
const readline = require('readline');

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => rl.question(question, ans => { rl.close(); resolve(ans); }));
}

async function main() {
  if (!conn) { console.error('Set DATABASE_URL to run this script'); process.exit(1); }

  try {
    const [rows] = await conn.query('SELECT COUNT(*) AS cnt, COALESCE(MAX(aquarium_id), 0) AS maxid FROM aquariums');
    const cnt = Number(rows[0].cnt);
    const maxid = Number(rows[0].maxid);

    console.log(`Table 'aquariums' rows: ${cnt}, max aquarium_id: ${maxid}`);

    if (cnt > 0) {
      console.log('\nAborting: table is not empty. Resetting the ID sequence is only safe when the table is empty.');
      console.log('If you really want to force-reset, take a backup and use TRUNCATE ... RESTART IDENTITY instead.');
      process.exit(0);
    }

    const ans = await ask('\nTable is empty. Do you want to restart the aquarium_id sequence at 1 now? (yes/no) ');
    if (!/^(y|yes)$/i.test(ans)) {
      console.log('Cancelled by user. No changes made.');
      process.exit(0);
    }

    const [seqRow] = await conn.query(`SELECT pg_get_serial_sequence('aquariums', 'aquarium_id') AS seqname`);
    const seqname = seqRow[0] && seqRow[0].seqname;
    if (!seqname) {
      console.error('No sequence is attached to aquariums.aquarium_id. Aborting.');
      process.exit(2);
    }

    console.log(`Restarting sequence ${seqname} at 1...`);
    // ALTER SEQUENCE doesn't accept parameters; the seqname is qualified and safe (system-derived).
    await conn.query(`ALTER SEQUENCE ${seqname} RESTART WITH 1`);
    console.log('Sequence successfully restarted at 1.');

    const testAns = await ask('\nWould you like to insert a small test row ("Test Aquarium") to verify id=1? (yes/no) ');
    if (/^(y|yes)$/i.test(testAns)) {
      const [res] = await conn.query("INSERT INTO aquariums (name, is_active) VALUES (?, TRUE)", ['Test Aquarium']);
      console.log('Inserted test row with aquarium_id =', res.insertId);
      const cleanup = await ask('Delete the test row now? (yes/no) ');
      if (/^(y|yes)$/i.test(cleanup)) {
        await conn.query('DELETE FROM aquariums WHERE aquarium_id = ?', [res.insertId]);
        // Re-restart the sequence so the next insert allocates id=1 again
        await conn.query(`ALTER SEQUENCE ${seqname} RESTART WITH 1`);
        console.log('Test row deleted and sequence restarted; next insert will allocate id=1.');
      } else {
        console.log('Left test row in place. You can delete it later if desired.');
      }
    }

    console.log('\nDone.');
  } catch (err) {
    console.error('Error:', err.message || err);
    process.exitCode = 2;
  } finally {
    await conn.end();
  }
}

if (require.main === module) main();
