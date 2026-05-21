const { pool: conn } = require("./db");

(async () => {
  if (!conn) { console.error("Set DATABASE_URL to run this script"); process.exit(1); }

  console.log('\n=== ADMIN TASKS IN DATABASE ===');
  const [tasks] = await conn.execute('SELECT task_id, title, description, frequency, status, aquarium_id FROM admin_tasks LIMIT 10');
  console.log('Total tasks:', tasks.length);
  tasks.forEach(t => {
    console.log(`ID: ${t.task_id}, Title: ${t.title}, Status: ${t.status}, Frequency: ${t.frequency}`);
  });
  
  await conn.end()();
})().catch(e => console.error('Error:', e.message));
