import { useState, useEffect, useRef } from 'react'
import { supabase } from '../services/supabase'
import { chatWithAura } from '../services/gemini'
import { useAuth } from '../context/AuthContext'
import ErrorBanner from './shared/ErrorBanner'

const QUICK_ACTIONS = [
  { id: 'panic',    label: "I'm panicking about a mock test!",        emoji: '😰' },
  { id: 'break',    label: "Give me a 2-minute study break exercise",  emoji: '🌿' },
  { id: 'motivate', label: "Boost my motivation",                      emoji: '🔥' },
  { id: 'plan',     label: "Help me plan tonight's study session",     emoji: '📋' },
]

const STORAGE_KEY = (userId) => `aura_chat_${userId}`

export default function ChatCompanion() {
  const { user, profile } = useAuth()
  const [messages,   setMessages]   = useState([])
  const [input,      setInput]      = useState('')
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState(null)
  const [context,    setContext]    = useState(null)
  const messagesEndRef = useRef(null)
  const inputRef       = useRef(null)

  // Load chat from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY(user.id))
    if (stored) {
      try { setMessages(JSON.parse(stored)) } catch {}
    } else {
      // Welcome message
      setMessages([{
        id: Date.now(),
        sender: 'aura',
        text: `Hi ${profile.name}! 👋 I'm Aura, your wellness companion. I'm here whenever you need support, a study break, or just someone to talk to. How are you doing today?`,
        timestamp: new Date().toISOString(),
      }])
    }
  }, [user.id, profile.name])

  // Fetch latest journal context
  useEffect(() => {
    supabase
      .from('journals')
      .select('ai_summary, dominant_emotion, stress_level')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()
      .then(({ data }) => { if (data) setContext(data) })
  }, [user.id])

  // Persist to localStorage + batch save to Supabase on unmount
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY(user.id), JSON.stringify(messages))
  }, [messages, user.id])

  useEffect(() => {
    return () => {
      // Batch save to Supabase on unmount (best-effort)
      const stored = localStorage.getItem(STORAGE_KEY(user.id))
      if (!stored) return
      const msgs = JSON.parse(stored)
      const toSave = msgs.map(m => ({
        user_id:    user.id,
        message:    m.text,
        sender:     m.sender,
        created_at: m.timestamp,
      }))
      supabase.from('chats').upsert(toSave).catch(() => {})
    }
  }, [user.id])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage(text) {
    if (!text.trim() || loading) return
    setInput('')
    setError(null)

    const userMsg = {
      id: Date.now(), sender: 'user', text: text.trim(),
      timestamp: new Date().toISOString()
    }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)

    try {
      const { reply } = await chatWithAura({
        message: text.trim(),
        context: context
          ? `Student: ${profile.name}, Exam: ${profile.target_exam}. Latest mood: ${context.dominant_emotion}, Stress: ${context.stress_level}/10. Summary: ${context.ai_summary}`
          : `Student: ${profile.name}, Exam: ${profile.target_exam}.`,
        history: messages.slice(-6).map(m => ({ role: m.sender === 'user' ? 'user' : 'model', text: m.text })),
      })

      const auraMsg = {
        id: Date.now() + 1, sender: 'aura', text: reply,
        timestamp: new Date().toISOString()
      }
      setMessages(prev => [...prev, auraMsg])
    } catch (err) {
      setError(err.message || 'chat_error')
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input)
    }
  }

  function clearChat() {
    localStorage.removeItem(STORAGE_KEY(user.id))
    setMessages([{
      id: Date.now(), sender: 'aura',
      text: "Chat cleared. Fresh start — what's on your mind?",
      timestamp: new Date().toISOString(),
    }])
  }

  return (
    <div className="chat-page fade-in-up" aria-label="Chat with Aura">
      <div className="chat-layout">

        {/* Header */}
        <div className="chat-header glass-card">
          <div className="chat-avatar" aria-hidden="true">
            <div className="avatar-ring" />
            <span className="avatar-icon">✨</span>
          </div>
          <div className="chat-header-info">
            <h1 className="chat-title">Aura</h1>
            <span className="chat-status">
              <span className="status-dot" aria-hidden="true" />
              Always here for you
            </span>
          </div>
          <button className="btn-ghost chat-clear-btn" onClick={clearChat}
            aria-label="Clear chat history" style={{ fontSize: 'var(--font-size-xs)' }}>
            Clear
          </button>
        </div>

        {/* Quick Actions */}
        <div className="quick-chips-row" role="group" aria-label="Quick message options">
          {QUICK_ACTIONS.map(a => (
            <button
              key={a.id}
              className="quick-chip"
              onClick={() => sendMessage(a.label)}
              disabled={loading}
              aria-label={a.label}
            >
              <span aria-hidden="true">{a.emoji}</span>
              <span>{a.label}</span>
            </button>
          ))}
        </div>

        {/* Messages */}
        <div
          className="messages-container"
          role="log"
          aria-live="polite"
          aria-label="Conversation with Aura"
          aria-atomic="false"
        >
          {messages.map(msg => (
            <div
              key={msg.id}
              className={`message-row ${msg.sender === 'user' ? 'message-row--user' : 'message-row--aura'}`}
            >
              {msg.sender === 'aura' && (
                <div className="msg-avatar" aria-hidden="true">✨</div>
              )}
              <div className={`message-bubble ${msg.sender === 'user' ? 'bubble--user' : 'bubble--aura'}`}>
                {msg.text}
                <span className="msg-time">
                  {new Date(msg.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          ))}

          {loading && (
            <div className="message-row message-row--aura">
              <div className="msg-avatar" aria-hidden="true">✨</div>
              <div className="message-bubble bubble--aura bubble--typing" aria-label="Aura is typing">
                <span className="typing-dot" aria-hidden="true" />
                <span className="typing-dot" aria-hidden="true" />
                <span className="typing-dot" aria-hidden="true" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Error */}
        {error && <ErrorBanner error={error} onDismiss={() => setError(null)} />}

        {/* Input */}
        <div className="chat-input-row glass-card">
          <textarea
            ref={inputRef}
            className="chat-input"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message Aura… (Enter to send)"
            rows={1}
            aria-label="Message Aura"
            aria-required="true"
            disabled={loading}
          />
          <button
            className="btn-primary chat-send-btn"
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || loading}
            aria-label="Send message"
          >
            {loading
              ? <span className="btn-spinner-sm" aria-hidden="true" />
              : <span aria-hidden="true">↑</span>
            }
          </button>
        </div>
      </div>

      <style>{`
        .chat-page {
          max-width: 760px;
          margin: 0 auto;
          padding: 24px 24px 40px;
          height: calc(100vh - 80px);
          display: flex;
          flex-direction: column;
        }
        .chat-layout {
          display: flex;
          flex-direction: column;
          gap: 16px;
          height: 100%;
        }
        .chat-header {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 16px 20px;
          flex-shrink: 0;
        }
        .chat-avatar {
          position: relative;
          width: 44px; height: 44px;
          display: flex; align-items: center; justify-content: center;
        }
        .avatar-ring {
          position: absolute; inset: 0;
          border-radius: 50%;
          border: 2px solid var(--accent-ai);
          animation: pulseRing 2s ease-in-out infinite;
        }
        @keyframes pulseRing {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%       { opacity: 0.5; transform: scale(1.1); }
        }
        @media (prefers-reduced-motion: reduce) {
          .avatar-ring { animation: none; }
        }
        .avatar-icon { font-size: 1.25rem; position: relative; z-index: 1; }
        .chat-header-info { flex: 1; }
        .chat-title { font-size: var(--font-size-lg); font-weight: 700; }
        .chat-status {
          display: flex; align-items: center; gap: 6px;
          font-size: var(--font-size-xs); color: var(--accent-calm);
          font-weight: 500;
        }
        .status-dot {
          width: 7px; height: 7px; border-radius: 50%;
          background: var(--accent-calm);
          animation: blink 2s ease-in-out infinite;
        }
        @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
        .chat-clear-btn { padding: 6px 14px; }

        .quick-chips-row {
          display: flex; gap: 8px; flex-wrap: wrap; flex-shrink: 0;
        }
        .quick-chip {
          display: flex; align-items: center; gap: 6px;
          background: var(--bg-glass); border: 1px solid var(--border-glass);
          border-radius: var(--radius-pill); padding: 8px 14px;
          font-size: var(--font-size-xs); color: var(--text-secondary);
          cursor: pointer; transition: all var(--transition-fast);
          font-family: var(--font-sans); font-weight: 500;
          white-space: nowrap;
        }
        .quick-chip:hover:not(:disabled) {
          border-color: var(--accent-ai); color: var(--text-primary);
          background: var(--accent-ai-bg);
        }
        .quick-chip:disabled { opacity: 0.5; cursor: not-allowed; }

        .messages-container {
          flex: 1; overflow-y: auto; display: flex;
          flex-direction: column; gap: 16px; padding: 4px 2px;
          min-height: 0;
        }
        .message-row {
          display: flex; align-items: flex-end; gap: 10px;
          animation: fadeInUp 200ms ease forwards;
        }
        .message-row--user { flex-direction: row-reverse; }
        .msg-avatar {
          width: 28px; height: 28px; border-radius: 50%;
          background: var(--accent-ai-bg); border: 1px solid var(--accent-ai);
          display: flex; align-items: center; justify-content: center;
          font-size: 0.75rem; flex-shrink: 0;
        }
        .message-bubble {
          max-width: 72%; padding: 12px 16px;
          border-radius: var(--radius-card); font-size: var(--font-size-sm);
          line-height: 1.7; position: relative;
          display: flex; flex-direction: column; gap: 6px;
        }
        .bubble--aura {
          background: var(--bg-glass);
          border: 1px solid var(--border-glass);
          border-bottom-left-radius: 4px;
          color: var(--text-primary);
        }
        .bubble--user {
          background: var(--accent-ai-bg);
          border: 1px solid rgba(99,102,241,0.3);
          border-bottom-right-radius: 4px;
          color: var(--text-primary);
        }
        .msg-time {
          font-size: 10px; color: var(--text-muted);
          align-self: flex-end; margin-top: 2px;
        }
        .bubble--typing {
          display: flex; flex-direction: row; gap: 5px;
          align-items: center; padding: 16px;
        }
        .typing-dot {
          width: 7px; height: 7px; border-radius: 50%;
          background: var(--text-muted);
          animation: typingBounce 1.2s ease-in-out infinite;
        }
        .typing-dot:nth-child(2) { animation-delay: 0.2s; }
        .typing-dot:nth-child(3) { animation-delay: 0.4s; }
        @keyframes typingBounce {
          0%, 60%, 100% { transform: translateY(0); }
          30%           { transform: translateY(-6px); }
        }

        .chat-input-row {
          display: flex; align-items: flex-end; gap: 12px;
          padding: 14px 16px; flex-shrink: 0;
        }
        .chat-input {
          flex: 1; background: transparent; border: none;
          color: var(--text-primary); font-size: var(--font-size-base);
          resize: none; line-height: 1.5; max-height: 120px;
          outline: none; font-family: var(--font-sans);
        }
        .chat-input::placeholder { color: var(--text-muted); }
        .chat-send-btn {
          width: 40px; height: 40px; padding: 0;
          border-radius: 50%; justify-content: center;
          font-size: var(--font-size-lg); flex-shrink: 0;
        }
        .btn-spinner-sm {
          width: 16px; height: 16px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: #fff; border-radius: 50%;
          animation: spin 0.7s linear infinite;
          display: inline-block;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}
