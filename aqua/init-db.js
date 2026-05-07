#!/usr/bin/env node
/**
 * Database Initialization Script for Postgres
 * Usage: node init-db.js
 * 
 * This script will create all tables and insert demo data
 */

const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Get database connection details from environment or command line
const config = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'aquarrance_db',
  ssl: process.env.DB_HOST && process.env.DB_HOST.includes('render.com') 
    ? { rejectUnauthorized: false } 
    : false
};

console.log('🚀 Initializing Postgres Database...');
console.log(`📡 Connecting to ${config.host}:${config.port}/${config.database}...`);

const pool = new Pool(config);

async function initializeDatabase() {
  let client;
  try {
    client = await pool.connect();
    console.log('✅ Connected to database');

    // Read the SQL file
    const sqlPath = path.join(__dirname, 'init_postgres.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    // Execute the SQL
    console.log('📝 Running initialization SQL...');
    await client.query(sql);
    console.log('✅ Database initialized successfully!');

    // Verify tables were created
    const result = await client.query(`
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);

    console.log('\n📊 Created tables:');
    result.rows.forEach(row => {
      console.log(`  ✓ ${row.table_name}`);
    });

    console.log('\n✨ Database initialization complete!');
    console.log('\nDemo credentials:');
    console.log('  Username: admin');
    console.log('  Password: password');
    console.log('  Email: admin@aquarrance.com');

  } catch (error) {
    console.error('❌ Error initializing database:', error.message);
    if (error.detail) console.error('   Details:', error.detail);
    process.exit(1);
  } finally {
    if (client) client.release();
    await pool.end();
  }
}

initializeDatabase();
