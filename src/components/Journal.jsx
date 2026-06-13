import { useState } from 'react'
import { supabase } from '../services/supabase'
import { analyzeJournal } from '../services/gemini'
import { useAuth } from '../context/AuthContext'
import Loader from './shared/Loader'
import ErrorBanner from './shared/ErrorBanner'

const MOOD_OPTIONS = [
  { score: 1, emoji: '😔', label: 'Very Low' },
  { score: 2, emoji: '😕', label: 'Low' },
  { score: 3, emoji: '😐', label: 'Neutral' },
  { score: 4, emoji: '🙂', label: 'Good' },
  { score: 5, emoji: '😄', label: 'Great' },
]

const EMOTION_COLORS = {
  Calm:       'var(--accent-calm)',
  Motivated:  'var(--accent-calm)',
  Anxious:    'var(--accent-stress)',
  Burnout:    'var(--accent-stress)',
  Panic:      'var(--accent-panic)',
  'Self-Doubt': 'var(--accent-panic)',
}

export default function Journal() {
  const { user, profile } = useAuth()
  const [content,   setContent]   = useState('')
  const [moodScore, setMoodScore] = useState(null)
  const [analysis,  setAnalysis]  = useState(null)
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState(null)
  const [saved,     setSaved]     = useState(false)

  const MIN_CHARS = 20

  async function handleAnalyze() {
    if (content.trim().length < MIN_CHARS) return
    if (!moodScore) return

    setLoading(true)
    setError(null)
    setAnalysis(null)
    setSaved(false)

    try {
      const result = await analyzeJournal({
        journalText: content,
        moodScore,
        examName: profile.target_exam,
        userName: profile.name,
      })
      setAnalysis(result)

      // Save to Supabase
      await supabase.from('journals').insert({
        user_id:          user.id,
        content:          content,
        mood_score:       moodScore,
        stress_level:     result.stress_level,
        dominant_emotion: result.dominant_emotion,
        triggers:         result.triggers,
        ai_summary:       result.ai_summary,
        coping_advice:    result.coping_advice,
      })
      setSaved(true)
    } catch (err) {
      setError(err.message || 'analysis_unavailable')
    } finally {
      setLoading(false)
    }
  }

  function handleReset() {
    setContent('')
    setMoodScore(null)
    setAnalysis(null)
    setError(null)
    setSaved(false)
  }

  const canAnalyze = content.trim().length >= MIN_CHARS && moodScore !== null && !loading

  return (
    <div className="journal-page fade-in-up" aria-label="Journal entry">
      <div className="journal-container">

        <div className="journal-header">
          <h1 className="journal-title">How are you feeling today?</h1>
          <p className="journal-subtitle">
            Write freely — Aura will uncover your stress patterns and guide you.
          </p>
        </div>

        {/* Mood Selector */}
        <div className="mood-section glass-card">
          <p className="mood-label" id="mood-group-label">First, how's your mood?</p>
          <div className="mood-row" role="group" aria-labelledby="mood-group-label">
            {MOOD_OPTIONS.map(m => (
              <button
                key={m.score}
                className={`mood-btn ${moodScore === m.score ? 'mood-btn--selected' : ''}`}
                onClick={() => setMoodScore(m.score)}
                aria-label={`Mood: ${m.label}`}
                aria-pressed={moodScore === m.score}
              >
                <span className="mood-emoji" aria-hidden="true">{m.emoji}</span>
                <span className="mood-text">{m.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Journal Textarea */}
        <div className="journal-input-card glass-card">
          <label htmlFor="journal-textarea" className="journal-input-label">
            Your journal entry
            <span className="char-count" aria-live="polite">
              {content.length} chars {content.length < MIN_CHARS && content.length > 0
                ? `(${MIN_CHARS - content.length} more needed)` : ''}
            </span>
          </label>
          <textarea
            id="journal-textarea"
            className="journal-textarea"
            placeholder="Write about your day, what's worrying you, your study session, or anything on your mind. Aura is listening…"
            value={content}
            onChange={e => setContent(e.target.value)}
            rows={8}
            aria-label="Write your journal entry"
            aria-describedby="journal-hint"
            aria-required="true"
            aria-invalid={content.length > 0 && content.length < MIN_CHARS}
          />
          <p id="journal-hint" className="journal-hint">
            Minimum {MIN_CHARS} characters for meaningful analysis
          </p>
        </div>

        {/* Error */}
        {error && (
          <ErrorBanner error={error} onDismiss={() => setError(null)} />
        )}

        {/* Analyze Button */}
        {!analysis && (
          <button
            id="analyze-btn"
            className="btn-primary analyze-btn"
            onClick={handleAnalyze}
            disabled={!canAnalyze}
            aria-busy={loading}
            aria-label="Analyze journal entry with Aura AI"
          >
            {loading ? (
              <><span className="btn-spinner-sm" aria-hidden="true" /> Aura is analyzing…</>
            ) : (
              <><span aria-hidden="true">✨</span> Analyze with Aura</>
            )}
          </button>
        )}

        {loading && <Loader label="Aura is reading your entry…" />}

        {/* Analysis Result */}
        {analysis && (
          <div className="analysis-result fade-in-up" role="region" aria-label="AI analysis results">

            {saved && (
              <div className="save-notice" role="status" aria-live="polite">
                ✅ Entry saved to your wellness log
              </div>
            )}

            {/* Stress + Emotion */}
            <div className="analysis-stats">
              <div className="analysis-stat glass-card">
                <div className="ast-label">Stress Level</div>
                <div className="ast-value" style={{
                  color: analysis.stress_level <= 3 ? 'var(--accent-calm)'
                       : analysis.stress_level <= 6 ? 'var(--accent-stress)'
                       : 'var(--accent-panic)'
                }}>
                  {analysis.stress_level}<span style={{fontSize:'1rem'}}>/10</span>
                </div>
              </div>
              <div className="analysis-stat glass-card">
                <div className="ast-label">Dominant Emotion</div>
                <div className="ast-value" style={{
                  fontSize: 'var(--font-size-xl)',
                  color: EMOTION_COLORS[analysis.dominant_emotion] || 'var(--accent-ai)'
                }}>
                  {analysis.dominant_emotion}
                </div>
              </div>
            </div>

            {/* Triggers */}
            <div className="analysis-section glass-card">
              <h2 className="analysis-section-title">🎯 Stress Triggers Detected</h2>
              <div className="trigger-chips">
                {analysis.triggers.map((t, i) => (
                  <span key={i} className="trigger-chip">{t}</span>
                ))}
              </div>
            </div>

            {/* AI Summary */}
            <div className="analysis-section glass-card analysis-summary">
              <h2 className="analysis-section-title">💬 Aura Says</h2>
              <p className="summary-text">{analysis.ai_summary}</p>
            </div>

            {/* Coping Advice */}
            <div className="analysis-section glass-card">
              <h2 className="analysis-section-title">🌱 Coping Strategies</h2>
              <ol className="coping-list">
                {analysis.coping_advice.map((tip, i) => (
                  <li key={i} className="coping-item">
                    <span className="coping-num" aria-hidden="true">{i + 1}</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ol>
            </div>

            <button className="btn-ghost reset-btn" onClick={handleReset}>
              Write Another Entry
            </button>
          </div>
        )}
      </div>

      <style>{`
        .journal-page {
          max-width: 760px;
          margin: 0 auto;
          padding: 32px 24px;
        }
        .journal-container { display: flex; flex-direction: column; gap: 20px; }
        .journal-header { text-align: center; margin-bottom: 8px; }
        .journal-title { font-size: var(--font-size-3xl); font-weight: 800; }
        .journal-subtitle { color: var(--text-secondary); margin-top: 8px; font-size: var(--font-size-base); }

        /* Mood */
        .mood-section { padding: 24px; }
        .mood-label { font-weight: 600; font-size: var(--font-size-sm); color: var(--text-secondary); margin-bottom: 16px; text-transform: uppercase; letter-spacing: 0.05em; }
        .mood-row { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }
        .mood-btn {
          display: flex; flex-direction: column; align-items: center; gap: 6px;
          padding: 16px 20px; border-radius: var(--radius-card);
          background: var(--bg-glass); border: 1px solid var(--border-glass);
          cursor: pointer; transition: all var(--transition-base);
          color: var(--text-secondary); font-family: var(--font-sans);
          min-width: 72px;
        }
        .mood-btn:hover { background: var(--bg-glass-hover); border-color: var(--accent-ai); }
        .mood-btn--selected {
          background: var(--accent-ai-bg) !important;
          border-color: var(--accent-ai) !important;
          box-shadow: 0 0 0 2px var(--accent-ai-glow);
          color: var(--text-primary) !important;
        }
        .mood-emoji { font-size: 1.75rem; transition: transform var(--transition-fast); }
        .mood-btn:hover .mood-emoji { transform: scale(1.2); }
        .mood-text { font-size: var(--font-size-xs); font-weight: 600; }

        /* Textarea */
        .journal-input-card { padding: 24px; display: flex; flex-direction: column; gap: 10px; }
        .journal-input-label {
          display: flex; justify-content: space-between; align-items: center;
          font-size: var(--font-size-sm); font-weight: 600; color: var(--text-secondary);
        }
        .char-count { font-size: var(--font-size-xs); color: var(--text-muted); font-weight: 400; }
        .journal-textarea {
          background: transparent; border: 1px solid var(--border-glass);
          border-radius: var(--radius-sm); padding: 16px;
          color: var(--text-primary); font-size: var(--font-size-base);
          resize: vertical; min-height: 180px; line-height: 1.7;
          transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
          width: 100%;
        }
        .journal-textarea:focus {
          border-color: var(--accent-ai);
          box-shadow: 0 0 0 3px var(--accent-ai-glow);
          outline: none;
        }
        .journal-textarea::placeholder { color: var(--text-muted); }
        .journal-hint { font-size: var(--font-size-xs); color: var(--text-muted); }

        /* Analyze btn */
        .analyze-btn {
          width: 100%; justify-content: center;
          padding: 16px; font-size: var(--font-size-base);
        }
        .btn-spinner-sm {
          width: 16px; height: 16px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
          display: inline-block;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* Analysis */
        .analysis-result { display: flex; flex-direction: column; gap: 16px; }
        .save-notice {
          background: var(--accent-calm-bg); border: 1px solid var(--accent-calm);
          border-radius: var(--radius-sm); padding: 10px 16px;
          color: var(--accent-calm); font-size: var(--font-size-sm); font-weight: 600;
        }
        .analysis-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        .analysis-stat {
          padding: 24px 20px; text-align: center;
          display: flex; flex-direction: column; gap: 8px;
        }
        .ast-label { font-size: var(--font-size-xs); color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.08em; font-weight: 600; }
        .ast-value { font-size: var(--font-size-3xl); font-weight: 800; }
        .analysis-section { padding: 24px; display: flex; flex-direction: column; gap: 16px; }
        .analysis-section-title { font-size: var(--font-size-base); font-weight: 700; color: var(--text-primary); }
        .trigger-chips { display: flex; flex-wrap: wrap; gap: 8px; }
        .trigger-chip {
          background: var(--accent-stress-bg); border: 1px solid var(--accent-stress);
          border-radius: var(--radius-pill); padding: 6px 14px;
          font-size: var(--font-size-xs); color: var(--accent-stress); font-weight: 600;
        }
        .analysis-summary { background: var(--accent-ai-bg); border-color: rgba(99,102,241,0.3); }
        .summary-text { color: var(--text-primary); font-size: var(--font-size-base); line-height: 1.8; font-style: italic; }
        .coping-list { list-style: none; display: flex; flex-direction: column; gap: 12px; }
        .coping-item { display: flex; align-items: flex-start; gap: 12px; font-size: var(--font-size-sm); color: var(--text-primary); line-height: 1.6; }
        .coping-num {
          width: 24px; height: 24px; border-radius: 50%;
          background: var(--accent-calm-bg); border: 1px solid var(--accent-calm);
          color: var(--accent-calm); font-size: var(--font-size-xs); font-weight: 700;
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .reset-btn { width: 100%; justify-content: center; }
      `}</style>
    </div>
  )
}
