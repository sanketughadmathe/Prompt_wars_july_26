import { useState } from 'react'
import { useAuth } from './context/AuthContext'
import LoginPage    from './components/Auth/LoginPage'
import Onboarding   from './components/Auth/Onboarding'
import Dashboard    from './components/Dashboard'
import Journal      from './components/Journal'
import ChatCompanion from './components/ChatCompanion'
import BreathingPacer from './components/BreathingPacer'
import Loader from './components/shared/Loader'
import OfflineBanner from './components/shared/OfflineBanner'

const NAV_ITEMS = [
  { view: 'dashboard', label: 'Dashboard', emoji: '🏠' },
  { view: 'journal',   label: 'Journal',   emoji: '📓' },
  { view: 'chat',      label: 'Chat',      emoji: '💬' },
  { view: 'breathing', label: 'Breathe',   emoji: '🌬️' },
]

export default function App() {
  const { user, profile, loading, signOut } = useAuth()
  const [view, setView] = useState('dashboard')

  // Loading state
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader label="Starting Aura…" />
      </div>
    )
  }

  // Not authenticated
  if (!user) return <LoginPage />

  // Authenticated but no profile yet
  if (!profile) return <Onboarding />

  // Authenticated + profile → main app
  return (
    <div className="app-shell">

      <OfflineBanner />

      {/* Top Nav */}
      <header className="app-nav glass-card" role="banner">
        {/* Logo */}
        <div className="nav-logo" aria-label="Aura">
          <svg width="28" height="28" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <circle cx="24" cy="24" r="20" fill="rgba(99,102,241,0.15)" stroke="#6366F1" strokeWidth="1.5"/>
            <circle cx="24" cy="24" r="10" fill="rgba(99,102,241,0.25)" stroke="#818CF8" strokeWidth="1"/>
            <circle cx="24" cy="24" r="4" fill="#6366F1"/>
          </svg>
          <span className="nav-logo-text gradient-text">Aura</span>
        </div>

        {/* Nav links */}
        <nav className="nav-links" role="navigation" aria-label="Main navigation">
          {NAV_ITEMS.map(item => (
            <button
              key={item.view}
              id={`nav-${item.view}`}
              className={`nav-link ${view === item.view ? 'nav-link--active' : ''}`}
              onClick={() => setView(item.view)}
              aria-current={view === item.view ? 'page' : undefined}
              aria-label={item.label}
            >
              <span className="nav-emoji" aria-hidden="true">{item.emoji}</span>
              <span className="nav-label">{item.label}</span>
            </button>
          ))}
        </nav>

        {/* User + Sign out */}
        <div className="nav-user">
          <span className="nav-username" aria-label={`Signed in as ${profile.name}`}>
            {profile.name.split(' ')[0]}
          </span>
          <button
            id="sign-out-btn"
            className="btn-ghost nav-signout"
            onClick={signOut}
            aria-label="Sign out of Aura"
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="app-main" role="main" id="main-content">
        {view === 'dashboard' && <Dashboard onNavigate={setView} />}
        {view === 'journal'   && <Journal />}
        {view === 'chat'      && <ChatCompanion />}
        {view === 'breathing' && <BreathingPacer />}
        {view === 'onboarding' && <Onboarding onNavigate={setView} />}
      </main>

      <style>{`
        .app-shell {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }

        .app-nav {
          position: sticky;
          top: 0;
          z-index: var(--z-nav);
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 12px 24px;
          border-radius: 0;
          border-top: none;
          border-left: none;
          border-right: none;
          border-bottom: 1px solid var(--border-glass);
          backdrop-filter: var(--glass-blur);
          -webkit-backdrop-filter: var(--glass-blur);
          background: rgba(10,14,26,0.85);
        }

        .nav-logo {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }
        .nav-logo-text {
          font-size: var(--font-size-lg);
          font-weight: 800;
        }

        .nav-links {
          display: flex;
          gap: 4px;
          flex: 1;
          justify-content: center;
        }

        .nav-link {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 16px;
          border-radius: var(--radius-card);
          background: transparent;
          border: 1px solid transparent;
          color: var(--text-secondary);
          font-size: var(--font-size-sm);
          font-weight: 500;
          cursor: pointer;
          transition: all var(--transition-fast);
          font-family: var(--font-sans);
        }
        .nav-link:hover {
          background: var(--bg-glass);
          color: var(--text-primary);
        }
        .nav-link--active {
          background: var(--accent-ai-bg) !important;
          border-color: rgba(99,102,241,0.3) !important;
          color: var(--accent-ai) !important;
          font-weight: 600;
        }
        .nav-emoji { font-size: 1rem; }

        .nav-user {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }
        .nav-username {
          font-size: var(--font-size-sm);
          color: var(--text-secondary);
          font-weight: 500;
        }
        .nav-signout {
          padding: 6px 14px;
          font-size: var(--font-size-xs);
        }

        .app-main {
          flex: 1;
          overflow-y: auto;
        }

        /* Mobile nav */
        @media (max-width: 600px) {
          .app-nav { flex-wrap: wrap; gap: 8px; }
          .nav-label { display: none; }
          .nav-link { padding: 8px 12px; }
          .nav-username { display: none; }
        }
      `}</style>
    </div>
  )
}
