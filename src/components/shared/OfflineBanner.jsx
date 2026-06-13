import { useEffect, useState } from 'react'

export default function OfflineBanner() {
  const [offline, setOffline] = useState(!navigator.onLine)
  const [wasOffline, setWasOffline] = useState(false)
  const [showBack, setShowBack] = useState(false)

  useEffect(() => {
    const goOffline = () => {
      setOffline(true)
      setWasOffline(true)
      setShowBack(false)
    }
    const goOnline = () => {
      setOffline(false)
      if (wasOffline) {
        setShowBack(true)
        setTimeout(() => setShowBack(false), 3000)
      }
    }

    window.addEventListener('offline', goOffline)
    window.addEventListener('online',  goOnline)
    return () => {
      window.removeEventListener('offline', goOffline)
      window.removeEventListener('online',  goOnline)
    }
  }, [wasOffline])

  if (!offline && !showBack) return null

  return (
    <div
      className={`offline-banner ${showBack ? 'offline-banner--back' : ''}`}
      role="status"
      aria-live="polite"
      aria-label={offline ? 'You are offline' : 'Back online'}
    >
      <span aria-hidden="true">{offline ? '📡' : '✅'}</span>
      <span className="offline-text">
        {offline
          ? 'You\'re offline — Saving locally, will sync when reconnected.'
          : 'Back online! Your data will sync shortly.'}
      </span>

      <style>{`
        .offline-banner {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: var(--z-modal);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 10px 20px;
          background: rgba(245, 158, 11, 0.95);
          color: #1a1000;
          font-size: var(--font-size-sm);
          font-weight: 600;
          font-family: var(--font-sans);
          backdrop-filter: var(--glass-blur);
          animation: slideDown 250ms ease forwards;
        }
        .offline-banner--back {
          background: rgba(16, 185, 129, 0.95);
          color: #001a0e;
          animation: slideDown 250ms ease forwards;
        }
        @keyframes slideDown {
          from { transform: translateY(-100%); opacity: 0; }
          to   { transform: translateY(0);    opacity: 1; }
        }
        @media (prefers-reduced-motion: reduce) {
          .offline-banner { animation: none; }
        }
        .offline-text { flex: 1; text-align: center; }
      `}</style>
    </div>
  )
}
