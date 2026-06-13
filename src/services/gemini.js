import { supabase } from './supabase'
import mockResponse from '../data/mock_gemini_response.json'

const USE_MOCK = import.meta.env.VITE_USE_MOCK_GEMINI === 'true'

/**
 * Analyzes a journal entry via the Supabase Edge Function.
 * API key never touches client — proxied through gemini-analyze function.
 * @returns {{ stress_level, dominant_emotion, triggers, ai_summary, coping_advice }}
 */
export async function analyzeJournal({ journalText, moodScore, examName, userName }) {
  // Dev mode: return mock without calling Edge Function
  if (USE_MOCK) {
    await new Promise(r => setTimeout(r, 1500)) // simulate latency
    return mockResponse
  }

  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('auth_required')

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
  const res = await fetch(`${supabaseUrl}/functions/v1/gemini-analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ journalText, moodScore, examName, userName }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'edge_function_error')
  }

  const data = await res.json()
  if (data.error) throw new Error(data.error)
  return data
}

/**
 * Sends a chat message to Aura via the Edge Function.
 * @returns {{ reply: string }}
 */
export async function chatWithAura({ message, context, history }) {
  if (USE_MOCK) {
    await new Promise(r => setTimeout(r, 800))
    return {
      reply: "I hear you. Remember — every expert was once a beginner. Take a breath. You've prepared more than you realize. What specific topic is making you feel most anxious right now?"
    }
  }

  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('auth_required')

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
  const res = await fetch(`${supabaseUrl}/functions/v1/gemini-analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ mode: 'chat', message, context, history }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'chat_error')
  }

  const data = await res.json()
  if (data.error) throw new Error(data.error)
  return data
}
