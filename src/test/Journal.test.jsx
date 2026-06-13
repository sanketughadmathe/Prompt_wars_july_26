import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// ── Mock all external deps ───────────────────────────────────
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user:    { id: 'user-123' },
    profile: { name: 'Aryan', target_exam: 'JEE', exam_date: '2027-04-01' },
  }),
}))

vi.mock('../services/gemini', () => ({
  analyzeJournal: vi.fn(),
}))

vi.mock('../services/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      insert: vi.fn().mockResolvedValue({ error: null }),
    })),
  },
}))

// ── Journal Component Tests ──────────────────────────────────
describe('Journal', () => {
  let analyzeJournal

  beforeEach(async () => {
    vi.clearAllMocks()
    vi.resetModules()
    const gemini = await import('../services/gemini')
    analyzeJournal = gemini.analyzeJournal
  })

  it('renders journal textarea and mood selector', async () => {
    const { default: Journal } = await import('../components/Journal')
    render(<Journal />)

    expect(screen.getByRole('textbox', { name: /journal entry/i })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: /mood/i })).toBeInTheDocument()
    expect(screen.getAllByRole('button').some(b => b.getAttribute('aria-label')?.startsWith('Mood:'))).toBe(true)
  })

  it('analyze button is disabled when content is too short', async () => {
    const { default: Journal } = await import('../components/Journal')
    render(<Journal />)

    const textarea = screen.getByRole('textbox', { name: /journal entry/i })
    const user = userEvent.setup()
    await user.type(textarea, 'short')

    const analyzeBtn = screen.getByRole('button', { name: /analyze/i })
    expect(analyzeBtn).toBeDisabled()
  })

  it('analyze button is disabled when no mood selected', async () => {
    const { default: Journal } = await import('../components/Journal')
    render(<Journal />)

    const user = userEvent.setup()
    const textarea = screen.getByRole('textbox', { name: /journal entry/i })
    await user.type(textarea, 'I am feeling very stressed about my upcoming exams today and I cannot focus.')

    const analyzeBtn = screen.getByRole('button', { name: /analyze/i })
    expect(analyzeBtn).toBeDisabled()
  })

  it('enables analyze button when content ≥20 chars and mood selected', async () => {
    const { default: Journal } = await import('../components/Journal')
    render(<Journal />)

    const user = userEvent.setup()

    // Select mood
    const moodBtn = screen.getByRole('button', { name: /Mood: Neutral/i })
    await user.click(moodBtn)

    // Type enough content
    const textarea = screen.getByRole('textbox', { name: /journal entry/i })
    await user.type(textarea, 'I am feeling very stressed about my upcoming exams today and cannot focus at all.')

    const analyzeBtn = screen.getByRole('button', { name: /analyze/i })
    expect(analyzeBtn).not.toBeDisabled()
  })

  it('calls analyzeJournal and shows results on success', async () => {
    const mockResult = {
      stress_level: 7,
      dominant_emotion: 'Anxious',
      triggers: ['Mock test performance', 'Time management'],
      ai_summary: 'You are doing great despite the pressure.',
      coping_advice: ['Take a break', 'Breathe deeply', 'Review notes calmly'],
    }
    analyzeJournal.mockResolvedValueOnce(mockResult)

    const { default: Journal } = await import('../components/Journal')
    render(<Journal />)

    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: /Mood: Neutral/i }))
    await user.type(
      screen.getByRole('textbox', { name: /journal entry/i }),
      'I am feeling very stressed about my upcoming exams today and cannot focus at all.'
    )
    await user.click(screen.getByRole('button', { name: /analyze/i }))

    await waitFor(() => {
      expect(screen.getByText(/Anxious/i)).toBeInTheDocument()
      expect(screen.getByText(/Mock test performance/i)).toBeInTheDocument()
      expect(screen.getByText(/You are doing great/i)).toBeInTheDocument()
    })
  })

  it('shows error banner when analyzeJournal throws', async () => {
    analyzeJournal.mockRejectedValueOnce(new Error('edge_function_error'))

    const { default: Journal } = await import('../components/Journal')
    render(<Journal />)

    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: /Mood: Good/i }))
    await user.type(
      screen.getByRole('textbox', { name: /journal entry/i }),
      'I am feeling very stressed about my upcoming exams today and cannot focus at all.'
    )
    await user.click(screen.getByRole('button', { name: /analyze/i }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
      expect(screen.getByText(/Aura is taking a moment/i)).toBeInTheDocument()
    })
  })
})
