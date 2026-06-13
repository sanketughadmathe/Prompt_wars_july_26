export default function Loader({ label = 'Loading…' }) {
  return (
    <div className="loader-container" role="status" aria-live="polite" aria-label={label}>
      <div className="loader-ring" aria-hidden="true">
        <div className="loader-ring-inner" />
      </div>
      <span className="sr-only">{label}</span>
      <style>{`
        .loader-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          padding: 24px;
        }
        .loader-ring {
          width: 40px; height: 40px;
          border-radius: 50%;
          background: conic-gradient(var(--accent-ai), transparent);
          animation: spin 0.9s linear infinite;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .loader-ring-inner {
          width: 28px; height: 28px;
          border-radius: 50%;
          background: var(--bg-secondary);
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}
