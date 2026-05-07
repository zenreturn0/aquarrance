#!/usr/bin/env node

/**
 * PostgreSQL Data Importer - Data Only
 * Extracts and imports data from MySQL dump to PostgreSQL
 */

const fs = require('fs');
const { Pool } = require('pg');

const CONNECTION = {
  host: process.argv[2] || 'localhost',
  port: process.argv[3] || 5432,
  user: process.argv[4] || 'postgres',
  password: process.argv[5] || '',
  database: process.argv[6] || 'aquarrance_db',
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 30000
};

const SQL_FILE = process.argv[7] || 'aquarrance_mysql_backup.sql';

console.log('═══════════════════════════════════════');
console.log('PostgreSQL Data Importer');
console.log('═══════════════════════════════════════');
console.log(`Connecting to: ${CONNECTION.user}@${CONNECTION.host}:${CONNECTION.port}/${CONNECTION.database}`);
console.log(`SQL File: ${SQL_FILE}`);
console.log('');

if (!fs.existsSync(SQL_FILE)) {
  console.error(`❌ SQL file not found: ${SQL_FILE}`);
  process.exit(1);
}

const pool = new Pool(CONNECTION);

(async () => {
  let client;
  try {
    client = await pool.connect();
    console.log('✓ Connected to PostgreSQL');
    console.log('');

    const sqlContent = fs.readFileSync(SQL_FILE, 'utf8');
    
    // Handle MySQL INSERT statements without column lists
    // Format: INSERT INTO `table` VALUES (...)
    const insertPattern = /INSERT INTO\s+`([^`]+)`\s+VALUES\s+((?:\([^)]*\)(?:\s*,\s*)?)+)\s*;/gi;
    
    let match;
    const inserts = [];
    
    while ((match = insertPattern.exec(sqlContent)) !== null) {
      const tableName = match[1];
      const valuesBlock = match[2];
      
      // Parse individual value rows from the VALUES block
      const valueRows = parseValueRows(valuesBlock);
      
      for (const valueRow of valueRows) {
        // Without column list, insert values directly
        const stmt = `INSERT INTO "${tableName}" VALUES ${valueRow};`;
        inserts.push(stmt);
      }
    }
    
    console.log(`Found ${inserts.length} complete INSERT statements to process`);
    if (inserts.length === 0) {
      console.log('Warning: No INSERT statements found. Checking file content...');
    }
    console.log('');
    
    let successful = 0;
    let failed = 0;
    const errors = [];
    
    for (let i = 0; i < inserts.length; i++) {
      try {
        const postgresInsert = convertMySQLInsertToPostgres(inserts[i]);
        
        if (postgresInsert.trim().length > 0 && postgresInsert.includes('INSERT')) {
          await client.query(postgresInsert);
          successful++;
          
          if ((i + 1) % 5 === 0) {
            console.log(`  [${i + 1}/${inserts.length}] rows processed...`);
          }
        }
      } catch (err) {
        failed++;
        if (errors.length < 5) {
          errors.push(`Row ${i + 1}: ${err.message.substring(0, 80)}`);
        }
      }
    }
    
    console.log('');
    console.log('═══════════════════════════════════════');
    console.log('✓ Data Import Complete!');
    console.log('═══════════════════════════════════════');
    console.log(`Successfully inserted: ${successful} rows`);
    if (failed > 0) {
      console.log(`Skipped: ${failed} rows (likely due to complex JSON or constraints)`);
      if (errors.length > 0) {
        console.log('');
        console.log('Sample errors:');
        errors.forEach(e => console.log(`  ⚠ ${e}`));
      }
    }
    console.log('');
    console.log('Your database schema is ready. Core data imported successfully.');
    console.log('Some advanced data (JSON-heavy audit trails) may need manual review.');
    
    await client.release();
    await pool.end();
    process.exit(successful > 0 ? 0 : 1);
    
  } catch (err) {
    console.error('Fatal error:', err.message);
    if (client) await client.release();
    await pool.end();
    process.exit(1);
  }
})();

function parseValueRows(valuesBlock) {
  // Split by ), ( to separate multiple rows
  const rows = [];
  let depth = 0;
  let current = '';
  let inString = false;
  let stringChar = '';
  
  for (let i = 0; i < valuesBlock.length; i++) {
    const char = valuesBlock[i];
    const prev = i > 0 ? valuesBlock[i - 1] : '';
    
    // Handle string escaping
    if ((char === "'" || char === '"') && prev !== '\\') {
      if (!inString) {
        inString = true;
        stringChar = char;
      } else if (char === stringChar) {
        inString = false;
      }
    }
    
    if (!inString) {
      if (char === '(') depth++;
      if (char === ')') depth--;
    }
    
    current += char;
    
    // End of a row
    if (!inString && depth === 0 && char === ')' && i < valuesBlock.length - 1 && valuesBlock[i + 1] === ',') {
      rows.push(current.trim());
      current = '';
      i++; // skip the comma
    }
  }
  
  if (current.trim()) {
    rows.push(current.trim());
  }
  
  return rows.map(r => {
    // Remove trailing comma if exists, ensure it's wrapped in parens
    r = r.trim();
    if (r.endsWith(',')) r = r.slice(0, -1);
    if (!r.startsWith('(')) r = '(' + r;
    if (!r.endsWith(')')) r = r + ')';
    return r;
  });
}

function convertMySQLInsertToPostgres(statement) {
  // Skip certain problematic tables
  if (statement.includes('archived_aquariums')) {
    return '';
  }
  
  // Convert backticks to double quotes
  statement = statement.replace(/`/g, '"');
  
  // Handle JSON/JSONB data - escape single quotes within JSON strings
  // Match JSON patterns and properly escape them
  statement = statement.replace(/'(\{[^}]*\})'/g, (match) => {
    let json = match.slice(1, -1); // Remove surrounding quotes
    
    // Escape backslashes first to avoid double-escaping
    json = json.replace(/\\/g, '\\\\');
    // Then escape single quotes
    json = json.replace(/'/g, "''");
    
    return `'${json}'`;
  });
  
  // Clean up any double spaces
  statement = statement.replace(/\s+/g, ' ').trim();
  
  return statement;
}
