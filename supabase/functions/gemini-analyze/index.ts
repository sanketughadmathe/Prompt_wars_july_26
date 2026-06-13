// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  try {
    // Verify user JWT
    const authHeader = req.headers.get("Authorization")
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "auth_required" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" }
      })
    }

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    )

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "auth_required" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" }
      })
    }

    const body = await req.json()
    const { mode = "analyze", journalText, moodScore, examName, userName, message, context, history } = body

    const geminiKey = Deno.env.get("gemini_api_key")
    if (!geminiKey) {
      return new Response(JSON.stringify({ error: "analysis_unavailable" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" }
      })
    }

    // Rate limiting: max 10 Gemini calls per user per day (for analyze mode)
    if (mode === "analyze") {
      const today = new Date().toISOString().split("T")[0]
      const { count } = await supabaseClient
        .from("journals")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("created_at", `${today}T00:00:00Z`)

      if ((count ?? 0) >= 10) {
        return new Response(JSON.stringify({ error: "rate_limit_exceeded" }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" }
        })
      }
    }

    let prompt = ""

    if (mode === "analyze") {
      prompt = `You are Aura, an empathetic student wellness AI.
Analyze this exam student's journal entry and respond ONLY with valid JSON matching this exact schema:
{
  "stress_level": <integer 1-10>,
  "dominant_emotion": "<one of: Calm | Anxious | Burnout | Panic | Self-Doubt | Motivated>",
  "triggers": ["<trigger1>", "<trigger2>"],
  "ai_summary": "<2-3 sentence empathetic summary>",
  "coping_advice": ["<advice1>", "<advice2>", "<advice3>"]
}

Student: ${userName}, preparing for ${examName}.
Mood self-report: ${moodScore}/5.
Journal entry: """${journalText}"""

Respond with ONLY the JSON object. No markdown, no explanation, no code fences.`
    } else {
      // Chat mode
      const historyText = (history || [])
        .map(h => `${h.role === "user" ? "Student" : "Aura"}: ${h.text}`)
        .join("\n")

      prompt = `You are Aura, a warm, empathetic AI wellness companion for exam students.
Context about this student: ${context || "No recent journal entry."}

Recent conversation:
${historyText}

Student now says: "${message}"

Respond as Aura in 2-4 sentences. Be empathetic, specific, and actionable. 
Respond with ONLY the JSON: { "reply": "<your response>" }
No markdown, no code fences.`
    }

    // Call Gemini API
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 1024 },
        }),
      }
    )

    if (!geminiRes.ok) {
      console.error("Gemini API error:", await geminiRes.text())
      return new Response(JSON.stringify({ error: "analysis_unavailable" }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" }
      })
    }

    const geminiData = await geminiRes.json()
    const rawText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text ?? ""

    if (mode === "chat") {
      let replyText = ""
      try {
        const cleaned = rawText.replace(/^```json?\s*/i, "").replace(/\s*```\s*$/, "").trim()
        const parsed = JSON.parse(cleaned)
        replyText = parsed.reply || cleaned
      } catch {
        replyText = rawText.trim()
      }
      return new Response(JSON.stringify({ reply: replyText }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      })
    }

    // Strict JSON parse with fallback for analyze mode
    let parsed
    try {
      // Strip any accidental markdown code fences
      const cleaned = rawText.replace(/^```json?\s*/i, "").replace(/\s*```\s*$/, "").trim()
      parsed = JSON.parse(cleaned)
    } catch {
      console.error("JSON parse failed:", rawText)
      return new Response(JSON.stringify({ error: "analysis_unavailable" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" }
      })
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    })

  } catch (err) {
    console.error("Edge function error:", err)
    return new Response(JSON.stringify({ error: "edge_function_error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" }
    })
  }
})
