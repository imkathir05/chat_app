import { useState, useEffect, useRef, useCallback } from 'react';
import './index.css';
import api from './api';

// ─── Auth Context ────────────────────────────────────────────────────────────
function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ phone_number: '', name: '', avatar: '😊', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const avatars = ['😊', '🦊', '🐱', '🐸', '🎭', '🦁', '🐺', '🤖', '👾', '🦋'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login/' : '/auth/register/';
      const payload = mode === 'login'
        ? { phone_number: form.phone_number, password: form.password }
        : form;
      const { data } = await api.post(endpoint, payload);
      localStorage.setItem('access_token', data.access);
      localStorage.setItem('refresh_token', data.refresh);
      onLogin(data.user, data.access);
    } catch (err) {
      const msg = err.response?.data;
      if (typeof msg === 'object') {
        setError(Object.values(msg).flat().join(' '));
      } else {
        setError('Something went wrong. Try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1>{mode === 'login' ? '👋 Welcome Back' : '✨ Join ChatApp'}</h1>
        <p className="subtitle">
          {mode === 'login' ? 'Sign in to continue chatting' : 'Create your account in seconds'}
        </p>
        {error && <div className="error-msg">{error}</div>}
        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <div className="input-group">
                <label>Your Name</label>
                <input
                  type="text"
                  placeholder="Alice Johnson"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="input-group">
                <label>Avatar</label>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                  {avatars.map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setForm({ ...form, avatar: a })}
                      style={{
                        background: form.avatar === a ? 'rgba(124,108,240,0.3)' : 'rgba(255,255,255,0.05)',
                        border: form.avatar === a ? '2px solid #7c6cf0' : '2px solid transparent',
                        borderRadius: '8px', fontSize: '1.5rem', padding: '0.3rem 0.5rem',
                        cursor: 'pointer', transition: 'all 0.15s'
                      }}
                    >{a}</button>
                  ))}
                </div>
              </div>
            </>
          )}
          <div className="input-group">
            <label>📱 Mobile Number</label>
            <input
              type="tel"
              placeholder="e.g. 9876543210"
              value={form.phone_number}
              onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
              required
            />
          </div>
          <div className="input-group">
            <label>🔑 Password</label>
            <input
              type="password"
              placeholder="Min 6 characters"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? <span className="spinner" /> : (mode === 'login' ? 'Sign In' : 'Create Account')}
          </button>
        </form>
        <div className="auth-switch">
          {mode === 'login' ? (
            <>Don't have an account? <button onClick={() => { setMode('register'); setError(''); }}>Sign Up</button></>
          ) : (
            <>Already have an account? <button onClick={() => { setMode('login'); setError(''); }}>Sign In</button></>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── New Chat Modal ──────────────────────────────────────────────────────────
function NewChatModal({ onClose, onStartChat }) {
  const [phone, setPhone] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setSearching(true);
    try {
      const { data } = await api.get(`/auth/search/?phone=${encodeURIComponent(phone.trim())}`);
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.error || 'User not found with this number.');
    } finally {
      setSearching(false);
    }
  };

  const handleAdd = async () => {
    setAdding(true);
    try {
      const { data } = await api.post('/chat/conversations/start/', { phone_number: result.phone_number });
      onStartChat(data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to start conversation.');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h2>💬 Start New Chat</h2>
        <p>Enter a mobile number to find and add a contact</p>

        <form onSubmit={handleSearch}>
          <div className="input-group">
            <label>📱 Mobile Number</label>
            <input
              id="new-chat-phone-input"
              type="tel"
              placeholder="e.g. 9876543210"
              value={phone}
              onChange={(e) => { setPhone(e.target.value); setResult(null); setError(''); }}
              required
              autoFocus
            />
          </div>
          {error && <div className="error-msg">{error}</div>}
          <button type="submit" className="btn-primary" disabled={searching || !phone}>
            {searching ? <span className="spinner" /> : '🔍 Search User'}
          </button>
        </form>

        {result && (
          <div className="search-result" id="search-result-card">
            <div className="search-result-avatar">{result.avatar || '😊'}</div>
            <div className="search-result-info">
              <div className="search-result-name">{result.name || 'User'}</div>
              <div className="search-result-phone">📱 {result.phone_number}</div>
            </div>
            <button className="btn-success" id="add-to-chat-btn" onClick={handleAdd} disabled={adding}>
              {adding ? <span className="spinner" /> : '➕ Add to Chat'}
            </button>
          </div>
        )}

        <div className="modal-actions">
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ─── Message Bubble ──────────────────────────────────────────────────────────
function MessageBubble({ msg, currentUserId }) {
  const isSent = msg.sender?.id === currentUserId || msg.sender_id === currentUserId;
  const time = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className={`msg-row ${isSent ? 'sent' : 'received'}`}>
      <div className="msg-bubble">
        <div className="msg-content">{msg.content}</div>
        <div className="msg-time">{time}</div>
      </div>
    </div>
  );
}

// ─── Chat Window ─────────────────────────────────────────────────────────────
function ChatWindow({ conversation, currentUser, onBack }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [wsReady, setWsReady] = useState(false);
  const [typingUser, setTypingUser] = useState(null);
  const wsRef = useRef(null);
  const messagesEndRef = useRef(null);
  const typingTimerRef = useRef(null);

  const otherUser = conversation.other_user;

  // Load message history
  useEffect(() => {
    api.get(`/chat/conversations/${conversation.id}/messages/`)
      .then(({ data }) => setMessages(data))
      .catch(console.error);
  }, [conversation.id]);

  // WebSocket connection
  useEffect(() => {
    const token = localStorage.getItem('access_token');
    const ws = new WebSocket(`ws://localhost:8000/ws/chat/${conversation.id}/?token=${token}`);
    wsRef.current = ws;

    ws.onopen = () => setWsReady(true);
    ws.onclose = () => setWsReady(false);

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'message') {
        setMessages((prev) => [...prev, {
          id: data.id,
          content: data.content,
          sender_id: data.sender_id,
          sender: { id: data.sender_id, name: data.sender_name, avatar: data.sender_avatar },
          timestamp: data.timestamp,
        }]);
      } else if (data.type === 'typing') {
        setTypingUser(data.is_typing ? data.sender_name : null);
      }
    };

    return () => ws.close();
  }, [conversation.id]);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUser]);

  const sendMessage = () => {
    const content = input.trim();
    if (!content || !wsReady) return;
    wsRef.current.send(JSON.stringify({ type: 'message', content }));
    setInput('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    } else {
      // Send typing indicator
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'typing', is_typing: true }));
        clearTimeout(typingTimerRef.current);
        typingTimerRef.current = setTimeout(() => {
          wsRef.current?.send(JSON.stringify({ type: 'typing', is_typing: false }));
        }, 2000);
      }
    }
  };

  return (
    <>
      <div className="chat-header">
        <div className="chat-header-user">
          <button className="icon-btn mobile-back-btn" onClick={onBack} title="Back">⬅️</button>
          <div className="conv-avatar" style={{ width: 42, height: 42 }}>
            {otherUser?.avatar || '😊'}
            {otherUser?.is_online && <div className="online-dot" />}
          </div>
          <div>
            <div className="chat-header-name">{otherUser?.name || otherUser?.phone_number || 'Chat'}</div>
            <div className={`chat-header-status ${otherUser?.is_online ? 'online' : ''}`}>
              {otherUser?.is_online ? '🟢 Online' : `📱 ${otherUser?.phone_number}`}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '1rem' }}>
          {!wsReady && <span title="Connecting...">🔄</span>}
          {wsReady && <span title="Connected" style={{ color: 'var(--success)' }}>🟢</span>}
        </div>
      </div>

      <div className="chat-messages" id="chat-messages-area">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} msg={msg} currentUserId={currentUser.id} />
        ))}
        {typingUser && (
          <div className="typing-indicator">
            <div className="typing-dots">
              <span /><span /><span />
            </div>
            <span>{typingUser} is typing…</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-area">
        <textarea
          id="message-input"
          rows={1}
          placeholder="Type a message… (Enter to send)"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button className="send-btn" id="send-btn" onClick={sendMessage} disabled={!input.trim() || !wsReady}>
          ➤
        </button>
      </div>
    </>
  );
}

// ─── Sidebar ─────────────────────────────────────────────────────────────────
function Sidebar({ currentUser, conversations, activeConvId, onSelectConv, onNewChat, onLogout }) {
  const [search, setSearch] = useState('');

  const filtered = conversations.filter((conv) => {
    const other = conv.other_user;
    const name = other?.name || other?.phone_number || '';
    return name.toLowerCase().includes(search.toLowerCase());
  });

  const formatTime = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-header-top">
          <div className="user-info">
            <div className="user-avatar-sm">{currentUser.avatar || '😊'}</div>
            <div>
              <div className="user-name-sm">{currentUser.name || 'You'}</div>
              <div className="user-phone-sm">📱 {currentUser.phone_number}</div>
            </div>
          </div>
          <div className="sidebar-actions">
            <button className="icon-btn" id="new-chat-btn" title="New Chat" onClick={onNewChat}>✏️</button>
            <button className="icon-btn danger" id="logout-btn" title="Logout" onClick={onLogout}>🚪</button>
          </div>
        </div>
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search chats…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="conv-list">
        {filtered.length === 0 ? (
          <div className="empty-convs">
            <span>💬</span>
            <div>{search ? 'No matching chats' : 'No conversations yet'}</div>
            {!search && <div style={{ fontSize: '0.8rem' }}>Tap ✏️ to start a new chat</div>}
          </div>
        ) : (
          filtered.map((conv) => {
            const other = conv.other_user;
            const lastMsg = conv.last_message;
            return (
              <div
                key={conv.id}
                className={`conv-item ${conv.id === activeConvId ? 'active' : ''}`}
                onClick={() => onSelectConv(conv)}
              >
                <div className="conv-avatar">
                  {other?.avatar || '😊'}
                  {other?.is_online && <div className="online-dot" />}
                </div>
                <div className="conv-info">
                  <div className="conv-top">
                    <span className="conv-name">{other?.name || other?.phone_number || 'Unknown'}</span>
                    <span className="conv-time">{formatTime(lastMsg?.timestamp)}</span>
                  </div>
                  <div className="conv-bottom">
                    <span className="conv-preview">
                      {lastMsg?.content || `📱 ${other?.phone_number}`}
                    </span>
                    {conv.unread_count > 0 && (
                      <span className="unread-badge">{conv.unread_count}</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const u = localStorage.getItem('user');
    return u ? JSON.parse(u) : null;
  });
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [showNewChat, setShowNewChat] = useState(false);

  const loadConversations = useCallback(async () => {
    try {
      const { data } = await api.get('/chat/conversations/');
      setConversations(data);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadConversations();
      const interval = setInterval(loadConversations, 8000);
      return () => clearInterval(interval);
    }
  }, [currentUser, loadConversations]);

  const handleLogin = (user, token) => {
    localStorage.setItem('user', JSON.stringify(user));
    setCurrentUser(user);
  };

  const handleLogout = () => {
    localStorage.clear();
    setCurrentUser(null);
    setConversations([]);
    setActiveConv(null);
  };

  const handleStartChat = (conv) => {
    setConversations((prev) => {
      const exists = prev.find((c) => c.id === conv.id);
      if (exists) return prev;
      return [conv, ...prev];
    });
    setActiveConv(conv);
    loadConversations();
  };

  if (!currentUser) {
    return <AuthScreen onLogin={handleLogin} />;
  }

  return (
    <div className={`chat-app ${activeConv ? 'has-active-chat' : ''}`}>
      <Sidebar
        currentUser={currentUser}
        conversations={conversations}
        activeConvId={activeConv?.id}
        onSelectConv={(conv) => setActiveConv(conv)}
        onNewChat={() => setShowNewChat(true)}
        onLogout={handleLogout}
      />

      <div className="chat-main">
        {activeConv ? (
          <ChatWindow
            key={activeConv.id}
            conversation={activeConv}
            currentUser={currentUser}
            onBack={() => setActiveConv(null)}
          />
        ) : (
          <div className="welcome-screen">
            <div className="icon">💬</div>
            <h2>Welcome, {currentUser.name || 'User'}!</h2>
            <p>Select a conversation or start a new one</p>
            <button
              className="btn-primary"
              id="welcome-new-chat-btn"
              style={{ marginTop: '1rem', width: 'auto', padding: '0.75rem 2rem' }}
              onClick={() => setShowNewChat(true)}
            >
              ✏️ Start New Chat
            </button>
          </div>
        )}
      </div>

      {showNewChat && (
        <NewChatModal
          onClose={() => setShowNewChat(false)}
          onStartChat={handleStartChat}
        />
      )}
    </div>
  );
}
