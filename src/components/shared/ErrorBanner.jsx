const ERROR_MESSAGES = {
  edge_function_error: "Aura is taking a moment — please try again shortly.",
  analysis_unavailable: "Aura couldn't analyze your entry right now. Try again in a few seconds.",
  auth_required: "Your session expired. Please refresh and sign in again.",
  chat_error: "Aura had trouble responding. Please try again.",
  default: "Something went wrong. Please try again.",
}

export default function ErrorBanner({ error, onDismiss }) {
  const message = ERROR_MESSAGES[error] || ERROR_MESSAGES.default

  return (
    <div className="error-banner" role="alert" aria-live="assertive">
      <span className="error-icon" aria-hidden="true">⚠️</span>
      <span className="error-message">{message}</span>
      {onDismiss && (
        <button
          className="error-dismiss"
          onClick={onDismiss}
          aria-label="Dismiss error"
        >
          ✕
        </button>
      )}
      <style>{`
        .error-banner {
          display: flex;
          align-items: center;
          gap: 10px;
          background: var(--accent-panic-bg);
          border: 1px solid rgba(239,68,68,0.3);
          border-radius: var(--radius-sm);
          padding: 12px 16px;
          font-size: var(--font-size-sm);
          color: #FCA5A5;
          width: 100%;
        }
        .error-icon { flex-shrink: 0; }
        .error-message { flex: 1; line-height: 1.5; }
        .error-dismiss {
          background: none;
          border: none;
          color: #FCA5A5;
          cursor: pointer;
          font-size: var(--font-size-sm);
          padding: 2px 6px;
          border-radius: 4px;
          flex-shrink: 0;
          transition: background var(--transition-fast);
          font-family: var(--font-sans);
        }
        .error-dismiss:hover { background: rgba(239,68,68,0.15); }
      `}</style>
    </div>
  )
}
