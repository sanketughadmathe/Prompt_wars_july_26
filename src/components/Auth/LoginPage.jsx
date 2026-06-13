import { useState } from 'react'
import { supabase } from '../../services/supabase'

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState(null)

  async function handleGoogleLogin() {
    setLoading(true)
    setError(null)
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (err) {
      setError('Failed to sign in with Google. Please try again.')
      setLoading(false)
    }
  }

  return (
    <main className="login-page" aria-label="Aura — Sign in page">
      {/* Background orbs */}
      <div className="login-orb login-orb--1" aria-hidden="true" />
      <div className="login-orb login-orb--2" aria-hidden="true" />
      <div className="login-orb login-orb--3" aria-hidden="true" />

      <div className="login-card glass-card fade-in-up">
        {/* Logo */}
        <div className="login-logo" aria-hidden="true">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <circle cx="24" cy="24" r="20" fill="rgba(99,102,241,0.15)" stroke="#6366F1" strokeWidth="1.5"/>
            <circle cx="24" cy="24" r="10" fill="rgba(99,102,241,0.25)" stroke="#818CF8" strokeWidth="1"/>
            <circle cx="24" cy="24" r="4" fill="#6366F1"/>
          </svg>
        </div>

        <h1 className="login-title">
          Welcome to <span className="gradient-text">Aura</span>
        </h1>
        <p className="login-subtitle">
          Your AI-powered exam wellness companion.<br />
          Journal your stress. Understand your patterns. Thrive.
        </p>

        {/* Feature pills */}
        <div className="login-features" aria-label="Key features">
          <span className="feature-pill">🧠 AI Stress Analysis</span>
          <span className="feature-pill">💬 Empathetic Chat</span>
          <span className="feature-pill">🌬️ Breathing Pacer</span>
        </div>

        {/* Error banner */}
        {error && (
          <div className="login-error" role="alert" aria-live="assertive">
            {error}
          </div>
        )}

        {/* Sign in button */}
        <button
          id="google-signin-btn"
          className="btn-google"
          onClick={handleGoogleLogin}
          disabled={loading}
          aria-label="Sign in with Google"
          aria-busy={loading}
        >
          {loading ? (
            <>
              <span className="btn-spinner" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            <>
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continue with Google
            </>
          )}
        </button>

        <p className="login-disclaimer">
          By signing in, you agree to keep your journey private and secure.<br />
          Your journal data is encrypted and only visible to you.
        </p>
      </div>

      <style>{`
        .login-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          position: relative;
          overflow: hidden;
        }

        .login-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          opacity: 0.3;
          pointer-events: none;
        }
        .login-orb--1 {
          width: 500px; height: 500px;
          background: radial-gradient(circle, #6366F1, transparent);
          top: -200px; left: -200px;
          animation: orbFloat 8s ease-in-out infinite;
        }
        .login-orb--2 {
          width: 400px; height: 400px;
          background: radial-gradient(circle, #10B981, transparent);
          bottom: -150px; right: -150px;
          animation: orbFloat 10s ease-in-out infinite reverse;
        }
        .login-orb--3 {
          width: 300px; height: 300px;
          background: radial-gradient(circle, #F59E0B, transparent);
          top: 50%; left: 60%;
          animation: orbFloat 12s ease-in-out infinite;
        }
        @keyframes orbFloat {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50%       { transform: translate(20px, -20px) scale(1.05); }
        }
        @media (prefers-reduced-motion: reduce) {
          .login-orb { animation: none; }
        }

        .login-card {
          width: 100%;
          max-width: 440px;
          padding: 48px 40px;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 20px;
          position: relative;
          z-index: 1;
        }

        .login-logo { margin-bottom: 8px; }

        .login-title {
          font-size: var(--font-size-3xl);
          font-weight: 800;
          line-height: 1.1;
        }

        .login-subtitle {
          color: var(--text-secondary);
          font-size: var(--font-size-base);
          line-height: 1.7;
        }

        .login-features {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          justify-content: center;
          margin: 4px 0;
        }

        .feature-pill {
          background: var(--bg-glass);
          border: 1px solid var(--border-glass);
          border-radius: var(--radius-pill);
          padding: 6px 14px;
          font-size: var(--font-size-xs);
          color: var(--text-secondary);
          font-weight: 500;
        }

        .login-error {
          width: 100%;
          background: var(--accent-panic-bg);
          border: 1px solid var(--accent-panic);
          border-radius: var(--radius-sm);
          padding: 12px 16px;
          color: var(--accent-panic);
          font-size: var(--font-size-sm);
        }

        .btn-google {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          width: 100%;
          padding: 14px 24px;
          background: rgba(255,255,255,0.08);
          border: 1px solid rgba(255,255,255,0.15);
          border-radius: var(--radius-card);
          color: var(--text-primary);
          font-size: var(--font-size-base);
          font-weight: 600;
          transition: all var(--transition-base);
          font-family: var(--font-sans);
          cursor: pointer;
        }
        .btn-google:hover:not(:disabled) {
          background: rgba(255,255,255,0.12);
          border-color: rgba(255,255,255,0.25);
          transform: translateY(-1px);
          box-shadow: 0 4px 24px rgba(99,102,241,0.2);
        }
        .btn-google:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .btn-spinner {
          width: 18px; height: 18px;
          border: 2px solid rgba(255,255,255,0.2);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
          display: inline-block;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .login-disclaimer {
          color: var(--text-muted);
          font-size: var(--font-size-xs);
          line-height: 1.6;
        }
      `}</style>
    </main>
  )
}
