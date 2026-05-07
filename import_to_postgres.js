#!/usr/bin/env node

/**
 * PostgreSQL Data Importer
 * Connects to Render PostgreSQL and imports SQL file
 */

const fs = require('fs');
const { Pool } = require('pg');
const path = require('path');

// Connection details - UPDATE THESE
const CONNECTION = {
  host: process.argv[2] || process.env.DB_HOST || 'localhost',
  port: process.argv[3] || process.env.DB_PORT || 5432,
  user: process.argv[4] || process.env.DB_USER || 'postgres',
  password: process.argv[5] || process.env.DB_PASSWORD || '',
  database: process.argv[6] || process.env.DB_NAME || 'aquarrance_db'
};

const SQL_FILE = process.argv[7] || 'aquarrance_postgres.sql';

console.log('═══════════════════════════════════════');
console.log('PostgreSQL Data Importer');
console.log('═══════════════════════════════════════');
console.log('');
console.log(`Connecting to: ${CONNECTION.user}@${CONNECTION.host}:${CONNECTION.port}/${CONNECTION.database}`);
console.log(`SQL File: ${SQL_FILE}`);
console.log('');

// Check if file exists
if (!fs.existsSync(SQL_FILE)) {
  console.error(`❌ SQL file not found: ${SQL_FILE}`);
  process.exit(1);
}

const pool = new Pool({
  ...CONNECTION,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 30000,
  idleTimeoutMillis: 30000,
  max: 1
});

pool.on('error', (err) => {
  console.error('Pool error:', err);
  process.exit(1);
});

(async () => {
  let client;
  try {
    client = await pool.connect();
    console.log('✓ Connected to PostgreSQL');
    console.log('');

    // Read SQL file
    const sql = fs.readFileSync(SQL_FILE, 'utf8');
    console.log(`✓ Read SQL file (${sql.length} bytes)`);
    console.log('');

    const sqlLines = sql.split('\n');

    // Split into individual statements (handle multi-line statements properly)
    const statements = [];
    let currentStatement = '';
    
    for (let i = 0; i < sqlLines.length; i++) {
      const line = sqlLines[i].trim();
      
      // Skip empty lines and comments
      if (!line || line.startsWith('--')) {
        continue;
      }
      
      currentStatement += ' ' + line;
      
      // If line ends with semicolon, we have a complete statement
      if (line.endsWith(';')) {
        statements.push(currentStatement.trim());
        currentStatement = '';
      }
    }
    
    // Add any remaining statement
    if (currentStatement.trim()) {
      statements.push(currentStatement.trim());
    }

    console.log(`Found ${statements.length} SQL statements`);
    console.log('');
    console.log('Executing statements...');
    console.log('');

    let executed = 0;
    let errors = 0;

    for (const statement of statements) {
      try {
        if (statement.length > 0) {
          await client.query(statement);
          executed++;
          
          // Show progress
          if (executed % 10 === 0) {
            console.log(`  [${executed}/${statements.length}] statements executed...`);
          }
        }
      } catch (err) {
        errors++;
        console.error(`❌ Error on statement ${executed + 1}:`);
        console.error(`   ${err.message}`);
        console.error(`   Statement: ${statement.substring(0, 100)}...`);
        
        // Continue on error - some statements might fail (like DROP IF EXISTS on non-existent tables)
      }
    }

    console.log('');
    console.log('═══════════════════════════════════════');
    console.log(`✓ Import Complete!`);
    console.log('═══════════════════════════════════════');
    console.log(`Successfully executed: ${executed} statements`);
    if (errors > 0) {
      console.log(`Errors encountered: ${errors} (may be normal)`);
    }
    console.log('');

    client.release();
    await pool.end();
    process.exit(0);

  } catch (err) {
    console.error('Fatal error:', err.message);
    if (client) client.release();
    await pool.end();
    process.exit(1);
  }
})();
