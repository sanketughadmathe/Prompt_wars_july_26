import { useState } from 'react'
import { supabase } from '../../services/supabase'
import { useAuth } from '../../context/AuthContext'

const EXAMS = ['JEE', 'NEET', 'SAT', 'UPSC', 'CAT', 'GATE', 'Other']

export default function Onboarding({ onNavigate }) {
  const { user, profile, refreshProfile } = useAuth()
  const googleName = user?.user_metadata?.full_name || user?.user_metadata?.name || ''
  
  const [name, setName] = useState(profile?.name || googleName)
  const [exams, setExams] = useState(() => {
    if (profile?.target_exam) {
      if (profile.target_exam.startsWith('[') || profile.target_exam.startsWith('{')) {
        try {
          const list = JSON.parse(profile.target_exam)
          return list.map(item => {
            const isStd = EXAMS.includes(item.exam) && item.exam !== 'Other'
            return {
              target_exam: isStd ? item.exam : 'Other',
              custom_exam: isStd ? '' : item.exam,
              exam_date: item.date || ''
            }
          })
        } catch (e) {
          // ignore and fallback
        }
      }
      
      if (profile.target_exam !== 'General') {
        const isStd = EXAMS.includes(profile.target_exam) && profile.target_exam !== 'Other'
        return [{
          target_exam: isStd ? profile.target_exam : 'Other',
          custom_exam: isStd ? '' : profile.target_exam,
          exam_date: profile.exam_date || ''
        }]
      }
    }
    return [{ target_exam: '', custom_exam: '', exam_date: '' }]
  })

  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [skipping, setSkipping] = useState(false)
  const [submitError, setSubmitError] = useState(null)

  function handleAddExam() {
    setExams(prev => [...prev, { target_exam: '', custom_exam: '', exam_date: '' }])
  }

  function handleRemoveExam(index) {
    if (exams.length <= 1) return
    setExams(prev => prev.filter((_, i) => i !== index))
    setErrors(prev => {
      const nextErrors = { ...prev }
      delete nextErrors[`target_exam_${index}`]
      delete nextErrors[`custom_exam_${index}`]
      delete nextErrors[`exam_date_${index}`]
      return nextErrors
    })
  }

  function handleExamChange(index, field, value) {
    setExams(prev => prev.map((ex, i) => i === index ? { ...ex, [field]: value } : ex))
    setErrors(prev => {
      const nextErrors = { ...prev }
      delete nextErrors[`${field}_${index}`]
      return nextErrors
    })
  }

  function validate() {
    const e = {}
    if (!name.trim()) e.name = 'Name is required'
    
    exams.forEach((ex, index) => {
      if (!ex.target_exam) {
        e[`target_exam_${index}`] = 'Select exam'
      }
      if (ex.target_exam === 'Other' && !ex.custom_exam.trim()) {
        e[`custom_exam_${index}`] = 'Specify exam name'
      }
      if (!ex.exam_date) {
        e[`exam_date_${index}`] = 'Exam date is required'
      } else if (new Date(ex.exam_date) <= new Date()) {
        e[`exam_date_${index}`] = 'Date must be in future'
      }
    })
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }

    setLoading(true)
    setSubmitError(null)

    const finalExams = exams.map(ex => {
      const examName = ex.target_exam === 'Other' ? ex.custom_exam.trim() : ex.target_exam
      return { exam: examName, date: ex.exam_date }
    })

    const earliestDate = finalExams.reduce((earliest, current) => {
      if (!earliest) return current.date
      return new Date(current.date) < new Date(earliest) ? current.date : earliest
    }, '')

    const serializedExam = finalExams.length === 1 ? finalExams[0].exam : JSON.stringify(finalExams)

    const { error } = await supabase.from('profiles').upsert({
      id:          user.id,
      name:        name.trim(),
      target_exam: serializedExam,
      exam_date:   earliestDate,
    })

    if (error) {
      setSubmitError('Something went wrong saving your profile. Please try again.')
      setLoading(false)
      return
    }

    await refreshProfile()
    if (onNavigate) {
      onNavigate('dashboard')
    }
  }

  async function handleSkip() {
    setSkipping(true)
    setSubmitError(null)
    const oneYearLater = new Date()
    oneYearLater.setFullYear(oneYearLater.getFullYear() + 1)
    const examDate = oneYearLater.toISOString().split('T')[0]

    const { error } = await supabase.from('profiles').upsert({
      id:          user.id,
      name:        googleName || 'Student',
      target_exam: 'General',
      exam_date:   examDate,
    })

    if (error) {
      setSubmitError('Could not save profile. Please try again.')
      setSkipping(false)
      return
    }
    await refreshProfile()
    if (onNavigate) {
      onNavigate('dashboard')
    }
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
            Aura personalizes everything based on your exam goals.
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
              value={name}
              onChange={e => {
                setName(e.target.value)
                setErrors(prev => ({ ...prev, name: null }))
              }}
              aria-required="true"
              aria-describedby={errors.name ? 'name-error' : undefined}
            />
            {errors.name && (
              <span id="name-error" className="form-field-error" role="alert">{errors.name}</span>
            )}
          </div>

          {/* Exams List */}
          <div className="onboarding-exams-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="form-section-title">Your Target Exams</h2>
              <button
                id="add-exam-btn"
                type="button"
                className="btn-ghost"
                style={{ fontSize: 'var(--font-size-xs)', padding: '4px 10px' }}
                onClick={handleAddExam}
              >
                + Add Exam
              </button>
            </div>
            
            {exams.map((ex, index) => (
              <div key={index} className="exam-entry-card glass-card">
                <div className="exam-entry-header">
                  <span className="exam-entry-number">Exam #{index + 1}</span>
                  {exams.length > 1 && (
                    <button
                      type="button"
                      className="btn-remove-exam"
                      onClick={() => handleRemoveExam(index)}
                      aria-label={`Remove exam ${index + 1}`}
                    >
                      ✕ Remove
                    </button>
                  )}
                </div>

                <div className="exam-entry-fields">
                  {/* Select Exam */}
                  <div className="form-group">
                    <label htmlFor={`target-exam-${index}`} className="form-label">Exam</label>
                    <select
                      id={`target-exam-${index}`}
                      className={`form-input form-select ${errors[`target_exam_${index}`] ? 'form-input--error' : ''}`}
                      value={ex.target_exam}
                      onChange={e => handleExamChange(index, 'target_exam', e.target.value)}
                      aria-required="true"
                    >
                      <option value="">Select exam…</option>
                      {EXAMS.map(option => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                    {errors[`target_exam_${index}`] && (
                      <span className="form-field-error" role="alert">{errors[`target_exam_${index}`]}</span>
                    )}
                  </div>

                  {/* Custom Exam Text Input */}
                  {ex.target_exam === 'Other' && (
                    <div className="form-group fade-in-up">
                      <label htmlFor={`custom-exam-${index}`} className="form-label">Specify Exam Name</label>
                      <input
                        id={`custom-exam-${index}`}
                        type="text"
                        className={`form-input ${errors[`custom_exam_${index}`] ? 'form-input--error' : ''}`}
                        placeholder="e.g. GMAT, GRE"
                        value={ex.custom_exam}
                        onChange={e => handleExamChange(index, 'custom_exam', e.target.value)}
                        aria-required="true"
                      />
                      {errors[`custom_exam_${index}`] && (
                        <span className="form-field-error" role="alert">{errors[`custom_exam_${index}`]}</span>
                      )}
                    </div>
                  )}

                  {/* Exam Date */}
                  <div className="form-group">
                    <label htmlFor={`exam-date-${index}`} className="form-label">Exam Date</label>
                    <input
                      id={`exam-date-${index}`}
                      type="date"
                      className={`form-input ${errors[`exam_date_${index}`] ? 'form-input--error' : ''}`}
                      value={ex.exam_date}
                      min={today}
                      onChange={e => handleExamChange(index, 'exam_date', e.target.value)}
                      aria-required="true"
                    />
                    {errors[`exam_date_${index}`] && (
                      <span className="form-field-error" role="alert">{errors[`exam_date_${index}`]}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            id="onboarding-submit-btn"
            type="submit"
            className="btn-primary onboarding-btn"
            disabled={loading || skipping}
            aria-busy={loading}
          >
            {loading ? (
              <><span className="btn-spinner-sm" aria-hidden="true" /> Setting up Aura…</>
            ) : (
              "Start My Journey →"
            )}
          </button>

          {onNavigate ? (
            <button
              id="onboarding-cancel-btn"
              type="button"
              className="onboarding-skip-btn"
              onClick={() => onNavigate('dashboard')}
              aria-label="Cancel and return to dashboard"
            >
              Cancel
            </button>
          ) : (
            <button
              id="onboarding-skip-btn"
              type="button"
              className="onboarding-skip-btn"
              onClick={handleSkip}
              disabled={loading || skipping}
              aria-label="Skip setup and go to dashboard"
            >
              {skipping ? 'Saving…' : 'Skip for now — I\'ll add exam details later'}
            </button>
          )}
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
        .onboarding-exams-section {
          display: flex;
          flex-direction: column;
          gap: 14px;
          border-top: 1px solid var(--border-glass);
          padding-top: 16px;
        }
        .form-section-title {
          font-size: var(--font-size-sm);
          font-weight: 700;
          color: var(--text-secondary);
          letter-spacing: 0.05em;
          text-transform: uppercase;
        }
        .exam-entry-card {
          padding: 16px;
          background: rgba(255, 255, 255, 0.02);
          border-radius: var(--radius-card);
          border: 1px solid var(--border-glass);
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .exam-entry-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .exam-entry-number {
          font-size: var(--font-size-xs);
          font-weight: 700;
          color: var(--accent-ai);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .btn-remove-exam {
          background: transparent;
          border: none;
          color: var(--accent-panic);
          font-size: var(--font-size-xs);
          font-weight: 600;
          cursor: pointer;
          font-family: var(--font-sans);
          transition: opacity var(--transition-fast);
        }
        .btn-remove-exam:hover { opacity: 0.8; }
        .exam-entry-fields {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .onboarding-btn {
          width: 100%;
          justify-content: center;
          padding: 14px;
          font-size: var(--font-size-base);
          margin-top: 4px;
        }
        .onboarding-skip-btn {
          width: 100%;
          background: transparent;
          border: none;
          color: var(--text-muted);
          font-size: var(--font-size-xs);
          font-family: var(--font-sans);
          cursor: pointer;
          padding: 8px;
          transition: color var(--transition-fast);
          text-decoration: underline;
          text-underline-offset: 3px;
        }
        .onboarding-skip-btn:hover { color: var(--text-secondary); }
        .onboarding-skip-btn:disabled { opacity: 0.5; cursor: not-allowed; }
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
