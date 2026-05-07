# Past Chats Feature Implementation

## Overview
Added a complete chat history feature to the Aquarrance chatbot, allowing users to:
- View all past chat conversations
- Switch between different chat sessions
- Delete individual chat sessions
- Start new chats with automatic session creation

## Changes Made

### 1. Database Schema (server.js - lines 325-353)
**New table: `chat_sessions`**
- Stores individual chat sessions with user context
- Fields: id, user_id, user_role, title, created_at, updated_at
- Index on (user_id, user_role, updated_at) for fast retrieval

**Updated table: `chatbot_messages`**
- Added `session_id` column to group messages into sessions
- Added FOREIGN KEY constraint to `chat_sessions`
- Added index on (session_id, created_at) for fast session message queries

### 2. Backend API Endpoints (server.js)
Added 5 new endpoints:

**GET `/api/chatbot/sessions`**
- Retrieves all chat sessions for a user
- Query params: userId, role
- Returns: Array of sessions with title and timestamps

**POST `/api/chatbot/sessions`**
- Creates a new chat session
- Body: userId, role, title (optional)
- Returns: sessionId of created session

**GET `/api/chatbot/sessions/:sessionId/messages`**
- Retrieves all messages for a specific session
- Query params: userId, role (for authorization)
- Returns: Array of messages with timestamps

**DELETE `/api/chatbot/sessions/:sessionId`**
- Deletes a chat session and all its messages (CASCADE)
- Query params: userId, role
- Returns: Confirmation

**Updated POST `/api/chatbot/messages`**
- Now accepts optional `sessionId` parameter
- Supports both session-based and legacy (without session) message saving

**Maintained GET `/api/chatbot/messages`**
- Legacy endpoint for backward compatibility
- Returns all messages for a user (without session grouping)

### 3. Frontend Components

**New: ChatHistory.jsx Component**
- Beautiful modal dialog for browsing past chats
- Features:
  - List of all past chat sessions sorted by most recent
  - Session title and last updated time
  - Click to switch to any past chat
  - Delete button for each session (with confirmation)
  - "New Chat" button in footer
  - Relative date formatting (Today, Yesterday, etc.)
  - Smooth animations and hover effects

**Updated: App.jsx**
- Added state for `currentSessionId` and `chatHistoryOpen`
- Modified `handleNewChat()` to create a new session via API
- Added `loadChatSession()` to fetch messages from a specific session
- Added `handleSelectSession()` to switch between sessions
- Added history button (📋) in chatbot header
- Added ChatHistory component with proper props
- Added useEffect to auto-create session when chatbot opens
- Updated `persistChatbotMessage()` to include sessionId

**Updated: index.html**
- Added script tag to load ChatHistory.jsx component

### 4. User Interface Updates

**Chatbot Header**
- Added 📋 history button next to the "+" new chat button
- Click to open chat history modal
- Click 'X' to close

**Chat History Modal**
- Search-like list view of all past chats
- Each session shows:
  - Chat title (auto-generated date by default)
  - Last updated timestamp (relative)
  - Delete button (🗑️)
- Footer with "New Chat" and "Close" buttons
- Responsive design, works on mobile

## User Workflow

1. **First time opening chatbot**: Automatically creates a new session
2. **Chatting**: All messages are saved to current session
3. **View history**: Click 📋 button to open chat history modal
4. **Switch chat**: Click any past chat to load it
5. **Delete chat**: Click 🗑️ on any session to delete it
6. **New chat**: Click "+" button or "New Chat" in modal

## Database Migration
The migration runs automatically on server startup:
- Creates `chat_sessions` table if not exists
- Adds `session_id` column to `chatbot_messages` if not exists
- Existing messages without session_id remain in database

## Benefits
✅ Users can organize conversations by topic/date
✅ Easy to reference past discussions
✅ Clean session separation for better context
✅ Delete unwanted sessions to declutter
✅ Smooth, intuitive UI
✅ Backward compatible with legacy messages
✅ Fast lookups with proper indexing

## API Examples

**Create new session:**
```json
POST /api/chatbot/sessions
{
  "userId": 1,
  "role": "admin",
  "title": "Water Quality Discussion"
}
// Returns: { ok: true, sessionId: 5 }
```

**Get all sessions:**
```
GET /api/chatbot/sessions?userId=1&role=admin
// Returns: { ok: true, sessions: [...] }
```

**Get session messages:**
```
GET /api/chatbot/sessions/5/messages?userId=1&role=admin
// Returns: { ok: true, messages: [...] }
```

**Save message to session:**
```json
POST /api/chatbot/messages
{
  "userId": 1,
  "role": "admin",
  "sessionId": 5,
  "type": "user",
  "content": "How do I lower pH?",
  "link": null
}
```

## Testing Checklist
- [ ] Open chatbot → should create session automatically
- [ ] Send messages → should be saved to current session
- [ ] Click history button → modal should open
- [ ] Click past chat → should load that session's messages
- [ ] Delete session → should remove from list and DB
- [ ] Create new chat → should create new session
- [ ] Reload page → sessions should persist (loaded from DB)
- [ ] Multiple users → sessions should be isolated per user
