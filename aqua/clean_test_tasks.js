const mysql = require('mysql2/promise');

(async () => {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'aquarrance_db'
    });
    
    console.log('Deleting all test tasks from admin_tasks table...');
    const [result] = await connection.execute('DELETE FROM admin_tasks WHERE task_id IN (17, 18, 19, 21, 23, 26, 27)');
    console.log('Deleted:', result.affectedRows, 'tasks');
    
    console.log('\nRemaining tasks:');
    const [rows] = await connection.execute('SELECT task_id, title, admin_id, created_by FROM admin_tasks');
    if (rows.length === 0) {
      console.log('  (none)');
    } else {
      rows.forEach(row => {
        console.log(`  ID: ${row.task_id}, Title: ${row.title}, admin_id: ${row.admin_id}, created_by: ${row.created_by}`);
      });
    }
    
    connection.end();
  } catch (e) {
    console.error('Error:', e.message);
  }
})();
