const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'aquarrance_db'
  });
  
  console.log('\n=== TESTING DIRECT INSERT ===');
  try {
    const [result] = await conn.execute(
      `INSERT INTO admin_tasks (title, description, frequency, due_date, status, created_by, aquarium_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ['Test Task', 'Test Description', 'Weekly', '2026-05-07', 'pending', 2, 1]
    );
    console.log('✓ Insert successful!');
    console.log('  Task ID:', result.insertId);
  } catch (err) {
    console.log('❌ Insert failed:', err.message);
  }
  
  console.log('\n=== CHECKING TASKS ===');
  const [tasks] = await conn.execute('SELECT task_id, title FROM admin_tasks');
  console.log('Total tasks in database:', tasks.length);
  tasks.forEach(t => console.log('  -', t.title, '(ID:', t.task_id + ')'));
  
  conn.end();
})().catch(e => console.error('Error:', e.message));
