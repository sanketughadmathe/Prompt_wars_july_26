# Aura — AI Exam Wellness Companion
### Implementation Documentation

> Built for Prompt Wars Hackathon · June 2026 · 2.5-hour scope

---

## 📋 Table of Contents
1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [Architecture](#3-architecture)
4. [Project Structure](#4-project-structure)
5. [Supabase Setup](#5-supabase-setup)
6. [Edge Function — Gemini Proxy](#6-edge-function--gemini-proxy)
7. [Frontend Components](#7-frontend-components)
8. [Design System](#8-design-system)
9. [Security Model](#9-security-model)
10. [Accessibility](#10-accessibility)
11. [Environment Variables](#11-environment-variables)
12. [Deployment](#12-deployment)
13. [Pre-Demo Checklist](#13-pre-demo-checklist)

---

## 1. Project Overview

**Aura** is a GenAI-powered student wellness companion for students preparing for high-stakes exams (JEE, NEET, SAT, UPSC, etc.). It addresses academic-induced stress, burnout, and self-doubt by:

- Analyzing free-form journal entries using **Google Gemini** to extract stress levels, dominant emotions, and hidden triggers
- Providing **hyper-personalized coping strategies** via conversational AI
- Offering an **adaptive breathing pacer** that adjusts its pattern based on the student's latest stress analysis
- Visualizing **mood and stress trends** over time via an SVG chart dashboard

---

## 2. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Vite + React 18 |
| Styling | Vanilla CSS (CSS Variables + Glassmorphism) |
| Authentication | Supabase Google OAuth |
| Database | Supabase PostgreSQL (with Row Level Security) |
| AI Engine | Google Gemini 1.5 Flash via Supabase Edge Function |
| Hosting | Vercel |
| Icons | Lucide React |
| Fonts | Outfit (Google Fonts) |

---

## 3. Architecture

```
Browser (React SPA)
    │
    ├── Supabase Auth (Google OAuth)
    │       └── User session → JWT
    │
    ├── Supabase DB (PostgreSQL + RLS)
    │       ├── public.profiles
    │       ├── public.journals
    │       └── public.chats
    │
    └── Supabase Edge Function: gemini-analyze
            │  (JWT verified, rate limited)
            └── Google Gemini 1.5 Flash API
                    (API key stored as Supabase secret — never in client)
```

**Key security principle**: Gemini API key lives exclusively in Supabase secrets. The client only ever holds the Supabase anon key (safe — protected by RLS). All AI calls are proxied through the Edge Function which validates the user's JWT before calling Gemini.

---

## 4. Project Structure

```
├── index.html                          # Root HTML + SEO meta + Google Fonts
├── vite.config.js                      # Vite configuration
├── package.json                        # Dependencies
├── .env.local                          # Local env vars (gitignored)
├── .env.example                        # Env template for reference
│
├── src/
│   ├── main.jsx                        # App entry point + AuthProvider wrapper
│   ├── App.jsx                         # View-state router + sticky nav + auth guards
│   ├── index.css                       # Global reset + shared utilities
│   │
│   ├── styles/
│   │   └── theme.css                   # CSS design tokens (colors, spacing, typography)
│   │
│   ├── context/
│   │   └── AuthContext.jsx             # Supabase session state + profile fetching
│   │
│   ├── services/
│   │   ├── supabase.js                 # Supabase client initialization
│   │   └── gemini.js                   # Edge Function caller (+ mock mode support)
│   │
│   ├── data/
│   │   └── mock_gemini_response.json   # Dev fixture for offline UI development
│   │
│   └── components/
│       ├── Auth/
│       │   ├── LoginPage.jsx           # Full-screen landing + Google OAuth button
│       │   └── Onboarding.jsx          # Student profile setup form
│       │
│       ├── shared/
│       │   ├── Loader.jsx              # Accessible spinner (role=status)
│       │   └── ErrorBanner.jsx         # Error code → friendly message mapper
│       │
│       ├── Dashboard.jsx               # Wellness index + SVG trend chart + countdown
│       ├── Journal.jsx                 # Mood selector + journal textarea + AI analysis
│       ├── ChatCompanion.jsx           # Empathetic AI chat with localStorage persistence
│       └── BreathingPacer.jsx          # Adaptive breathing animation + reduced-motion fallback
│
└── supabase/
    └── functions/
        └── gemini-analyze/
            └── index.ts                # Edge Function: JWT verify + rate limit + Gemini call
```

---

## 5. Supabase Setup

### Database Schema

Run the following SQL in the **Supabase SQL Editor**:

```sql
-- 1. PROFILES — extends Supabase auth.users
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  name text not null,
  target_exam text not null,
  exam_date date not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
alter table public.profiles enable row level security;
create policy "Own profile only"
  on public.profiles for all using (auth.uid() = id);

-- 2. JOURNALS — journaling entries + AI analysis output
create table public.journals (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  content text not null,
  mood_score int not null check (mood_score between 1 and 5),
  stress_level int not null check (stress_level between 1 and 10),
  dominant_emotion text not null,
  triggers text[] not null default '{}',
  ai_summary text not null,
  coping_advice text[] not null default '{}',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
alter table public.journals enable row level security;
create policy "Own journals only"
  on public.journals for all using (auth.uid() = user_id);

-- 3. CHATS — empathetic AI conversation history
create table public.chats (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  message text not null,
  sender text not null check (sender in ('user', 'aura')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
alter table public.chats enable row level security;
create policy "Own chats only"
  on public.chats for all using (auth.uid() = user_id);
```

### Google OAuth Setup

1. Go to Supabase Dashboard → **Authentication → Providers → Google**
2. Enable Google provider
3. Paste your **Client ID** and **Client Secret** from the `client_secret_*.json` file in the repo
4. Add redirect URL: `https://your-vercel-url.vercel.app` (update after deploy)

### Supabase Secret

The Gemini API key is stored as a Supabase secret (not in any `.env` file):
```bash
supabase secrets set gemini_api_key=your_gemini_api_key
```

---

## 6. Edge Function — Gemini Proxy

**File**: `supabase/functions/gemini-analyze/index.ts`  
**Deployed to**: `https://wcakirdefrvniauoqphw.supabase.co/functions/v1/gemini-analyze`

### What it does

1. **Validates JWT** from `Authorization` header — rejects unauthenticated requests
2. **Rate limits** — checks journal count for today; rejects if ≥ 10 Gemini calls
3. **Supports two modes**:
   - `analyze` — journal analysis → returns structured JSON with stress level, emotion, triggers, summary, coping advice
   - `chat` — conversational reply with student context injected into system prompt
4. **Strict JSON enforcement** — prompt instructs Gemini to return only JSON; client-side `try/catch` handles any parse failure with graceful fallback
5. **Strips markdown fences** — cleans any accidental \`\`\`json wrapping from Gemini output

### Gemini Prompt (analyze mode)

```
You are Aura, an empathetic student wellness AI.
Analyze this exam student's journal entry and respond ONLY with valid JSON matching this exact schema:
{
  "stress_level": <integer 1-10>,
  "dominant_emotion": "<one of: Calm | Anxious | Burnout | Panic | Self-Doubt | Motivated>",
  "triggers": ["<trigger1>", "<trigger2>"],
  "ai_summary": "<2-3 sentence empathetic summary>",
  "coping_advice": ["<advice1>", "<advice2>", "<advice3>"]
}
```

### Model Used
`gemini-1.5-flash` — chosen for speed and cost efficiency in a hackathon context.

---

## 7. Frontend Components

### `LoginPage.jsx`
- Full-screen dark landing page with animated background orbs (CSS keyframe + `prefers-reduced-motion` guard)
- Single CTA: **"Continue with Google"** → `supabase.auth.signInWithOAuth({ provider: 'google' })`
- Error state: inline `role="alert"` banner if OAuth fails

### `Onboarding.jsx`
- Collects: **Student Name**, **Target Exam** (dropdown: JEE / NEET / SAT / UPSC / CAT / GATE / Other), **Exam Date**
- Client-side validation: all fields required, date must be in the future
- On submit: `supabase.from('profiles').upsert(...)` → triggers `refreshProfile()` in AuthContext → auto-navigates to Dashboard
- Full `aria-required`, `aria-describedby`, `role="alert"` error messages

### `Dashboard.jsx`
- Fetches last **7 journal entries** (`.limit(7)`) — efficient, not unbounded
- **Exam Countdown** — days until exam, color-coded (green if >30 days, amber if closer)
- **Wellness Index** — average stress score over last 7 entries
- **Latest Emotion** chip from most recent journal
- **SVG Trend Chart** — custom-built line chart with gradient area fill, colored dots per stress severity, `role="img"` + descriptive `aria-label`
- **Quick Action cards** — navigate to Journal / Chat / Breathe

### `Journal.jsx`
- **Mood selector** — 5 emoji buttons, each with `aria-label` + `aria-pressed` state
- **Textarea** — min 20 chars enforced with live character counter + `aria-invalid`
- On **"Analyze with Aura"**:
  1. Button disables + shows spinner (`aria-busy`)
  2. Calls `analyzeJournal()` → Edge Function → Gemini
  3. Renders `AnalysisCard`: stress badge, emotion chip, trigger chips, AI summary, numbered coping tips
  4. Saves full entry + AI output to `public.journals`
- Error: `<ErrorBanner>` with code → friendly message mapping

### `ChatCompanion.jsx`
- **localStorage persistence** — chat stored per user ID (`aura_chat_{userId}`); survives page refresh
- **Context injection** — latest journal's `ai_summary` + `dominant_emotion` + `stress_level` prepended to system prompt
- **Quick Action chips** — 4 preset messages for common student needs
- **Typing indicator** — 3-dot bounce animation while Aura responds
- **Batch Supabase save** — `useEffect` cleanup writes localStorage messages to `public.chats` on component unmount
- `role="log"` + `aria-live="polite"` on message container

### `BreathingPacer.jsx`
- **Stress-adaptive mode selection**:
  - Stress ≥ 7 → **4-7-8 breathing** (longer exhale activates parasympathetic nervous system)
  - Stress < 7 → **Box breathing** (4-4-4-4, used by Navy SEALs for focus)
- Fetches latest stress level from Supabase on mount
- **Animation**: CSS `transform: scale()` synced to phase timer via `useEffect` + `setInterval`
- **`prefers-reduced-motion` fallback**: animation disabled; text-only counter renders instead
- **`aria-live="polite"`** region announces each phase change to screen readers
- Phase guide shows current active step with `aria-current="step"`

### `App.jsx`
- View-state router: `'login' | 'onboarding' | 'dashboard' | 'journal' | 'chat' | 'breathing'`
- Auth guards: no session → Login; session + no profile → Onboarding; both → Dashboard
- **Sticky glassmorphic nav bar** with active state indicators (`aria-current="page"`)
- Mobile responsive: nav labels hidden on small screens, emoji only

### Shared Components

**`Loader.jsx`** — `role="status"` + `aria-live="polite"` spinner with `.sr-only` label  
**`ErrorBanner.jsx`** — maps error codes to friendly messages; `role="alert"` for immediate screen reader announcement

---

## 8. Design System

### Color Palette

| Token | Value | Usage |
|---|---|---|
| `--bg-primary` | `#0A0E1A` | Page background |
| `--bg-secondary` | `#121829` | Card backgrounds |
| `--accent-calm` | `#10B981` | Calm / good stress (Emerald) |
| `--accent-stress` | `#F59E0B` | Medium stress (Amber) |
| `--accent-panic` | `#EF4444` | High stress (Red) |
| `--accent-ai` | `#6366F1` | AI / Aura brand (Indigo) |
| `--text-primary` | `#F1F5F9` | Main text |
| `--text-secondary` | `#94A3B8` | Secondary text |

### Glassmorphism
```css
background: rgba(255, 255, 255, 0.04);
backdrop-filter: blur(16px);
border: 1px solid rgba(255, 255, 255, 0.08);
box-shadow: 0 4px 32px rgba(0, 0, 0, 0.5);
```

### Typography
- **Font**: Outfit (Google Fonts) — weights 300–800
- Scale: xs (0.75rem) → 4xl (2.25rem) via CSS custom properties

### Animations
- `fadeInUp` — page/component entrance
- `orbFloat` — login page background orbs
- `pulseRing` — Aura avatar in chat header
- `typingBounce` — chat typing indicator
- All animations wrapped in `@media (prefers-reduced-motion: reduce)` guards

---

## 9. Security Model

| Threat | Mitigation |
|---|---|
| Gemini API key exposure | Stored as Supabase secret (`gemini_api_key`); only accessible in Edge Function runtime |
| Unauthorized DB access | Row Level Security on all 3 tables — users can only access their own rows |
| No password storage | Google OAuth only — zero credentials managed by app |
| SQL injection | Supabase SDK uses parameterized queries by default |
| Rate abuse | Edge Function checks today's journal count — max 10 Gemini calls/user/day |
| Anon key exposure | Safe by design — Supabase anon key is meant to be public; RLS is the protection layer |
| Client bundle secrets | No `VITE_GEMINI_*` variables — only Supabase URL + anon key in client bundle |

---

## 10. Accessibility

| Element | Implementation |
|---|---|
| Mood emoji buttons | `aria-label="Mood: Happy"` + `aria-pressed` |
| AI loading state | `role="status"` + `aria-live="polite"` |
| Error messages | `role="alert"` for assertive announcement |
| Breathing animation | `prefers-reduced-motion` fallback to text counter |
| Breathing phase | `aria-live="polite"` announces "Inhale… 4, 3, 2, 1" |
| Chat container | `role="log"` + `aria-live="polite"` |
| Chat input | `aria-label="Message Aura"` |
| SVG chart | `role="img"` + descriptive `aria-label` |
| Nav items | `aria-current="page"` on active link |
| Form fields | `aria-required`, `aria-describedby`, `aria-invalid` |
| Focus rings | Visible `:focus-visible` outline on all interactive elements |
| Color contrast | All text/background pairs target WCAG AA (≥ 4.5:1) |

---

## 11. Environment Variables

### Client (`.env.local`) — safe to be in client bundle
```env
VITE_SUPABASE_URL=https://wcakirdefrvniauoqphw.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...        # anon/public key only
VITE_USE_MOCK_GEMINI=false           # set to true for offline dev
```

### Supabase Secrets — server-only, never in client
```bash
supabase secrets set gemini_api_key=your_gemini_api_key
```

### Vercel Environment Variables
Set in Vercel Dashboard → Project → Settings → Environment Variables:
```
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

---

## 12. Deployment

### Vercel (Frontend)
```bash
npx vercel --prod
```
- Framework: **Vite**
- Build command: `npm run build`
- Output directory: `dist`
- Root directory: `./`

### Supabase Edge Function
```bash
supabase link --project-ref wcakirdefrvniauoqphw
supabase functions deploy gemini-analyze
supabase secrets set gemini_api_key=your_key
```

---

## 13. Pre-Demo Checklist

### Supabase (one-time setup)
- [ ] Run SQL schema (3 tables + RLS policies)
- [ ] Enable Google OAuth provider (Client ID + Secret from `client_secret_*.json`)
- [ ] Add Vercel deployment URL to Supabase Auth → URL Configuration → Redirect URLs
- [ ] Verify `gemini_api_key` secret is set: `supabase secrets list`
- [ ] Confirm Edge Function is deployed: `supabase functions list`

### Vercel
- [ ] `VITE_SUPABASE_URL` env var set
- [ ] `VITE_SUPABASE_ANON_KEY` env var set
- [ ] Production deployment successful

### Demo Flow Verification
- [ ] Sign in with Google → redirects correctly
- [ ] New user sees Onboarding → fills form → profile saved in `public.profiles`
- [ ] Dashboard loads → exam countdown correct
- [ ] Journal: write entry → Analyze → AI results display + saved to `public.journals`
- [ ] Dashboard after journal: SVG chart shows data point
- [ ] Chat: send message → Aura replies with context from journal
- [ ] Breathing: animation starts → correct mode for stress level
- [ ] Sign out → redirects to Login

### Quick Checks
- [ ] `npm run build` passes with zero errors ✅
- [ ] Run axe DevTools extension → zero critical a11y violations
- [ ] Test on mobile viewport (responsive layout)
