const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'aquarrance_db'
  });
  
  console.log('\n=== ADMIN TASKS IN DATABASE ===');
  const [tasks] = await conn.execute('SELECT task_id, title, description, frequency, status, aquarium_id FROM admin_tasks LIMIT 10');
  console.log('Total tasks:', tasks.length);
  tasks.forEach(t => {
    console.log(`ID: ${t.task_id}, Title: ${t.title}, Status: ${t.status}, Frequency: ${t.frequency}`);
  });
  
  conn.end();
})().catch(e => console.error('Error:', e.message));
