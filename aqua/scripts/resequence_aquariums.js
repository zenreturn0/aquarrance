// Resequence aquarium IDs across the database to be 1..N in order.
// WARNING: This modifies primary keys and all referencing columns. Back up before running.
// Usage: node scripts/resequence_aquariums.js
//
// POSTGRES NOTE: This relies on `SET session_replication_role = replica` to skip
// FK enforcement during the renumbering. That GUC normally requires superuser
// privileges; on managed Postgres (Render, Neon, Aiven, etc.) the database
// owner role typically does NOT have superuser. If you hit a permission error
// here, the safer alternative is: dump → restore with new IDs, or drop and
// recreate the FK constraints around the resequence.

const { pool: conn } = require('../db');
const readline = require('readline');

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => rl.question(question, ans => { rl.close(); resolve(ans); }));
}

async function main() {
  if (!conn) { console.error('Set DATABASE_URL to run this script'); process.exit(1); }

  let txConn = null;
  try {
    const [cntRows] = await conn.query('SELECT COUNT(*) AS cnt, COALESCE(MAX(aquarium_id),0) AS maxid FROM aquariums');
    const cnt = Number(cntRows[0].cnt);
    const maxid = Number(cntRows[0].maxid);
    console.log(`aquariums: rows=${cnt}, max aquarium_id=${maxid}`);

    if (cnt === 0) {
      console.log('Table is empty — running resequence will have no effect beyond resetting the sequence.');
    }

    console.log('\nFinding columns named like "%aquarium_id%" in schema...');
    const [cols] = await conn.query(
      "SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public' AND column_name LIKE '%aquarium_id%'"
    );

    if (cols.length === 0) {
      console.log('No aquarium_id-like columns found. Aborting.');
      process.exit(0);
    }

    const groups = {};
    cols.forEach(r => {
      if (!groups[r.table_name]) groups[r.table_name] = [];
      groups[r.table_name].push(r.column_name);
    });

    console.log('\nTables and columns to update:');
    Object.keys(groups).forEach(t => console.log(` - ${t}: ${groups[t].join(', ')}`));

    const proceed = await ask('\nThis will renumber aquarium_id values across all these tables. Have you backed up the database? (yes/no) ');
    if (!/^(y|yes)$/i.test(proceed)) {
      console.log('Please back up your database and re-run when ready. Aborting.');
      process.exit(0);
    }

    const confirm = await ask('Type RESEQUENCE to confirm you want to continue: ');
    if (confirm !== 'RESEQUENCE') {
      console.log('Confirmation mismatch. Aborting.');
      process.exit(0);
    }

    const [rows] = await conn.query('SELECT aquarium_id FROM aquariums ORDER BY aquarium_id ASC');
    const mapping = rows.map((r, idx) => ({ old_id: Number(r.aquarium_id), new_id: idx + 1 }));

    if (mapping.length > 0) {
      console.log('\nMapping preview (first 20):');
      console.log(mapping.slice(0, 20));
    }

    console.log('\nStarting transaction and applying updates...');
    txConn = await conn.getConnection();
    await txConn.beginTransaction();

    // Bypass FK enforcement during renumbering (needs superuser on managed PG).
    await txConn.query("SET session_replication_role = 'replica'");

    // Stage the mapping in a TEMP table for set-based updates.
    await txConn.query('CREATE TEMP TABLE tmp_aq_map (old_id INT PRIMARY KEY, new_id INT) ON COMMIT DROP');
    for (const m of mapping) {
      await txConn.query('INSERT INTO tmp_aq_map (old_id, new_id) VALUES (?, ?)', [m.old_id, m.new_id]);
    }

    // Update FK columns in dependent tables first, then the aquariums PK itself.
    const aquariumsLast = Object.entries(groups).sort(([a], [b]) => (a === 'aquariums') - (b === 'aquariums'));
    for (const [table, columns] of aquariumsLast) {
      for (const col of columns) {
        console.log(`Updating ${table}.${col} ...`);
        // Postgres JOIN-UPDATE: UPDATE x SET col = m.new_id FROM tmp_aq_map m WHERE x.col = m.old_id
        const sql = `UPDATE "${table}" AS t SET "${col}" = m.new_id FROM tmp_aq_map m WHERE t."${col}" = m.old_id`;
        await txConn.query(sql);
      }
    }

    // Restart the SERIAL sequence so the next insert gets N+1.
    const nextSeqVal = mapping.length > 0 ? (mapping.length + 1) : 1;
    const [seqRow] = await txConn.query(`SELECT pg_get_serial_sequence('aquariums', 'aquarium_id') AS seqname`);
    const seqname = seqRow[0] && seqRow[0].seqname;
    if (seqname) {
      await txConn.query(`ALTER SEQUENCE ${seqname} RESTART WITH ${nextSeqVal}`);
    }

    await txConn.query("SET session_replication_role = 'origin'");
    await txConn.commit();
    console.log('\nResequence completed successfully.');
    console.log(`New rows: ${mapping.length}, next aquarium_id = ${nextSeqVal}`);
  } catch (err) {
    console.error('Error during resequence:', err && err.message || err);
    if (txConn) { try { await txConn.rollback(); } catch (_) {} }
  } finally {
    if (txConn) txConn.release();
    if (conn) await conn.end();
  }
}

if (require.main === module) main();
