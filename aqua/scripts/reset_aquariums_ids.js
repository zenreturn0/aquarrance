// WARNING: This is destructive. It resets aquarium_id numbering by clearing
// aquariums and any existing tables that reference it.
//
// Postgres equivalent of MySQL TRUNCATE + AUTO_INCREMENT reset:
//   TRUNCATE TABLE x, y, z RESTART IDENTITY CASCADE
// CASCADE handles FK dependencies; RESTART IDENTITY resets the SERIAL sequences.

const { pool: c } = require('../db');

async function main() {
  if (!c) { console.error('Set DATABASE_URL to run this script'); process.exit(1); }

  const tablesToClear = [
    'sensor_readings',
    'admin_aquariums',
    'admin_tasks',
    'admin_reports',
    'archived_aquariums',
    'aquariums',
  ];

  const [existingRows] = await c.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'"
  );
  const existing = new Set(existingRows.map((r) => r.table_name));

  const present = tablesToClear.filter((t) => existing.has(t));
  if (present.length === 0) {
    console.log('No matching tables found; nothing to truncate.');
    await c.end();
    return;
  }

  const list = present.map((t) => `"${t}"`).join(', ');
  await c.query(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
  await c.query(
    "INSERT INTO aquariums (name, is_active) VALUES ('Aquarium 1', TRUE), ('Aquarium 2', TRUE), ('Aquarium 3', TRUE)"
  );
  console.log('Reset complete: aquariums now start at aquarium_id=1 and 3 sample aquariums were created.');
  await c.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
