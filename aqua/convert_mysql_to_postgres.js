#!/usr/bin/env node

/**
 * MySQL to PostgreSQL Conversion Script
 * Converts MySQL dump to PostgreSQL compatible SQL
 * Usage: node convert_mysql_to_postgres.js < input.sql > output.sql
 */

const fs = require('fs');
const readline = require('readline');

// Read from stdin or file
const inputFile = process.argv[2];
const input = inputFile ? fs.createReadStream(inputFile) : process.stdin;

const rl = readline.createInterface({
  input: input,
  crlfDelay: Infinity
});

let lines = [];

rl.on('line', (line) => {
  lines.push(line);
});

rl.on('close', () => {
  const converted = convertMySQLToPostgres(lines.join('\n'));
  console.log(converted);
});

function convertMySQLToPostgres(content) {
  // Remove MySQL-specific comments
  content = content.replace(/\/\*!\d+ .*?\*\//g, '');
  
  // Remove LOCK/UNLOCK TABLES statements
  content = content.replace(/LOCK TABLES .*;/gi, '');
  content = content.replace(/UNLOCK TABLES;?/gi, '');
  
  // Convert backticks to double quotes (PostgreSQL identifiers)
  content = content.replace(/`/g, '"');
  
  // Remove data type size modifiers: int(11) -> int, varchar(255) -> varchar(255)
  content = content.replace(/\bint\(\d+\)/gi, 'int');
  content = content.replace(/\bbigint\(\d+\)/gi, 'bigint');
  content = content.replace(/\bsmallint\(\d+\)/gi, 'smallint');
  content = content.replace(/\btinyint\(\d+\)/gi, 'smallint');
  content = content.replace(/\btinyint\(1\)/gi, 'boolean');
  content = content.replace(/\bfloat\(\d+,\d+\)/gi, 'float');
  content = content.replace(/\bdecimal\(\d+,\d+\)/gi, 'decimal');
  
  // Convert ENUM definitions to VARCHAR (PostgreSQL better practice)
  content = content.replace(/enum\('([^']*)'\)/gi, "varchar(100)");
  
  // Convert AUTO_INCREMENT to SERIAL
  content = content.replace(/\bint\s+PRIMARY\s+KEY\s+AUTO_INCREMENT\b/gi, 'SERIAL PRIMARY KEY');
  
  // Remove AUTO_INCREMENT keywords
  content = content.replace(/\bAUTO_INCREMENT\b/gi, '');
  
  // Convert ON UPDATE CURRENT_TIMESTAMP
  content = content.replace(/ON UPDATE CURRENT_TIMESTAMP/gi, '');
  
  // Remove AUTO_INCREMENT table option
  content = content.replace(/AUTO_INCREMENT=\d+/gi, '');
  
  // Remove ENGINE and other MySQL-specific options
  content = content.replace(/\s*ENGINE\s*=\s*\w+/gi, '');
  content = content.replace(/\s*DEFAULT CHARSET\s*=\s*\w+/gi, '');
  content = content.replace(/\s*COLLATE\s*=\s*[\w_]+/gi, '');
  content = content.replace(/\s*COMMENT\s*=\s*'[^']*'/gi, '');
  
  // Clean up extra spaces
  content = content.replace(/\s+/g, ' ');
  content = content.replace(/,\s*;/g, ';');
  content = content.replace(/\s+;/g, ';');
  
  // Remove empty lines
  content = content.split('\n').filter(line => line.trim()).join('\n');
  
  // Add PostgreSQL-specific header
  const header = `-- Aquarrance Database Schema (PostgreSQL - Converted from MySQL)
-- Generated: ${new Date().toISOString()}

`;
  
  return header + content;
}
