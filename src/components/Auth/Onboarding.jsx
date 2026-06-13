import { useState } from 'react'
import { supabase } from '../../services/supabase'
import { useAuth } from '../../context/AuthContext'

const EXAMS = ['JEE', 'NEET', 'SAT', 'UPSC', 'CAT', 'GATE', 'Other']

export default function Onboarding() {
  const { user, refreshProfile } = useAuth()
  const [form, setForm] = useState({ name: '', target_exam: '', exam_date: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [submitError, setSubmitError] = useState(null)

  function validate() {
    const e = {}
    if (!form.name.trim()) e.name = 'Name is required'
    if (!form.target_exam)  e.target_exam = 'Select your exam'
    if (!form.exam_date)    e.exam_date = 'Exam date is required'
    else if (new Date(form.exam_date) <= new Date()) e.exam_date = 'Exam date must be in the future'
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }

    setLoading(true)
    setSubmitError(null)

    const { error } = await supabase.from('profiles').upsert({
      id:          user.id,
      name:        form.name.trim(),
      target_exam: form.target_exam,
      exam_date:   form.exam_date,
    })

    if (error) {
      setSubmitError('Something went wrong saving your profile. Please try again.')
      setLoading(false)
      return
    }

    await refreshProfile()
  }

  function handleChange(field, value) {
    setForm(prev => ({ ...prev, [field]: value }))
    setErrors(prev => ({ ...prev, [field]: null }))
  }

  const today = new Date().toISOString().split('T')[0]

  return (
    <main className="onboarding-page" aria-label="Aura onboarding">
      <div className="onboarding-orb" aria-hidden="true" />

      <div className="onboarding-card glass-card fade-in-up">
        <div className="onboarding-header">
          <div className="onboarding-icon" aria-hidden="true">🎯</div>
          <h1 className="onboarding-title">Let's set up your journey</h1>
          <p className="onboarding-subtitle">
            Aura personalizes everything based on your exam goal.
          </p>
        </div>

        {submitError && (
          <div className="form-error-banner" role="alert" aria-live="assertive">
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate aria-label="Onboarding form">
          {/* Name */}
          <div className="form-group">
            <label htmlFor="student-name" className="form-label">Your Name</label>
            <input
              id="student-name"
              type="text"
              className={`form-input ${errors.name ? 'form-input--error' : ''}`}
              placeholder="e.g. Aryan Sharma"
              value={form.name}
              onChange={e => handleChange('name', e.target.value)}
              aria-required="true"
              aria-describedby={errors.name ? 'name-error' : undefined}
            />
            {errors.name && (
              <span id="name-error" className="form-field-error" role="alert">{errors.name}</span>
            )}
          </div>

          {/* Target Exam */}
          <div className="form-group">
            <label htmlFor="target-exam" className="form-label">Target Exam</label>
            <select
              id="target-exam"
              className={`form-input form-select ${errors.target_exam ? 'form-input--error' : ''}`}
              value={form.target_exam}
              onChange={e => handleChange('target_exam', e.target.value)}
              aria-required="true"
              aria-describedby={errors.target_exam ? 'exam-error' : undefined}
            >
              <option value="">Select your exam…</option>
              {EXAMS.map(ex => (
                <option key={ex} value={ex}>{ex}</option>
              ))}
            </select>
            {errors.target_exam && (
              <span id="exam-error" className="form-field-error" role="alert">{errors.target_exam}</span>
            )}
          </div>

          {/* Exam Date */}
          <div className="form-group">
            <label htmlFor="exam-date" className="form-label">Exam Date</label>
            <input
              id="exam-date"
              type="date"
              className={`form-input ${errors.exam_date ? 'form-input--error' : ''}`}
              value={form.exam_date}
              min={today}
              onChange={e => handleChange('exam_date', e.target.value)}
              aria-required="true"
              aria-describedby={errors.exam_date ? 'date-error' : undefined}
            />
            {errors.exam_date && (
              <span id="date-error" className="form-field-error" role="alert">{errors.exam_date}</span>
            )}
          </div>

          <button
            id="onboarding-submit-btn"
            type="submit"
            className="btn-primary onboarding-btn"
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? (
              <><span className="btn-spinner-sm" aria-hidden="true" /> Setting up Aura…</>
            ) : (
              "Start My Journey →"
            )}
          </button>
        </form>
      </div>

      <style>{`
        .onboarding-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          position: relative;
          overflow: hidden;
        }
        .onboarding-orb {
          position: absolute;
          width: 600px; height: 600px;
          background: radial-gradient(circle, rgba(99,102,241,0.2), transparent 70%);
          top: -200px; right: -200px;
          border-radius: 50%;
          filter: blur(60px);
          pointer-events: none;
        }
        .onboarding-card {
          width: 100%;
          max-width: 480px;
          padding: 48px 40px;
          position: relative;
          z-index: 1;
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        .onboarding-header {
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        }
        .onboarding-icon { font-size: 2.5rem; }
        .onboarding-title {
          font-size: var(--font-size-2xl);
          font-weight: 800;
        }
        .onboarding-subtitle {
          color: var(--text-secondary);
          font-size: var(--font-size-sm);
        }
        .form-error-banner {
          background: var(--accent-panic-bg);
          border: 1px solid var(--accent-panic);
          border-radius: var(--radius-sm);
          padding: 12px 16px;
          color: var(--accent-panic);
          font-size: var(--font-size-sm);
        }
        form { display: flex; flex-direction: column; gap: 20px; }
        .form-group { display: flex; flex-direction: column; gap: 6px; }
        .form-label {
          font-size: var(--font-size-sm);
          font-weight: 600;
          color: var(--text-secondary);
          letter-spacing: 0.02em;
        }
        .form-input {
          background: var(--bg-glass);
          border: 1px solid var(--border-glass);
          border-radius: var(--radius-sm);
          padding: 12px 16px;
          font-size: var(--font-size-base);
          color: var(--text-primary);
          transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
          width: 100%;
        }
        .form-input:focus {
          border-color: var(--accent-ai);
          box-shadow: 0 0 0 3px var(--accent-ai-glow);
          outline: none;
        }
        .form-input--error { border-color: var(--accent-panic) !important; }
        .form-select {
          appearance: none;
          cursor: pointer;
        }
        .form-select option { background: var(--bg-secondary); color: var(--text-primary); }
        .form-field-error {
          font-size: var(--font-size-xs);
          color: var(--accent-panic);
          font-weight: 500;
        }
        .onboarding-btn {
          width: 100%;
          justify-content: center;
          padding: 14px;
          font-size: var(--font-size-base);
          margin-top: 4px;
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
      `}</style>
    </main>
  )
}
