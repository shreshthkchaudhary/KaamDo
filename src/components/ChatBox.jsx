import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { getRoomMessages, sendChatMessage } from '../api';
import { useAuth } from '../context/AuthContext';

export default function ChatBox({ roomId, title, subtitle, heightClass = 'h-[420px]' }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!roomId || !user) return;
    let active = true;
    setLoading(true);
    setError('');

    getRoomMessages(roomId)
      .then((res) => {
        if (active) setMessages(res.data.messages || []);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.error || 'Could not load chat history');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const SOCKET_URL = import.meta.env.VITE_API_URL
      ? import.meta.env.VITE_API_URL.replace('/api', '')
      : '/';
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socket.emit('join_chat', { room_id: roomId });

    socket.on('new_message', (msg) => {
      if (!active || msg.room_id !== roomId) return;
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
    });

    return () => {
      active = false;
      socket.emit('leave_chat', { room_id: roomId });
      socket.disconnect();
    };
  }, [roomId, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setError('');
    try {
      const res = await sendChatMessage({ room_id: roomId, content: trimmed });
      const saved = res.data.message;
      setMessages((prev) => (prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]));
      setText('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const formatTime = (ts) => {
    if (!ts) return '';
    try {
      const d = new Date(ts);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return (
    <div className={`glass-card flex flex-col overflow-hidden ${heightClass}`}>
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-cream-dark bg-white/70 flex items-center justify-between">
        <div>
          <h3 className="font-bold font-[Syne] text-dark flex items-center gap-2">
            <span>💬</span>
            <span>{title || 'Chatroom'}</span>
          </h3>
          {subtitle && <p className="text-xs text-text-muted mt-0.5">{subtitle}</p>}
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success bg-success/10 px-2.5 py-1 rounded-full">
          <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
          Live
        </span>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-cream/30">
        {loading ? (
          <div className="text-center py-8 text-sm text-text-muted">Loading messages...</div>
        ) : error ? (
          <div className="text-center py-8 text-sm text-danger">{error}</div>
        ) : messages.length === 0 ? (
          <div className="text-center py-10 text-text-muted">
            <p className="text-3xl mb-2">👋</p>
            <p className="text-sm font-medium">No messages yet. Say hello to start the conversation!</p>
          </div>
        ) : (
          messages.map((m) => {
            const isMine = user && m.sender_id === user.id;
            return (
              <div
                key={m.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1.5 mb-1 px-1">
                  <span className="text-xs font-semibold text-dark">
                    {isMine ? 'You' : m.sender_name}
                  </span>
                  {!isMine && m.sender_role && (
                    <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-primary-50 text-primary">
                      {m.sender_role}
                    </span>
                  )}
                  <span className="text-[10px] text-text-muted">{formatTime(m.created_at)}</span>
                </div>
                <div
                  className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm break-words
                    ${isMine
                      ? 'bg-primary text-white rounded-br-sm'
                      : 'bg-white text-dark border border-cream-dark rounded-bl-sm'
                    }`}
                >
                  {m.content}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <form onSubmit={handleSend} className="p-3 border-t border-cream-dark bg-white/80 flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={1000}
          placeholder="Type a message..."
          className="flex-1 px-4 py-2.5 rounded-xl border border-cream-dark bg-cream/40 text-sm
                     focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          className="px-5 py-2.5 bg-primary text-white text-sm font-semibold rounded-xl
                     hover:bg-primary-light transition-all shadow-sm cursor-pointer disabled:opacity-50"
        >
          {sending ? '...' : 'Send'}
        </button>
      </form>
    </div>
  );
}
