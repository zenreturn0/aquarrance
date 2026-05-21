const { useState, useEffect, useRef } = React;

const Aquabot = ({ user, isOpen, onClose }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState(null);
  const messagesEndRef = useRef(null);

  const topics = [
    { icon: '🔧', label: 'Setting up fishtanks' },
    { icon: '✅', label: "Do's and Don'ts" },
    { icon: '⚠️', label: 'Common problems' },
    { icon: '💧', label: 'Water Quality' },
    { icon: '🧹', label: 'Maintenance' }
  ];

  useEffect(() => {
    if (isOpen && user && !sessionId) {
      createSession();
      loadSessions();
    }
  }, [isOpen, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadSessions = async () => {
    try {
      const res = await fetch(`/api/chatbot/sessions?userId=${user.id}&role=${user.role}`);
      const data = await res.json();
      if (data.ok) {
        setSessions(data.sessions || []);
      }
    } catch (err) {
      console.error('Error loading sessions:', err);
    }
  };

  const createSession = async () => {
    try {
      const res = await fetch('/api/chatbot/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          role: user.role,
          title: `Chat - ${new Date().toLocaleDateString()}`
        })
      });
      const data = await res.json();
      if (data.ok) {
        setSessionId(data.sessionId);
        setMessages([]);
        loadSessions();
      }
    } catch (err) {
      console.error('Error creating session:', err);
    }
  };

  const loadSession = async (sid) => {
    try {
      const res = await fetch(`/api/chatbot/sessions/${sid}/messages?userId=${user.id}&role=${user.role}`);
      const data = await res.json();
      if (data.ok) {
        setSessionId(sid);
        setMessages(data.messages || []);
        setShowHistory(false);
      }
    } catch (err) {
      console.error('Error loading session:', err);
    }
  };

  const sendMessage = async (text) => {
    if (!text.trim()) return;

    const userMessage = { type: 'user', content: text, timestamp: new Date() };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      // Save user message
      if (sessionId) {
        await fetch('/api/chatbot/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: user.id,
            role: user.role,
            type: 'user',
            content: text,
            sessionId
          })
        });
      }

      // Get bot response
      const res = await fetch('/api/chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          conversationHistory: messages.map(m => ({
            role: m.type === 'user' ? 'user' : 'assistant',
            content: m.content
          }))
        })
      });

      const data = await res.json();
      
      if (data.ok) {
        const botMessage = {
          type: 'bot',
          content: data.message || data.response || 'Unable to get response',
          link: data.link || null,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMessage]);

        // Save bot message
        if (sessionId) {
          await fetch('/api/chatbot/messages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId: user.id,
              role: user.role,
              type: 'bot',
              content: botMessage.content,
              link: botMessage.link,
              sessionId
            })
          });
        }
      } else {
        setMessages(prev => [...prev, {
          type: 'bot',
          content: data.message || 'Sorry, I encountered an error. Please try again.',
          timestamp: new Date()
        }]);
      }
    } catch (err) {
      console.error('Error sending message:', err);
      setMessages(prev => [...prev, {
        type: 'bot',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleTopicClick = (topic) => {
    sendMessage(topic.label);
  };

  const handleNewChat = () => {
    createSession();
  };

  const deleteSession = async (sessionIdToDelete, e) => {
    e.stopPropagation(); // Prevent triggering loadSession
    setSessionToDelete(sessionIdToDelete);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    try {
      const res = await fetch(`/api/chatbot/sessions/${sessionToDelete}?userId=${user.id}&role=${user.role}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.ok) {
        loadSessions();
        // If deleting current session, start a new one
        if (sessionToDelete === sessionId) {
          createSession();
        }
      }
    } catch (err) {
      console.error('Error deleting session:', err);
      alert('Failed to delete chat');
    } finally {
      setShowDeleteConfirm(false);
      setSessionToDelete(null);
    }
  };

  const cancelDelete = () => {
    setShowDeleteConfirm(false);
    setSessionToDelete(null);
  };

  if (!isOpen) return null;

  return (
    <div className="aquabot-window" style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerContent}>
          <span style={styles.icon}>⭐</span>
          <span style={styles.title}>AquaBot</span>
        </div>
        <div style={styles.headerActions}>
          <button style={styles.headerBtn} onClick={handleNewChat} title="New Chat">➕</button>
          <button style={styles.headerBtn} onClick={() => setShowHistory(!showHistory)} title="History">📋</button>
          <button style={styles.headerBtn} onClick={onClose} title="Close">❌</button>
        </div>
      </div>

      <div style={styles.mainContent}>
        {/* Chat History Sidebar */}
        {showHistory && (
          <div style={styles.historySidebar}>
            <h3 style={styles.historyTitle}>Chat History</h3>
            <div style={styles.sessionsList}>
              {sessions.length === 0 ? (
                <p style={styles.noSessions}>No chat history</p>
              ) : (
                sessions.map(session => (
                  <div
                    key={session.id}
                    style={styles.sessionItem}
                  >
                    <div 
                      style={styles.sessionContent}
                      onClick={() => loadSession(session.id)}
                    >
                      <div style={styles.sessionTitle}>{session.title}</div>
                      <div style={styles.sessionDate}>
                        {new Date(session.updatedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <button
                      style={styles.deleteBtn}
                      onClick={(e) => deleteSession(session.id, e)}
                      title="Delete chat"
                    >
                      🗑️
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Messages Area */}
        <div style={styles.messagesContainer}>
          {messages.length === 0 ? (
            <div style={styles.emptyState}>
              <h3 style={styles.emptyTitle}>What would you like to know about aquarium care?</h3>
              <div style={styles.topicsGrid}>
                {topics.map((topic, idx) => (
                  <button
                    key={idx}
                    style={styles.topicBtn}
                    onClick={() => handleTopicClick(topic)}
                  >
                    <span>{topic.icon}</span>
                    <span>{topic.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg, idx) => (
                <div key={idx} style={msg.type === 'user' ? styles.userMsgRow : styles.botMsgRow}>
                  <div style={msg.type === 'user' ? styles.userMsg : styles.botMsg}>
                    {msg.content}
                    {msg.link && (
                      <div style={styles.linkContainer}>
                        <a 
                          href={msg.link} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          style={styles.link}
                        >
                          📖 Learn More →
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div style={styles.botMsgRow}>
                  <div style={styles.botMsg}>
                    <span style={styles.typing}>Thinking...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />

              {/* Always visible topics grid at the bottom */}
              <div style={styles.topicsGridBottom}>
                {topics.map((topic, idx) => (
                  <button
                    key={idx}
                    style={styles.topicBtnSmall}
                    onClick={() => handleTopicClick(topic)}
                    title={topic.label}
                  >
                    <span>{topic.icon}</span>
                    <span>{topic.label}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Input Area */}
      <div style={styles.inputContainer}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && !loading && sendMessage(input)}
          placeholder="Type your message..."
          style={styles.input}
          disabled={loading}
        />
        <button
          onClick={() => sendMessage(input)}
          style={{...styles.sendBtn, opacity: loading ? 0.6 : 1}}
          disabled={loading}
        >
          Send
        </button>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <h3 style={styles.modalTitle}>Delete Chat?</h3>
            <p style={styles.modalMessage}>Are you sure you want to delete this chat? This action cannot be undone.</p>
            <div style={styles.modalButtons}>
              <button
                style={styles.modalBtnCancel}
                onClick={cancelDelete}
              >
                Cancel
              </button>
              <button
                style={styles.modalBtnDelete}
                onClick={confirmDelete}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    width: '380px',
    height: '600px',
    backgroundColor: '#f5f7fa',
    borderRadius: '12px',
    boxShadow: '0 5px 40px rgba(0, 0, 0, 0.16)',
    display: 'flex',
    flexDirection: 'column',
    fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    zIndex: 10000
  },
  mainContent: {
    flex: 1,
    display: 'flex',
    overflow: 'hidden'
  },
  historySidebar: {
    width: '140px',
    borderRight: '1px solid #e5e7eb',
    backgroundColor: '#f9fafb',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column'
  },
  historyTitle: {
    fontSize: '12px',
    fontWeight: '600',
    padding: '12px 10px 8px',
    margin: 0,
    color: '#555',
    borderBottom: '1px solid #e5e7eb'
  },
  sessionsList: {
    flex: 1,
    overflow: 'auto'
  },
  noSessions: {
    fontSize: '11px',
    color: '#999',
    padding: '12px 10px',
    margin: 0,
    textAlign: 'center'
  },
  sessionItem: {
    padding: '10px',
    borderBottom: '1px solid #e5e7eb',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    transition: 'background-color 0.2s',
    fontSize: '12px',
    ':hover': {
      backgroundColor: '#e8f0f7'
    }
  },
  sessionContent: {
    flex: 1,
    cursor: 'pointer',
    overflow: 'hidden'
  },
  deleteBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '14px',
    padding: '4px',
    borderRadius: '4px',
    transition: 'background-color 0.2s',
    opacity: 0.6,
    ':hover': {
      backgroundColor: '#ffcccc',
      opacity: 1
    }
  },
  sessionTitle: {
    fontWeight: '500',
    color: '#333',
    marginBottom: '4px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },
  sessionDate: {
    fontSize: '10px',
    color: '#999'
  },
  header: {
    backgroundColor: '#0a57b8',
    color: 'white',
    padding: '16px',
    borderRadius: '12px 12px 0 0',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontWeight: 600
  },
  headerContent: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  icon: {
    fontSize: '20px'
  },
  title: {
    fontSize: '16px',
    fontWeight: '600'
  },
  headerActions: {
    display: 'flex',
    gap: '8px'
  },
  headerBtn: {
    background: 'none',
    border: 'none',
    color: 'white',
    cursor: 'pointer',
    fontSize: '18px',
    padding: '4px 8px',
    borderRadius: '4px',
    transition: 'background-color 0.2s',
    ':hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' }
  },
  messagesContainer: {
    flex: 1,
    overflowY: 'auto',
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    backgroundColor: '#fff'
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    textAlign: 'center',
    gap: '16px'
  },
  emptyTitle: {
    fontSize: '14px',
    color: '#333',
    margin: 0,
    fontWeight: '500'
  },
  topicsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: '8px',
    width: '100%'
  },
  topicBtn: {
    padding: '12px 16px',
    backgroundColor: '#cfe4f3',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '500',
    color: '#0a57b8',
    transition: 'all 0.2s',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    ':hover': {
      backgroundColor: '#b8d5e8',
      transform: 'translateY(-1px)'
    }
  },
  topicsGridBottom: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: '8px',
    padding: '12px 0 0 0',
    borderTop: '1px solid #e5e7eb',
    marginTop: '12px'
  },
  topicBtnSmall: {
    padding: '12px 16px',
    backgroundColor: '#cfe4f3',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '500',
    color: '#0a57b8',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    transition: 'all 0.2s',
    ':hover': {
      backgroundColor: '#b8d5e8',
      transform: 'translateY(-1px)'
    }
  },
  userMsgRow: {
    display: 'flex',
    justifyContent: 'flex-end',
    marginBottom: '16px'
  },
  botMsgRow: {
    display: 'flex',
    justifyContent: 'flex-start',
    marginBottom: '16px'
  },
  userMsg: {
    backgroundColor: '#0a57b8',
    color: 'white',
    padding: '12px 16px',
    borderRadius: '12px',
    maxWidth: '70%',
    wordWrap: 'break-word',
    fontSize: '13px',
    lineHeight: '1.6'
  },
  botMsg: {
    backgroundColor: '#e8f0f7',
    color: '#222',
    padding: '14px 16px',
    borderRadius: '12px',
    maxWidth: '85%',
    wordWrap: 'break-word',
    fontSize: '13px',
    lineHeight: '1.9',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    fontFamily: 'Monaco, Menlo, Ubuntu Mono, monospace'
  },
  linkContainer: {
    marginTop: '10px',
    paddingTop: '8px',
    borderTop: '1px solid rgba(10, 87, 184, 0.2)'
  },
  link: {
    color: '#0a57b8',
    textDecoration: 'none',
    fontSize: '12px',
    fontWeight: '600',
    display: 'inline-block',
    transition: 'color 0.2s',
    ':hover': {
      color: '#084ca3'
    }
  },
  typing: {
    fontStyle: 'italic',
    color: '#666'
  },
  inputContainer: {
    display: 'flex',
    gap: '8px',
    padding: '16px',
    backgroundColor: '#f9fafb',
    borderTop: '1px solid #e5e7eb'
  },
  input: {
    flex: 1,
    padding: '10px 14px',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    fontSize: '13px',
    fontFamily: 'inherit',
    outline: 'none',
    ':focus': {
      borderColor: '#0a57b8',
      boxShadow: '0 0 0 3px rgba(10, 87, 184, 0.1)'
    }
  },
  sendBtn: {
    padding: '10px 20px',
    backgroundColor: '#0a57b8',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '600',
    transition: 'background-color 0.2s',
    ':hover': {
      backgroundColor: '#084ca3'
    }
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10001
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '24px',
    maxWidth: '320px',
    boxShadow: '0 10px 40px rgba(0, 0, 0, 0.2)',
    textAlign: 'center'
  },
  modalTitle: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#333',
    margin: '0 0 12px 0'
  },
  modalMessage: {
    fontSize: '13px',
    color: '#666',
    margin: '0 0 20px 0',
    lineHeight: '1.5'
  },
  modalButtons: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'center'
  },
  modalBtnCancel: {
    padding: '10px 20px',
    backgroundColor: '#e5e7eb',
    color: '#333',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '600',
    transition: 'background-color 0.2s'
  },
  modalBtnDelete: {
    padding: '10px 20px',
    backgroundColor: '#ef4444',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '600',
    transition: 'background-color 0.2s'
  }
};
