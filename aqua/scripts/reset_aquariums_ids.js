const mysql = require('mysql2/promise');

async function main() {
  const c = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'aquarrance_db',
    multipleStatements: true
  });

  // WARNING: This is destructive. It resets aquarium_id numbering by clearing
  // aquariums and any existing tables that reference it.
  const tablesToClear = [
    'sensor_readings',
    'admin_aquariums',
    'admin_tasks',
    'admin_reports',
    'archived_aquariums'
  ];

  const [existingRows] = await c.query(
    "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA='aquarrance_db'"
  );
  const existing = new Set(existingRows.map((r) => r.TABLE_NAME));

  const statements = [];
  statements.push('SET FOREIGN_KEY_CHECKS = 0');

  for (const t of tablesToClear) {
    if (existing.has(t)) statements.push(`TRUNCATE TABLE \`${t}\``);
  }

  // Clear aquariums last, then reset auto_increment.
  statements.push('TRUNCATE TABLE `aquariums`');
  statements.push('ALTER TABLE `aquariums` AUTO_INCREMENT = 1');
  statements.push(
    "INSERT INTO `aquariums` (`name`, `is_active`) VALUES ('Aquarium 1', 1), ('Aquarium 2', 1), ('Aquarium 3', 1)"
  );
  statements.push('SET FOREIGN_KEY_CHECKS = 1');

  await c.query(statements.join(';\n') + ';');
  console.log('Reset complete: aquariums now start at aquarium_id=1 and 3 sample aquariums were created.');
  await c.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});


