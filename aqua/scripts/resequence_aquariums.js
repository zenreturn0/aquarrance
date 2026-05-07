// Resequence aquarium IDs across the database to be 1..N in order.
// WARNING: This modifies primary keys and all referencing columns. Back up before running.
// Usage: node scripts/resequence_aquariums.js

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

  console.log(`Connecting to ${database} at ${host}:${port} as ${user}`);
  const conn = await mysql.createConnection({ host, user, password, database, port, multipleStatements: true });
  try {
    // Show current counts
    const [cntRows] = await conn.query('SELECT COUNT(*) AS cnt, COALESCE(MAX(aquarium_id),0) AS maxid FROM aquariums');
    const cnt = cntRows[0].cnt;
    const maxid = cntRows[0].maxid;
    console.log(`aquariums: rows=${cnt}, max aquarium_id=${maxid}`);

    if (cnt === 0) {
      console.log('Table is empty — running resequence will have no effect beyond resetting AUTO_INCREMENT.');
    }

    console.log('\nFinding columns named like "%aquarium_id%" in schema...');
    const [cols] = await conn.query(
      "SELECT TABLE_NAME, COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND COLUMN_NAME LIKE '%aquarium_id%';",
      [database]
    );

    if (cols.length === 0) {
      console.log('No aquarium_id-like columns found. Aborting.');
      process.exit(0);
    }

    const groups = {};
    cols.forEach(r => {
      if (!groups[r.TABLE_NAME]) groups[r.TABLE_NAME] = [];
      groups[r.TABLE_NAME].push(r.COLUMN_NAME);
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

    // Build mapping old->new
    const [rows] = await conn.query('SELECT aquarium_id FROM aquariums ORDER BY aquarium_id ASC');
    const mapping = rows.map((r, idx) => ({ old_id: r.aquarium_id, new_id: idx + 1 }));
    if (mapping.length === 0) {
      console.log('No aquariums found. Still will set AUTO_INCREMENT to 1.');
    } else {
      console.log('\nMapping preview (first 20):');
      console.log(mapping.slice(0, 20));
    }

    console.log('\nStarting transaction and applying updates...');
    await conn.beginTransaction();

    // Create temporary mapping table
    await conn.query('CREATE TEMPORARY TABLE tmp_aq_map (old_id INT PRIMARY KEY, new_id INT)');
    const insertRows = mapping.map(m => [m.old_id, m.new_id]);
    if (insertRows.length > 0) {
      await conn.query('INSERT INTO tmp_aq_map (old_id, new_id) VALUES ?',[insertRows]);
    }

    // Disable foreign key checks during updates
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');

    // Update all tables/columns
    for (const [table, columns] of Object.entries(groups)) {
      for (const col of columns) {
        console.log(`Updating ${table}.${col} ...`);
        // Update only rows where value exists in mapping
        const sql = `UPDATE \`${table}\` t JOIN tmp_aq_map m ON t.\`${col}\` = m.old_id SET t.\`${col}\` = m.new_id WHERE t.\`${col}\` IS NOT NULL`;
        await conn.query(sql);
      }
    }

    // Finally, update aquariums primary keys
    if (mapping.length > 0) {
      console.log('Updating aquariums primary keys...');
      await conn.query('UPDATE `aquariums` a JOIN tmp_aq_map m ON a.aquarium_id = m.old_id SET a.aquarium_id = m.new_id');
    }

    // Reset AUTO_INCREMENT to next value
    const nextAi = mapping.length > 0 ? (mapping.length + 1) : 1;
    await conn.query(`ALTER TABLE \`aquariums\` AUTO_INCREMENT = ${nextAi}`);

    // Re-enable foreign key checks
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');

    await conn.commit();
    console.log('\nResequence completed successfully.');
    console.log(`New rows: ${mapping.length}, next AUTO_INCREMENT = ${nextAi}`);

  } catch (err) {
    console.error('Error during resequence:', err);
    try { await conn.rollback(); } catch (e) {}
  } finally {
    if (conn) await conn.end();
  }
}

if (require.main === module) main();
