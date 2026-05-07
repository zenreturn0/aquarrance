const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'aquarrance_db'
  });
  
  console.log('\n=== ADMIN_TASKS TABLE SCHEMA ===');
  const [schema] = await conn.execute('DESCRIBE admin_tasks');
  schema.forEach(col => {
    console.log(`${col.Field}: ${col.Type}${col.Key ? ' [' + col.Key + ']' : ''}${col.Null === 'NO' ? ' NOT NULL' : ''}`);
  });
  
  console.log('\n=== FOREIGN KEY CONSTRAINTS ===');
  const [constraints] = await conn.execute(`
    SELECT CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
    FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
    WHERE TABLE_NAME = 'admin_tasks' AND REFERENCED_TABLE_NAME IS NOT NULL
  `);
  constraints.forEach(c => {
    console.log(`${c.CONSTRAINT_NAME}: ${c.COLUMN_NAME} -> ${c.REFERENCED_TABLE_NAME}(${c.REFERENCED_COLUMN_NAME})`);
  });
  
  conn.end();
})().catch(e => console.error('Error:', e.message));
