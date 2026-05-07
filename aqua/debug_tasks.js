const mysql = require('mysql2/promise');

(async () => {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'aquarrance_db'
    });
    
    console.log('All tasks in database:');
    console.log('======================');
    const [rows] = await connection.execute('SELECT task_id, title, admin_id, created_by FROM admin_tasks ORDER BY task_id');
    rows.forEach(row => {
      console.log(`ID: ${row.task_id}, Title: ${row.title}, admin_id: ${row.admin_id}, created_by: ${row.created_by}`);
    });
    
    console.log('\n\nTasks for Alice (created_by = 1):');
    const [alice] = await connection.execute('SELECT task_id, title FROM admin_tasks WHERE created_by = 1 OR admin_id = 1');
    alice.forEach(t => console.log(`  - ${t.title} (ID: ${t.task_id})`));
    
    console.log('\nTasks for Bob (created_by = 2):');
    const [bob] = await connection.execute('SELECT task_id, title FROM admin_tasks WHERE created_by = 2 OR admin_id = 2');
    bob.forEach(t => console.log(`  - ${t.title} (ID: ${t.task_id})`));
    
    connection.end();
  } catch (e) {
    console.error('Error:', e.message);
  }
})();
