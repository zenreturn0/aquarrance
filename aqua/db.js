// PostgreSQL adapter exposing a mysql2-compatible API surface.
// Lets the existing server.js / iot-*.js / sensors.js stay mostly unchanged
// after the MySQL -> Postgres migration:
//   - `?` placeholders are translated to `$1, $2, ...`
//   - INSERT auto-appends `RETURNING *`, and the first column of the first
//     returned row is exposed as `result.insertId` (every table's PK is the
//     first column in our schema).
//   - `result.affectedRows` is synthesized from pg's `rowCount`.
//   - Both callback (db.query(sql, params, cb)) and promise (pool.execute)
//     styles are supported; transactions via conn.beginTransaction/commit/rollback.

let Pool = null;
try {
  Pool = require('pg').Pool;
} catch (err) {
  console.log('[db] pg module not installed - DB disabled');
}

// Connection config: prefer a single DATABASE_URL (Render/Neon/Aiven style),
// fall back to individual DB_HOST/DB_USER/DB_PASSWORD/DB_NAME/DB_PORT vars.
const connectionString = process.env.DATABASE_URL || '';
const hasDiscreteVars = !!(process.env.DB_HOST || process.env.DB_NAME);

// SSL: enable for anything non-localhost (managed Postgres requires SSL — including
// Render's internal hostnames like dpg-xxxx-a). `rejectUnauthorized: false` skips
// strict cert chain verification, the common pattern for providers whose certs
// aren't in Node's default trust store.
function hostIsLocal(host) {
  return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '';
}
function sslFor(host) {
  return hostIsLocal(host) ? undefined : { rejectUnauthorized: false };
}

function buildPoolConfig() {
  if (connectionString) {
    let host = '';
    try { host = new URL(connectionString).hostname || ''; } catch (_) { host = 'remote'; }
    return { connectionString, ssl: sslFor(host), max: 10, idleTimeoutMillis: 30000 };
  }
  if (hasDiscreteVars) {
    const host = process.env.DB_HOST || 'localhost';
    return {
      host,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'aquarrance_db',
      port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 5432,
      ssl: sslFor(host),
      max: 10,
      idleTimeoutMillis: 30000,
    };
  }
  return null;
}

let pgPool = null;
const poolConfig = buildPoolConfig();
if (Pool && poolConfig) {
  try {
    pgPool = new Pool(poolConfig);
    pgPool.on('error', (err) => {
      console.error('[db] pg pool error:', err && err.message);
    });
    console.log('[db] Postgres pool initialized');
  } catch (err) {
    console.error('[db] Failed to create pg pool:', err && err.message);
    pgPool = null;
  }
} else if (Pool && !poolConfig) {
  console.warn('[db] No DATABASE_URL or DB_* vars set - DB disabled (server runs in demo mode)');
}

function translateSql(sql) {
  // Replace `?` with $1, $2, ... — but only outside of string literals and line comments.
  let out = '';
  let i = 0;
  let n = 1;
  let inSingle = false;
  let inDouble = false;
  let inLineComment = false;
  let inBlockComment = false;
  while (i < sql.length) {
    const ch = sql[i];
    const next = sql[i + 1];
    if (inLineComment) {
      if (ch === '\n') inLineComment = false;
      out += ch; i++; continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') { inBlockComment = false; out += ch; out += next; i += 2; continue; }
      out += ch; i++; continue;
    }
    if (inSingle) {
      if (ch === "'" && next === "'") { out += "''"; i += 2; continue; }
      if (ch === "'") inSingle = false;
      out += ch; i++; continue;
    }
    if (inDouble) {
      if (ch === '"' && next === '"') { out += '""'; i += 2; continue; }
      if (ch === '"') inDouble = false;
      out += ch; i++; continue;
    }
    if (ch === '-' && next === '-') { inLineComment = true; out += ch; i++; continue; }
    if (ch === '/' && next === '*') { inBlockComment = true; out += ch; out += next; i += 2; continue; }
    if (ch === "'") { inSingle = true; out += ch; i++; continue; }
    if (ch === '"') { inDouble = true; out += ch; i++; continue; }
    if (ch === '?') { out += '$' + n; n++; i++; continue; }
    out += ch; i++;
  }
  return out;
}

const INSERT_RE = /^\s*INSERT\s+INTO\s+/i;
const HAS_RETURNING_RE = /\bRETURNING\b/i;

function maybeAddReturning(sql) {
  if (INSERT_RE.test(sql) && !HAS_RETURNING_RE.test(sql)) {
    return sql.replace(/;?\s*$/, '') + ' RETURNING *';
  }
  return sql;
}

function shapeResult(pgResult, originalSql) {
  const rows = pgResult.rows || [];
  const isInsert = INSERT_RE.test(originalSql);
  let insertId = null;
  if (isInsert && rows.length > 0) {
    const firstRow = rows[0];
    const firstKey = Object.keys(firstRow)[0];
    if (firstKey !== undefined) insertId = firstRow[firstKey];
  }
  rows.insertId = insertId;
  rows.affectedRows = pgResult.rowCount || 0;
  return [rows, pgResult.fields || []];
}

async function executeOn(executor, sql, params) {
  const translated = translateSql(sql);
  const finalSql = maybeAddReturning(translated);
  const result = await executor.query(finalSql, params || []);
  return shapeResult(result, sql);
}

function cbQueryOn(executor, sql, params, cb) {
  const translated = translateSql(sql);
  const finalSql = maybeAddReturning(translated);
  executor.query(finalSql, params || [], (err, result) => {
    if (err) return cb(err);
    const [rows] = shapeResult(result, sql);
    cb(null, rows);
  });
}

function wrapClient(client, releaseFn) {
  let released = false;
  const safeRelease = () => {
    if (released) return;
    released = true;
    try { releaseFn(); } catch (_) {}
  };
  return {
    async execute(sql, params) { return executeOn(client, sql, params); },
    query(sql, paramsOrCb, cb) {
      if (typeof paramsOrCb === 'function') return cbQueryOn(client, sql, [], paramsOrCb);
      if (typeof cb === 'function') return cbQueryOn(client, sql, paramsOrCb, cb);
      return executeOn(client, sql, paramsOrCb);
    },
    async beginTransaction() { await client.query('BEGIN'); },
    async commit() { await client.query('COMMIT'); },
    async rollback() { await client.query('ROLLBACK'); },
    release: safeRelease,
  };
}

const pool = pgPool ? {
  async execute(sql, params) { return executeOn(pgPool, sql, params); },
  query(sql, paramsOrCb, cb) {
    if (typeof paramsOrCb === 'function') return cbQueryOn(pgPool, sql, [], paramsOrCb);
    if (typeof cb === 'function') return cbQueryOn(pgPool, sql, paramsOrCb, cb);
    return executeOn(pgPool, sql, paramsOrCb);
  },
  async getConnection() {
    const client = await pgPool.connect();
    return wrapClient(client, () => client.release());
  },
  on(event, cb) { pgPool.on(event, cb); },
  end() { return pgPool.end(); },
} : null;

// Callback-flavored "db" used by sensors.js / iot-*.js — same shape as the
// mysql2 callback connection they expect (`db.query(sql, params, cb)` /
// `db.connect(cb)`).
const db = pgPool ? {
  query(sql, paramsOrCb, cb) {
    if (typeof paramsOrCb === 'function') return cbQueryOn(pgPool, sql, [], paramsOrCb);
    if (typeof cb === 'function') return cbQueryOn(pgPool, sql, paramsOrCb, cb);
    return executeOn(pgPool, sql, paramsOrCb);
  },
  execute(sql, params) { return executeOn(pgPool, sql, params); },
  connect(cb) {
    pgPool.query('SELECT 1', (err) => { if (cb) cb(err); });
  },
  end(cb) {
    const p = pgPool.end();
    if (typeof cb === 'function') p.then(() => cb()).catch(cb);
    return p;
  },
} : null;

module.exports = { pool, db, pgPool, translateSql };
