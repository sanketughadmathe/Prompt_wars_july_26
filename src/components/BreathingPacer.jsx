import { useState, useEffect, useRef } from 'react'
import { supabase } from '../services/supabase'
import { useAuth } from '../context/AuthContext'

const PHASES = {
  box: [
    { name: 'Inhale',     duration: 4, color: 'var(--accent-calm)'   },
    { name: 'Hold',       duration: 4, color: 'var(--accent-ai)'     },
    { name: 'Exhale',     duration: 4, color: 'var(--accent-stress)' },
    { name: 'Hold',       duration: 4, color: 'var(--accent-ai)'     },
  ],
  '4-7-8': [
    { name: 'Inhale',     duration: 4, color: 'var(--accent-calm)'   },
    { name: 'Hold',       duration: 7, color: 'var(--accent-ai)'     },
    { name: 'Exhale',     duration: 8, color: 'var(--accent-stress)' },
  ],
}

export default function BreathingPacer() {
  const { user } = useAuth()
  const [mode,         setMode]         = useState(null) // null = not started
  const [phaseIndex,   setPhaseIndex]   = useState(0)
  const [countdown,    setCountdown]    = useState(0)
  const [isRunning,    setIsRunning]    = useState(false)
  const [stressLevel,  setStressLevel]  = useState(5)
  const [reducedMotion, setReducedMotion] = useState(false)

  const timerRef = useRef(null)
  const phaseRef = useRef(phaseIndex)
  const countRef = useRef(countdown)

  // Detect prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const handler = e => setReducedMotion(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  // Fetch latest stress level to pick mode
  useEffect(() => {
    supabase
      .from('journals')
      .select('stress_level')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()
      .then(({ data }) => {
        if (data) {
          setStressLevel(data.stress_level)
          // High stress → 4-7-8 (longer exhale calms nervous system faster)
          setMode(data.stress_level >= 7 ? '4-7-8' : 'box')
        } else {
          setMode('box')
        }
      })
  }, [user.id])

  function startBreathing() {
    setPhaseIndex(0)
    phaseRef.current = 0
    const phases = PHASES[mode]
    setCountdown(phases[0].duration)
    countRef.current = phases[0].duration
    setIsRunning(true)
  }

  function stopBreathing() {
    setIsRunning(false)
    clearInterval(timerRef.current)
    setPhaseIndex(0)
    setCountdown(0)
  }

  useEffect(() => {
    if (!isRunning || !mode) return

    const phases = PHASES[mode]
    timerRef.current = setInterval(() => {
      countRef.current -= 1

      if (countRef.current <= 0) {
        const nextIndex = (phaseRef.current + 1) % phases.length
        phaseRef.current = nextIndex
        setPhaseIndex(nextIndex)
        countRef.current = phases[nextIndex].duration
        setCountdown(phases[nextIndex].duration)
      } else {
        setCountdown(countRef.current)
      }
    }, 1000)

    return () => clearInterval(timerRef.current)
  }, [isRunning, mode])

  const currentPhases = mode ? PHASES[mode] : PHASES.box
  const currentPhase  = currentPhases[phaseIndex]
  const isInhale      = currentPhase?.name === 'Inhale'
  const scale         = isRunning ? (isInhale ? 1.45 : 1) : 1

  return (
    <div className="breathing-page fade-in-up" aria-label="Breathing exercise">
      <div className="breathing-container">

        <div className="breathing-header">
          <h1 className="breathing-title">Calm Your Mind</h1>
          <p className="breathing-subtitle">
            {mode === '4-7-8'
              ? '4-7-8 Breathing — recommended for high stress'
              : 'Box Breathing — 4-4-4-4 pattern'}
          </p>
        </div>

        {/* Mode Selector */}
        <div className="mode-row" role="group" aria-label="Breathing mode">
          {(['box', '4-7-8']).map(m => (
            <button
              key={m}
              className={`mode-btn ${mode === m ? 'mode-btn--active' : ''}`}
              onClick={() => { stopBreathing(); setMode(m) }}
              aria-pressed={mode === m}
              aria-label={m === 'box' ? 'Box breathing 4-4-4-4' : '4-7-8 breathing pattern'}
            >
              {m === 'box' ? 'Box (4-4-4-4)' : '4-7-8'}
              {m === (stressLevel >= 7 ? '4-7-8' : 'box') && (
                <span className="mode-recommended" aria-label="Recommended for your stress level"> ✦</span>
              )}
            </button>
          ))}
        </div>

        {/* Breathing Circle */}
        <div className="circle-wrapper">
          {!reducedMotion ? (
            <div
              className="breathing-circle"
              aria-hidden="true"
              style={{
                transform: `scale(${scale})`,
                transition: isRunning
                  ? `transform ${currentPhase?.duration || 4}s ease-in-out`
                  : 'transform 0.5s ease',
                boxShadow: isRunning
                  ? `0 0 60px ${currentPhase?.color || 'var(--accent-ai)'}, 0 0 120px ${currentPhase?.color || 'var(--accent-ai)'}44`
                  : '0 0 40px var(--accent-ai-glow)',
                borderColor: isRunning ? (currentPhase?.color || 'var(--accent-ai)') : 'var(--accent-ai)',
              }}
            >
              <div className="circle-inner">
                {isRunning ? (
                  <>
                    <span className="circle-phase">{currentPhase?.name}</span>
                    <span className="circle-count">{countdown}</span>
                  </>
                ) : (
                  <span className="circle-idle" aria-label="Press start to begin breathing exercise">
                    {mode ? 'Ready' : '…'}
                  </span>
                )}
              </div>
            </div>
          ) : (
            /* Reduced motion fallback: no animation, text counter only */
            <div className="breathing-text-fallback glass-card" role="status" aria-live="polite">
              {isRunning ? (
                <>
                  <p className="fallback-phase">{currentPhase?.name}</p>
                  <p className="fallback-count">{countdown}s</p>
                </>
              ) : (
                <p className="fallback-idle">Press Start to begin</p>
              )}
            </div>
          )}

          {/* Screen reader live phase announcer */}
          <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="sr-only"
          >
            {isRunning ? `${currentPhase?.name}… ${countdown}` : ''}
          </div>
        </div>

        {/* Start / Stop */}
        <div className="breathing-controls">
          {!isRunning ? (
            <button
              id="breathing-start-btn"
              className="btn-primary breathing-btn"
              onClick={startBreathing}
              disabled={!mode}
              aria-label="Start breathing exercise"
            >
              Start Breathing
            </button>
          ) : (
            <button
              id="breathing-stop-btn"
              className="btn-ghost breathing-btn"
              onClick={stopBreathing}
              aria-label="Stop breathing exercise"
            >
              Stop
            </button>
          )}
        </div>

        {/* Phase guide */}
        {mode && (
          <div className="phase-guide glass-card" aria-label="Breathing pattern guide">
            <h2 className="phase-guide-title">Pattern Guide</h2>
            <div className="phase-steps">
              {currentPhases.map((p, i) => (
                <div
                  key={i}
                  className={`phase-step ${isRunning && phaseIndex === i ? 'phase-step--active' : ''}`}
                  aria-current={isRunning && phaseIndex === i ? 'step' : undefined}
                >
                  <div className="phase-dot" style={{ background: p.color }} aria-hidden="true" />
                  <span className="phase-name">{p.name}</span>
                  <span className="phase-dur">{p.duration}s</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tip */}
        <div className="breathing-tip glass-card">
          <span aria-hidden="true">💡</span>
          <p>
            {stressLevel >= 7
              ? "Your recent stress was high. The 4-7-8 pattern activates your parasympathetic nervous system — great for calming anxiety fast."
              : "Box breathing is used by Navy SEALs to maintain focus under pressure. 4 cycles usually brings noticeable calm."}
          </p>
        </div>
      </div>

      <style>{`
        .breathing-page {
          max-width: 600px;
          margin: 0 auto;
          padding: 32px 24px;
        }
        .breathing-container { display: flex; flex-direction: column; gap: 24px; align-items: center; }
        .breathing-header { text-align: center; }
        .breathing-title { font-size: var(--font-size-3xl); font-weight: 800; }
        .breathing-subtitle { color: var(--text-secondary); margin-top: 8px; font-size: var(--font-size-sm); }

        .mode-row { display: flex; gap: 12px; }
        .mode-btn {
          padding: 10px 20px; border-radius: var(--radius-pill);
          background: var(--bg-glass); border: 1px solid var(--border-glass);
          color: var(--text-secondary); font-size: var(--font-size-sm); font-weight: 600;
          cursor: pointer; transition: all var(--transition-base);
          font-family: var(--font-sans);
        }
        .mode-btn:hover { border-color: var(--accent-ai); color: var(--text-primary); }
        .mode-btn--active {
          background: var(--accent-ai-bg);
          border-color: var(--accent-ai);
          color: var(--text-primary);
        }
        .mode-recommended { color: var(--accent-calm); margin-left: 4px; }

        .circle-wrapper {
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          padding: 40px;
        }
        .breathing-circle {
          width: 180px; height: 180px;
          border-radius: 50%;
          border: 2px solid var(--accent-ai);
          display: flex; align-items: center; justify-content: center;
          background: radial-gradient(circle, rgba(99,102,241,0.15), transparent);
          will-change: transform;
          cursor: default;
        }
        .circle-inner {
          display: flex; flex-direction: column;
          align-items: center; gap: 4px;
        }
        .circle-phase { font-size: var(--font-size-sm); color: var(--text-secondary); font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em; }
        .circle-count { font-size: var(--font-size-4xl); font-weight: 800; color: var(--text-primary); line-height: 1; }
        .circle-idle { font-size: var(--font-size-xl); color: var(--text-muted); font-weight: 600; }

        .breathing-text-fallback {
          padding: 48px 60px; text-align: center;
          display: flex; flex-direction: column; gap: 8px;
        }
        .fallback-phase { font-size: var(--font-size-2xl); font-weight: 700; color: var(--accent-ai); }
        .fallback-count { font-size: var(--font-size-4xl); font-weight: 800; }
        .fallback-idle { color: var(--text-muted); font-size: var(--font-size-lg); }

        .breathing-controls { display: flex; gap: 12px; }
        .breathing-btn { padding: 14px 40px; font-size: var(--font-size-base); }

        .phase-guide {
          width: 100%; padding: 24px;
        }
        .phase-guide-title { font-size: var(--font-size-sm); font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 16px; }
        .phase-steps { display: flex; gap: 8px; flex-wrap: wrap; }
        .phase-step {
          display: flex; align-items: center; gap: 8px;
          padding: 8px 14px; border-radius: var(--radius-pill);
          border: 1px solid var(--border-glass);
          font-size: var(--font-size-xs); color: var(--text-secondary);
          transition: all var(--transition-fast);
        }
        .phase-step--active {
          border-color: var(--accent-ai);
          background: var(--accent-ai-bg);
          color: var(--text-primary);
        }
        .phase-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
        .phase-name { font-weight: 600; }
        .phase-dur { color: var(--text-muted); }

        .breathing-tip {
          width: 100%; padding: 16px 20px;
          display: flex; gap: 12px; align-items: flex-start;
          font-size: var(--font-size-sm); color: var(--text-secondary); line-height: 1.6;
        }
      `}</style>
    </div>
  )
}
