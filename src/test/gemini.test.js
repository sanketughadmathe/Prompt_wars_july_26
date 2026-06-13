import { describe, it, expect, vi, beforeEach } from 'vitest'
import mockResponse from '../data/mock_gemini_response.json'

// Mock the supabase module
vi.mock('../services/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({
        data: {
          session: {
            access_token: 'mock-token-123',
          },
        },
      }),
    },
  },
}))

// Mock import.meta.env
vi.stubEnv('VITE_SUPABASE_URL', 'https://mock.supabase.co')
vi.stubEnv('VITE_USE_MOCK_GEMINI', 'false')

describe('analyzeJournal', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    global.fetch = vi.fn()
  })

  it('calls Edge Function with correct headers and body', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockResponse,
    })

    const { analyzeJournal } = await import('../services/gemini')

    const result = await analyzeJournal({
      journalText: 'I am very stressed about my upcoming JEE exam.',
      moodScore: 2,
      examName: 'JEE',
      userName: 'Aryan',
    })

    expect(fetch).toHaveBeenCalledOnce()
    const [url, options] = fetch.mock.calls[0]
    expect(url).toContain('/functions/v1/gemini-analyze')
    expect(options.method).toBe('POST')
    expect(options.headers['Authorization']).toBe('Bearer mock-token-123')

    const body = JSON.parse(options.body)
    expect(body.journalText).toBe('I am very stressed about my upcoming JEE exam.')
    expect(body.moodScore).toBe(2)
    expect(body.examName).toBe('JEE')
    expect(result).toEqual(mockResponse)
  })

  it('returns mock response when VITE_USE_MOCK_GEMINI is true', async () => {
    vi.stubEnv('VITE_USE_MOCK_GEMINI', 'true')
    vi.resetModules()

    const { analyzeJournal } = await import('../services/gemini')

    const result = await analyzeJournal({
      journalText: 'test',
      moodScore: 3,
      examName: 'NEET',
      userName: 'Priya',
    })

    expect(fetch).not.toHaveBeenCalled()
    expect(result.stress_level).toBeDefined()
    expect(result.dominant_emotion).toBeDefined()
    expect(Array.isArray(result.triggers)).toBe(true)
    expect(Array.isArray(result.coping_advice)).toBe(true)
  })

  it('throws error when Edge Function returns non-ok response', async () => {
    vi.stubEnv('VITE_USE_MOCK_GEMINI', 'false')
    vi.resetModules()

    global.fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'analysis_unavailable' }),
    })

    const { analyzeJournal } = await import('../services/gemini')

    await expect(
      analyzeJournal({ journalText: 'test', moodScore: 1, examName: 'SAT', userName: 'Sam' })
    ).rejects.toThrow('analysis_unavailable')
  })

  it('throws auth_required when no session exists', async () => {
    vi.stubEnv('VITE_USE_MOCK_GEMINI', 'false')
    vi.resetModules()

    const { supabase } = await import('../services/supabase')
    supabase.auth.getSession.mockResolvedValueOnce({ data: { session: null } })

    const { analyzeJournal } = await import('../services/gemini')

    await expect(
      analyzeJournal({ journalText: 'test', moodScore: 1, examName: 'JEE', userName: 'Aryan' })
    ).rejects.toThrow('auth_required')
  })
})
