// One-off data migration: local MySQL -> Render Postgres.
// Reads every row from the local aquarrance_db (MySQL) and copies it into the
// Postgres database pointed to by DATABASE_URL. Non-destructive to MySQL.
//
// Usage (PowerShell):
//   $env:DATABASE_URL="postgresql://..."; node migrate_mysql_to_pg.js
// Usage (bash):
//   DATABASE_URL="postgresql://..." node migrate_mysql_to_pg.js
//
// It TRUNCATEs the Postgres tables first (RESTART IDENTITY CASCADE) so it is
// safe to re-run. MySQL is only ever read.

const mysql = require('mysql2/promise');
const { Pool } = require('pg');

const PG_URL = process.env.DATABASE_URL;
if (!PG_URL) { console.error('Set DATABASE_URL to the Render External Database URL'); process.exit(1); }

const MYSQL_CONF = {
  host: process.env.MYSQL_HOST || 'localhost',
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASS || '',
  database: process.env.MYSQL_DB || 'aquarrance_db',
};

// Parent-before-child so FK references resolve. TRUNCATE happens in reverse.
const TABLE_ORDER = [
  'superadmins',
  'admins',
  'aquariums',
  'admin_aquariums',
  'archived_aquariums',
  'admin_tasks',
  'admin_reports',
  'tasks_images',
  'audit_trail',
  'admin_audit_trail',
  'company_settings',
  'sensor_readings',
  'chat_sessions',
  'chatbot_messages',
  'iot_devices',
];

async function main() {
  console.log('Connecting to local MySQL...');
  const my = await mysql.createConnection(MYSQL_CONF);

  console.log('Connecting to Render Postgres...');
  const pg = new Pool({ connectionString: PG_URL, ssl: { rejectUnauthorized: false }, max: 4 });

  // Drop ALL existing tables in public (stale partial copy with wrong structure),
  // then recreate from the canonical database.sql so the schema matches the new code.
  console.log('Dropping existing Postgres tables (stale copy)...');
  await pg.query(`
    DO $$ DECLARE r RECORD; BEGIN
      FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') LOOP
        EXECUTE 'DROP TABLE IF EXISTS "' || r.tablename || '" CASCADE';
      END LOOP;
    END $$;
  `);
  try {
    const fs = require('fs');
    const path = require('path');
    const schema = fs.readFileSync(path.join(__dirname, 'database.sql'), 'utf8');
    await pg.query(schema);
    console.log('Postgres schema recreated from database.sql.');
  } catch (e) {
    console.error('Schema apply FAILED:', e.message);
    process.exit(1);
  }

  // Discover which target tables actually exist in Postgres + their column types.
  const pgMeta = {};
  for (const t of TABLE_ORDER) {
    const { rows } = await pg.query(
      `SELECT column_name, data_type, column_default
         FROM information_schema.columns
        WHERE table_schema='public' AND table_name=$1
        ORDER BY ordinal_position`, [t]);
    if (rows.length) {
      pgMeta[t] = {
        types: Object.fromEntries(rows.map(r => [r.column_name, r.data_type])),
        cols: rows.map(r => r.column_name),
        serialCol: (rows.find(r => r.column_default && /nextval/i.test(r.column_default)) || {}).column_name || null,
      };
    }
  }

  // TRUNCATE existing target tables (reverse order, CASCADE handles FKs).
  const present = TABLE_ORDER.filter(t => pgMeta[t]);
  if (present.length) {
    const list = present.map(t => `"${t}"`).join(', ');
    console.log('Clearing Postgres tables (idempotent re-run safety)...');
    await pg.query(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
  }

  let grandTotal = 0;
  for (const table of TABLE_ORDER) {
    const meta = pgMeta[table];
    if (!meta) { console.log(`- ${table}: not in Postgres, skipped`); continue; }

    let rows;
    try {
      const [r] = await my.query('SELECT * FROM `' + table + '`');
      rows = r;
    } catch (e) {
      console.log(`- ${table}: not in MySQL (${e.code || e.message}), skipped`);
      continue;
    }
    if (!rows.length) { console.log(`- ${table}: 0 rows`); continue; }

    const myCols = Object.keys(rows[0]);
    const useCols = meta.cols.filter(c => myCols.includes(c));
    const colList = useCols.map(c => `"${c}"`).join(', ');

    let n = 0;
    for (const row of rows) {
      const vals = useCols.map(c => {
        let v = row[c];
        if (v === undefined) v = null;
        if (v !== null) {
          const dt = meta.types[c];
          if (dt === 'boolean') v = !!v && v !== 0 && v !== '0';
          else if ((dt === 'jsonb' || dt === 'json') && typeof v === 'object') v = JSON.stringify(v);
        }
        return v;
      });
      const ph = useCols.map((_, i) => `$${i + 1}`).join(', ');
      await pg.query(`INSERT INTO "${table}" (${colList}) VALUES (${ph})`, vals);
      n++;
    }

    // Reset the SERIAL sequence so future inserts don't collide with imported IDs.
    if (meta.serialCol) {
      await pg.query(
        `SELECT setval(pg_get_serial_sequence($1, $2),
                GREATEST((SELECT COALESCE(MAX("${meta.serialCol}"), 0) FROM "${table}"), 1))`,
        [table, meta.serialCol]
      );
    }

    grandTotal += n;
    console.log(`- ${table}: migrated ${n} rows`);
  }

  console.log(`\nDone. ${grandTotal} total rows copied into Postgres.`);
  await my.end();
  await pg.end();
}

main().catch(e => { console.error('Migration error:', e); process.exit(1); });
