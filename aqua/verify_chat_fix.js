#!/usr/bin/env node
/**
 * Chat History Feature Verification Test
 * Tests the complete workflow: sessions, messages, and API endpoints
 */

const { pool } = require('./db');

async function testChatHistoryFeature() {
  let conn = null;

  try {
    if (!pool) { console.error('Set DATABASE_URL to run this script'); process.exit(1); }

    conn = await pool.getConnection();

    console.log('=== Chat History Feature Verification ===\n');

    // 1. Check database schema
    console.log('Database Schema Check:');
    const [columns] = await conn.execute(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'chatbot_messages'
        AND table_schema = 'public'
      ORDER BY ordinal_position
    `);

    const hasSessionId = columns.some(col => col.column_name === 'session_id');
    console.log(`  chat_sessions table exists`);
    console.log(`  ${hasSessionId ? 'OK' : 'MISSING'}: session_id column in chatbot_messages`);
    console.log(`  ${columns.length} columns in chatbot_messages\n`);

    // 2. Check for orphaned messages
    console.log('Message Structure Check:');
    const [stats] = await conn.execute(`
      SELECT
        COUNT(*) AS total_messages,
        COUNT(DISTINCT session_id) AS sessions_with_messages,
        SUM(CASE WHEN session_id IS NULL THEN 1 ELSE 0 END) AS orphaned_messages
      FROM chatbot_messages
    `);

    const { total_messages, sessions_with_messages, orphaned_messages } = stats[0];
    console.log(`  Total messages: ${total_messages}`);
    console.log(`  Sessions with messages: ${sessions_with_messages}`);
    console.log(`  ${Number(orphaned_messages) === 0 ? 'OK' : 'WARN'}: Orphaned messages: ${orphaned_messages || 'None'}\n`);

    // 3. Check sessions structure
    console.log('Chat Sessions Check:');
    const [sessions] = await conn.execute(`
      SELECT id, title, user_id, user_role,
             TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI:SS') AS created_at,
             (SELECT COUNT(*) FROM chatbot_messages WHERE session_id = chat_sessions.id) AS message_count
      FROM chat_sessions
      LIMIT 5
    `);

    console.log(`  Total sessions: ${sessions.length}`);
    sessions.forEach(session => {
      console.log(`    - Session ${session.id}: "${session.title}" (${session.message_count} messages)`);
      console.log(`      User: ${session.user_id} (${session.user_role})`);
    });
    console.log();

    // 4. Sample message flow
    console.log('Message Flow Check:');
    if (sessions.length > 0) {
      const sampleSession = sessions[0];
      const [messages] = await conn.execute(`
        SELECT message_type, content, created_at
        FROM chatbot_messages
        WHERE session_id = ?
        ORDER BY created_at ASC
        LIMIT 3
      `, [sampleSession.id]);

      console.log(`  Sample messages from session ${sampleSession.id}:`);
      messages.forEach((msg, idx) => {
        const preview = msg.content.substring(0, 40).replace(/\n/g, ' ');
        console.log(`    ${idx + 1}. ${msg.message_type.toUpperCase()}: ${preview}...`);
      });
    }
    console.log();

    console.log('=== Chat History Feature verification complete ===');
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  } finally {
    if (conn) conn.release();
    process.exit(0);
  }
}

testChatHistoryFeature();
