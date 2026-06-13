import { useState, useEffect, useMemo } from 'react'
import { supabase } from '../services/supabase'
import { useAuth } from '../context/AuthContext'
import Loader from './shared/Loader'

function getStressColor(level) {
  if (level <= 3) return 'var(--accent-calm)'
  if (level <= 6) return 'var(--accent-stress)'
  return 'var(--accent-panic)'
}

function getStressLabel(level) {
  if (level <= 3) return 'Calm'
  if (level <= 6) return 'Moderate'
  if (level <= 8) return 'High'
  return 'Critical'
}

function getDaysUntil(dateStr) {
  const now  = new Date()
  const exam = new Date(dateStr)
  const diff = Math.ceil((exam - now) / (1000 * 60 * 60 * 24))
  return diff
}

function StressTrendChart({ journals }) {
  if (journals.length === 0) return null

  const { points, pathD, areaD, width, height, padding } = useMemo(() => {
    const sorted   = [...journals].reverse() // oldest → newest
    const width    = 380
    const height   = 120
    const padding  = 20
    const W        = width - padding * 2
    const H        = height - padding * 2

    const points = sorted.map((j, i) => {
      const x = padding + (i / Math.max(sorted.length - 1, 1)) * W
      const y = padding + H - ((j.stress_level - 1) / 9) * H
      return { x, y, stress: j.stress_level, date: j.created_at }
    })

    const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')

    const areaD = [
      `M ${points[0].x} ${height - padding}`,
      ...points.map(p => `L ${p.x} ${p.y}`),
      `L ${points[points.length - 1].x} ${height - padding}`,
      'Z'
    ].join(' ')

    return { points, pathD, areaD, width, height, padding }
  }, [journals])

  return (
    <svg
      width="100%"
      viewBox={`0 0 ${width} ${height}`}
      className="stress-chart"
      role="img"
      aria-label={`Stress trend chart showing last ${sorted.length} journal entries. Latest stress level: ${sorted[sorted.length - 1]?.stress_level}/10`}
    >
      <defs>
        <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6366F1" stopOpacity="0.3"/>
          <stop offset="100%" stopColor="#6366F1" stopOpacity="0"/>
        </linearGradient>
      </defs>
      {/* Grid lines */}
      {[3, 6, 9].map(v => {
        const y = padding + H - ((v - 1) / 9) * H
        return (
          <line key={v} x1={padding} y1={y} x2={width - padding} y2={y}
            stroke="rgba(255,255,255,0.05)" strokeWidth="1" strokeDasharray="4,4" />
        )
      })}
      {/* Area */}
      <path d={areaD} fill="url(#chartGrad)" />
      {/* Line */}
      <path d={pathD} fill="none" stroke="#6366F1" strokeWidth="2.5"
        strokeLinecap="round" strokeLinejoin="round"/>
      {/* Dots */}
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="5"
          fill={getStressColor(p.stress)}
          stroke="var(--bg-secondary)" strokeWidth="2">
          <title>Stress {p.stress}/10 on {new Date(p.date).toLocaleDateString()}</title>
        </circle>
      ))}
    </svg>
  )
}

export default function Dashboard({ onNavigate }) {
  const { user, profile } = useAuth()
  const [journals, setJournals]   = useState([])
  const [loading, setLoading]     = useState(true)

  useEffect(() => {
    async function fetchJournals() {
      const { data } = await supabase
        .from('journals')
        .select('stress_level, mood_score, dominant_emotion, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(7)
      setJournals(data || [])
      setLoading(false)
    }
    fetchJournals()
  }, [user.id])

  let examsList = []
  let isExamSet = false
  if (profile?.target_exam && profile?.target_exam !== 'General') {
    isExamSet = true
    if (profile.target_exam.startsWith('[') || profile.target_exam.startsWith('{')) {
      try {
        examsList = JSON.parse(profile.target_exam)
      } catch (e) {
        examsList = [{ exam: profile.target_exam, date: profile.exam_date }]
      }
    } else {
      examsList = [{ exam: profile.target_exam, date: profile.exam_date }]
    }
  }

  const daysLeft    = isExamSet ? getDaysUntil(profile.exam_date) : null
  const avgStress   = journals.length
    ? Math.round(journals.reduce((s, j) => s + j.stress_level, 0) / journals.length)
    : null
  const latestEntry = journals[0]

  const badgeLabel = isExamSet
    ? (examsList.map(e => e.exam).join(', '))
    : '+ Set Exam'

  return (
    <div className="dashboard fade-in-up" aria-label="Wellness dashboard">

      {/* Header */}
      <div className="dash-header">
        <div>
          <h1 className="dash-welcome">
            Hey, <span className="gradient-text">{profile.name}</span> 👋
          </h1>
          <p className="dash-date">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>
        <button
          className="dash-exam-badge"
          onClick={() => onNavigate('onboarding')}
          aria-label={isExamSet ? `Change target exam: ${badgeLabel}` : 'Set target exam'}
        >
          <span className="exam-badge-label">
            {badgeLabel}
          </span>
        </button>
      </div>

      {/* Stats row */}
      <div className="stats-row">
        {/* Exam Countdown */}
        <div className="stat-card glass-card" aria-label={isExamSet ? `${daysLeft} days until your exam` : 'Exam not set'}>
          <div className="stat-icon" aria-hidden="true">📅</div>
          {isExamSet ? (
            <>
              <div className="stat-value" style={{ color: daysLeft < 30 ? 'var(--accent-stress)' : 'var(--accent-calm)' }}>
                {daysLeft}
              </div>
              <div className="stat-label" style={{ marginBottom: examsList.length > 1 ? '12px' : '0' }}>
                {examsList.length > 1 ? 'days to nearest' : `days to ${examsList[0].exam}`}
              </div>
              {examsList.length > 1 && (
                <div className="dashboard-exams-list" style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '6px', borderTop: '1px solid var(--border-glass)', paddingTop: '8px', marginTop: '4px' }}>
                  {examsList.map((ex, idx) => {
                    const dLeft = getDaysUntil(ex.date)
                    return (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 'var(--font-size-xs)' }}>
                        <span style={{ color: 'var(--text-secondary)', fontWeight: '500' }}>{ex.exam}</span>
                        <span style={{ color: dLeft < 30 ? 'var(--accent-stress)' : 'var(--accent-calm)', fontWeight: '700' }}>{dLeft}d</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="stat-value" style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-muted)' }}>—</div>
              <div className="stat-label">exam not set</div>
            </>
          )}
        </div>

        {/* Wellness Index */}
        <div className="stat-card glass-card"
          aria-label={`Wellness index: ${avgStress ? getStressLabel(avgStress) : 'No data yet'}`}>
          <div className="stat-icon" aria-hidden="true">🧠</div>
          {loading ? (
            <div className="stat-value" style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-muted)' }}>…</div>
          ) : avgStress ? (
            <>
              <div className="stat-value" style={{ color: getStressColor(avgStress) }}>
                {avgStress}<span style={{ fontSize: '1rem' }}>/10</span>
              </div>
              <div className="stat-label">{getStressLabel(avgStress)}</div>
            </>
          ) : (
            <div className="stat-value" style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-muted)' }}>
              No data
            </div>
          )}
        </div>

        {/* Latest Emotion */}
        <div className="stat-card glass-card" aria-label={`Latest mood: ${latestEntry?.dominant_emotion || 'No entries yet'}`}>
          <div className="stat-icon" aria-hidden="true">💭</div>
          <div className="stat-value" style={{ fontSize: 'var(--font-size-lg)', color: 'var(--accent-ai)' }}>
            {latestEntry?.dominant_emotion || '—'}
          </div>
          <div className="stat-label">latest mood</div>
        </div>
      </div>

      {/* Trend Chart */}
      <div className="chart-card glass-card">
        <div className="chart-header">
          <h2 className="chart-title">Stress Trend</h2>
          <span className="chart-subtitle">Last {journals.length} entries</span>
        </div>
        {loading ? (
          <Loader label="Loading your trend data…" />
        ) : journals.length >= 2 ? (
          <StressTrendChart journals={journals} />
        ) : (
          <div className="chart-empty">
            <p>📊 Journal at least 2 entries to see your trend</p>
            <button className="btn-primary" onClick={() => onNavigate('journal')}
              style={{ marginTop: '12px', fontSize: 'var(--font-size-sm)' }}>
              Write First Entry →
            </button>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="quick-actions">
        <h2 className="section-title">Quick Actions</h2>
        <div className="actions-grid">
          {[
            { icon: '📓', label: 'Journal Today', view: 'journal', desc: 'Write & analyze your mood' },
            { icon: '💬', label: 'Chat with Aura', view: 'chat',    desc: 'Get instant support' },
            { icon: '🌬️', label: 'Breathe',        view: 'breathing', desc: 'Calm your nerves' },
          ].map(action => (
            <button
              key={action.view}
              className="action-card glass-card"
              onClick={() => onNavigate(action.view)}
              aria-label={`${action.label}: ${action.desc}`}
            >
              <span className="action-icon" aria-hidden="true">{action.icon}</span>
              <span className="action-label">{action.label}</span>
              <span className="action-desc">{action.desc}</span>
            </button>
          ))}
        </div>
      </div>

      <style>{`
        .dashboard {
          max-width: 900px;
          margin: 0 auto;
          padding: 32px 24px;
          display: flex;
          flex-direction: column;
          gap: 28px;
        }
        .dash-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 16px;
        }
        .dash-welcome { font-size: var(--font-size-3xl); font-weight: 800; }
        .dash-date { color: var(--text-secondary); font-size: var(--font-size-sm); margin-top: 4px; }
        .dash-exam-badge {
          display: flex;
          align-items: center;
          background: transparent;
          border: none;
          padding: 0;
          cursor: pointer;
          font-family: inherit;
          transition: transform var(--transition-fast);
        }
        .dash-exam-badge:hover {
          transform: translateY(-2px);
        }
        .dash-exam-badge:active {
          transform: translateY(0);
        }
        .exam-badge-label {
          background: var(--accent-ai-bg);
          border: 1px solid var(--accent-ai);
          color: var(--accent-ai);
          border-radius: var(--radius-pill);
          padding: 6px 16px;
          font-size: var(--font-size-sm);
          font-weight: 700;
          letter-spacing: 0.05em;
        }
        .stats-row {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
        }
        @media (max-width: 600px) {
          .stats-row { grid-template-columns: 1fr 1fr; }
          .stats-row > :last-child { grid-column: 1/-1; }
        }
        .stat-card {
          padding: 24px 20px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          text-align: center;
          transition: transform var(--transition-base), box-shadow var(--transition-base);
        }
        .stat-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 40px rgba(0,0,0,0.5);
        }
        .stat-icon { font-size: 1.5rem; }
        .stat-value { font-size: var(--font-size-3xl); font-weight: 800; line-height: 1; }
        .stat-label { font-size: var(--font-size-xs); color: var(--text-secondary); font-weight: 500; text-transform: uppercase; letter-spacing: 0.08em; }
        .chart-card { padding: 28px; }
        .chart-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 20px;
        }
        .chart-title { font-size: var(--font-size-lg); font-weight: 700; }
        .chart-subtitle { font-size: var(--font-size-xs); color: var(--text-muted); }
        .stress-chart { display: block; width: 100%; }
        .chart-empty {
          text-align: center;
          padding: 32px;
          color: var(--text-secondary);
          font-size: var(--font-size-sm);
        }
        .section-title { font-size: var(--font-size-xl); font-weight: 700; margin-bottom: 4px; }
        .actions-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
          margin-top: 16px;
        }
        @media (max-width: 600px) {
          .actions-grid { grid-template-columns: 1fr; }
        }
        .action-card {
          padding: 24px 20px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          text-align: center;
          cursor: pointer;
          background: var(--bg-glass);
          border: 1px solid var(--border-glass);
          transition: all var(--transition-base);
          color: var(--text-primary);
          font-family: var(--font-sans);
        }
        .action-card:hover {
          background: var(--bg-glass-hover);
          border-color: var(--accent-ai);
          transform: translateY(-3px);
          box-shadow: 0 8px 32px var(--accent-ai-glow);
        }
        .action-icon { font-size: 2rem; }
        .action-label { font-size: var(--font-size-base); font-weight: 700; }
        .action-desc { font-size: var(--font-size-xs); color: var(--text-secondary); }
      `}</style>
    </div>
  )
}
