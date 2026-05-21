const { pool: c } = require('../db');

async function main() {
  if (!c) { console.error('Set DATABASE_URL to run this script'); process.exit(1); }

  // Postgres equivalent of SHOW CREATE TABLE: list columns + constraints
  console.log('=== aquariums columns ===');
  const [aq] = await c.query(`
    SELECT column_name, data_type, is_nullable, column_default
    FROM information_schema.columns
    WHERE table_name = 'aquariums'
    ORDER BY ordinal_position
  `);
  console.log(aq);

  console.log('\n=== sensor_readings columns ===');
  const [sr] = await c.query(`
    SELECT column_name, data_type, is_nullable, column_default
    FROM information_schema.columns
    WHERE table_name = 'sensor_readings'
    ORDER BY ordinal_position
  `);
  console.log(sr);

  const [rows] = await c.query(
    'SELECT aquarium_id, name, is_active FROM aquariums ORDER BY aquarium_id LIMIT 10'
  );
  console.log('\nrows:', rows);

  // Postgres uses sequences for AUTO_INCREMENT. Inspect via pg_get_serial_sequence + last_value.
  const [seqRow] = await c.query(`SELECT pg_get_serial_sequence('aquariums', 'aquarium_id') AS seqname`);
  const seqname = seqRow[0] && seqRow[0].seqname;
  if (seqname) {
    const [seqInfo] = await c.query(`SELECT last_value, is_called FROM ${seqname}`);
    const lv = seqInfo[0];
    const next = lv.is_called ? Number(lv.last_value) + 1 : Number(lv.last_value);
    console.log(`AUTO_INCREMENT (next value of ${seqname}):`, next);
  } else {
    console.log('No sequence attached to aquariums.aquarium_id');
  }

  await c.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
