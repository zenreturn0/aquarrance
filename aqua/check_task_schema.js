const { pool: conn } = require('./db');

(async () => {
  if (!conn) { console.error('Set DATABASE_URL to run this script'); process.exit(1); }

  console.log('\n=== ADMIN_TASKS TABLE SCHEMA ===');
  const [schema] = await conn.execute(`
    SELECT column_name AS field, data_type AS type, is_nullable AS nullable
    FROM information_schema.columns
    WHERE table_name = 'admin_tasks'
    ORDER BY ordinal_position
  `);
  schema.forEach(col => {
    console.log(`${col.field}: ${col.type}${col.nullable === 'NO' ? ' NOT NULL' : ''}`);
  });

  console.log('\n=== FOREIGN KEY CONSTRAINTS ===');
  const [constraints] = await conn.execute(`
    SELECT
      tc.constraint_name,
      kcu.column_name,
      ccu.table_name  AS referenced_table_name,
      ccu.column_name AS referenced_column_name
    FROM information_schema.table_constraints AS tc
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name
    WHERE tc.constraint_type = 'FOREIGN KEY'
      AND tc.table_name = 'admin_tasks'
  `);
  constraints.forEach(c => {
    console.log(`${c.constraint_name}: ${c.column_name} -> ${c.referenced_table_name}(${c.referenced_column_name})`);
  });

  await conn.end();
})().catch(e => console.error('Error:', e.message));
