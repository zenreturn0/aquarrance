const { pool } = require('./db');

async function testChatAPI() {
  try {
    if (!pool) { console.error('Set DATABASE_URL to run this script'); process.exit(1); }

    const conn = await pool.getConnection();

    // Check if tables exist
    console.log('=== Checking Tables ===');
    const [tables] = await conn.execute(`
      SELECT table_name AS table_name FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_name IN ('chat_sessions', 'chatbot_messages')
    `);
    console.log('Chat tables found:', tables.map(t => t.table_name));

    // Check chat_sessions data
    console.log('\n=== Chat Sessions in Database ===');
    const [sessions] = await conn.execute(`
      SELECT * FROM chat_sessions LIMIT 10
    `);
    console.log(`Total sessions: ${sessions.length}`);
    if (sessions.length > 0) {
      console.log('Sample sessions:');
      sessions.forEach(s => {
        console.log(`  - ID: ${s.id}, User: ${s.user_id}, Role: ${s.user_role}, Title: ${s.title}`);
      });
    }

    // Check chatbot_messages data
    console.log('\n=== Chatbot Messages in Database ===');
    const [messages] = await conn.execute(`
      SELECT COUNT(*) as total_messages, COUNT(DISTINCT session_id) as sessions_with_messages
      FROM chatbot_messages
    `);
    console.log(`Total messages: ${messages[0].total_messages}`);
    console.log(`Sessions with messages: ${messages[0].sessions_with_messages}`);

    // Check if there are messages without session_id
    const [orphanedMessages] = await conn.execute(`
      SELECT COUNT(*) as orphaned_count FROM chatbot_messages WHERE session_id IS NULL
    `);
    console.log(`Orphaned messages (no session): ${orphanedMessages[0].orphaned_count}`);

    // Sample messages by session
    if (sessions.length > 0) {
      console.log('\n=== Sample Messages by Session ===');
      for (const session of sessions.slice(0, 3)) {
        const [sessionMessages] = await conn.execute(`
          SELECT * FROM chatbot_messages 
          WHERE session_id = ? 
          LIMIT 3
        `, [session.id]);
        console.log(`\nSession ${session.id} (${session.title}): ${sessionMessages.length} messages shown`);
        sessionMessages.forEach(msg => {
          console.log(`  - ${msg.message_type}: ${msg.content.substring(0, 50)}...`);
        });
      }
    }

    conn.release();
    await pool.end();
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

testChatAPI();
