const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('aquariums.db');

// Check database content
db.serialize(() => {
  // List all tables
  db.all("SELECT name FROM sqlite_master WHERE type='table'", (err, tables) => {
    if (err) console.error('Error listing tables:', err);
    else console.log('\n=== Tables ===');
    console.log(tables?.map(t => t.name).join(', '));
  });
  
  // Check maintenance_tasks table
  db.all('SELECT * FROM maintenance_tasks', (err, rows) => {
    if (err) {
      console.log('\n=== Maintenance Tasks ===');
      console.log('ERROR:', err.message);
    } else {
      console.log('\n=== Maintenance Tasks ===');
      console.log('Count:', rows?.length || 0);
      if (rows && rows.length > 0) {
        console.log('Rows:', JSON.stringify(rows, null, 2));
      } else {
        console.log('No tasks found');
      }
    }
  });
});

setTimeout(() => db.close(), 1000);
