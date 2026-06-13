# PRD: Aura — AI Exam Wellness Companion for Students

## 1. Executive Summary & Value Proposition
Aura is an empathetic, GenAI-powered wellness companion designed specifically for students preparing for high-stakes board exams and competitive entrance exams (e.g., JEE, NEET, SAT). Unlike general mental health trackers, Aura focuses on academic-induced stress, burnout, and self-doubt. It acts as an always-available digital companion that translates unstructured, open-ended journaling and mood logging into actionable stress-management strategies, real-time coping mechanisms, and adaptive mindfulness exercises.

---

## 2. Targeted Hackathon Scope (2.5-Hour Build)
To ensure high visual polish, complete functionality, and zero-bug deployment within 2.5 hours, the system utilizes **Vite + React** for the frontend, **Supabase** (PostgreSQL) for storing user profiles, journal entries, and chat sessions, and **Supabase Google OAuth** for student authentication.

### Key Features

1. **Google Auth & Onboarding**:
   - Secure sign-in via Google OAuth powered by Supabase.
   - Initial onboarding profile capturing target exam, exam date, and student name.

2. **Dynamic Mood & Journal Logger**:
   - Open-ended text area for students to write free-form journals.
   - Quick-select slider or interactive emoji icons for baseline mood representation (all icons include `aria-label` for screen readers).
   - Saves logs in Supabase to track long-term academic pressure profiles (queries limited to last 7 entries for efficiency).

3. **GenAI Stress Trigger & Pattern Analyzer**:
   - Translates unstructured journaling into structured insights using Gemini via **Supabase Edge Function** (API key never exposed to client).
   - Gemini prompt enforces strict JSON schema output; client includes `try/catch` with graceful fallback UI on parse failure.
   - Uncovers:
     - **Stress Level** (1–10 scale).
     - **Dominant Emotion** (e.g., Burnout, Panic, Self-Doubt, Calm).
     - **Hidden Triggers** (e.g., peer pressure, mock test performance, time management, sleep debt).
     - **Empathetic AI Summary & Coping Recommendations**.
   - Custom SVG-based dashboard to visualize stress trends and mood variations.

4. **Hyper-Personalized Empathetic Chat Companion**:
   - An always-accessible chat interface with "Aura".
   - Aura is pre-loaded with the student's current journal context to provide contextual advice.
   - Chat history stored in `localStorage` for MVP (avoids high-write-volume DB calls); persisted to Supabase `chats` only on session end.
   - Quick Action buttons (with `aria-label` attributes):
     - *"Help, I'm panicking about a mock test!"*
     - *"Give me a 2-minute study break exercise"*
     - *"Boost my motivation"*

5. **Interactive Breathing & Mindfulness Pacer**:
   - A visual, interactive breathing circle guided by CSS animations.
   - Guides the user through a calming 4-4-4 (Box Breathing) or 4-7-8 breathing pattern.
   - Dynamically adapts its visualization speed based on the student's stress analysis.
   - Respects `prefers-reduced-motion` media query — falls back to text-only phase counter for users with motion sensitivity.
   - Includes audible phase labels via `aria-live="polite"` region for screen reader support.

---

## 3. UI/UX Design System & Aesthetics
*To win the hackathon, the UI must feel modern, premium, and calming.*
- **Color Palette (Calming Dark Mode)**:
  - Deep Navy/Indigo background (`#0A0E1A`, `#121829`)
  - Accent colors: Emerald Green for Calm (`#10B981`), Amber/Orange for Stress (`#F59E0B`), Cool Indigo for AI (`#6366F1`)
  - All color combinations must meet **WCAG AA contrast ratio (≥ 4.5:1)** for text.
- **Theme**: Glassmorphic cards with subtle backdrops, soft neon glow borders, and elegant typography (e.g., *Inter* or *Outfit* via Google Fonts).
- **Animations**: Smooth fade-ins, scaling hover effects, and a pulsing breathing circle — all wrapped in `@media (prefers-reduced-motion: reduce)` fallbacks.

---

## 4. Technical Stack
- **Frontend Framework**: Vite + React
- **Styling**: Vanilla CSS (CSS Variables & Glassmorphism)
- **Database/Auth**: Supabase Database (PostgreSQL) + Supabase Google OAuth
- **AI Engine**: Google Gemini API via Supabase Edge Function (`gemini-analyze`) — key stored as Supabase secret, **never in client bundle**
- **Visuals/Icons**: SVG or Lucide React icons (all with `aria-label`)

---

## 5. Security Model

| Concern | Mitigation |
|---|---|
| Gemini API key exposure | Proxied via Supabase Edge Function; key stored as Supabase secret |
| Per-user data isolation | Row Level Security (RLS) on all 3 tables using `auth.uid()` |
| No password storage | Google OAuth only — no credentials managed by app |
| Input injection | All journal text treated as user data only; never interpolated into SQL (Supabase SDK parameterized queries) |
| Rate limiting | Edge Function checks `user_id` + timestamp; max 10 Gemini calls/user/day |

---

## 6. Efficiency Considerations

| Area | Strategy |
|---|---|
| Journal history queries | `.limit(7).order('created_at', { ascending: false })` — last 7 entries only |
| Chat persistence | Local state (`localStorage`) during session; single batch write to Supabase on unmount |
| SVG chart | Memoized with `useMemo`; only re-renders when journal array reference changes |
| Gemini calls | Debounced "Analyze" button (disabled while loading); no duplicate submissions |

---

## 7. Accessibility (A11y) Requirements

| Element | Requirement |
|---|---|
| Mood emoji icons | `aria-label="Mood: Happy"` etc. on each icon button |
| AI loading state | `role="status"` + `aria-live="polite"` on loader container |
| Breathing animation | `prefers-reduced-motion` fallback to text-only counter |
| Breathing phase text | `aria-live="polite"` region announces phase changes ("Inhale", "Hold", "Exhale") |
| Chat input | `aria-label="Message Aura"` on textarea |
| Quick Action buttons | Descriptive `aria-label` matching button intent |
| Color contrast | All text/background pairs verified at WCAG AA (≥ 4.5:1) |
| Focus management | Visible `:focus-visible` ring on all interactive elements |

---

## 8. Error Handling & Resilience

| Scenario | Handling |
|---|---|
| Gemini API failure | Show empathetic fallback: *"Aura is taking a moment — try again shortly."* |
| Gemini JSON parse failure | `try/catch` in Edge Function; return structured error; client shows fallback card |
| Supabase connection loss | Optimistic UI with local state; show banner "Saving offline — will sync shortly" |
| Auth session expired | Redirect to login with toast notification |
| Empty journal submission | Client-side validation with clear inline error message |

---

## 9. User Flows

1. **Google Login**: Student logs in securely using Google Auth.
2. **Onboarding**: Student inputs their name and target exam details (saved in Supabase `profiles`).
3. **Dashboard**:
   - High-level health index and visual graphs showing mood & stress trends over the last 7 entries.
   - Visual countdown to their exam.
4. **Journaling**:
   - Student writes open-ended entry, clicks "Analyze".
   - Button disables + loader animates (`role="status"`) while Edge Function processes via Gemini.
   - AI outputs structured triggers, emotional state, and immediate coping advice, saved in Supabase `journals`.
5. **Chatting**:
   - Empathetic AI interface for targeted conversation, study planning, or breathing guidance.
   - Conversation persisted locally; batch-saved to Supabase `chats` on exit.
6. **Breathing Exercise**:
   - Interactive modal/section where student follows the pulsing breathing bubble.
   - Motion-safe fallback for accessibility.

---

## 10. Environment Setup

### Required `.env.local` Variables
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
# Gemini API key stored as Supabase secret — NOT in .env
```

### Supabase Edge Function Secret
```bash
supabase secrets set GEMINI_API_KEY=your_gemini_api_key
```

> ⚠️ Never add `VITE_GEMINI_API_KEY` to `.env` — it will be bundled into the client JS and exposed publicly.

---

## 11. Testing Strategy (Hackathon Scope)

| Layer | Approach |
|---|---|
| Gemini mock | Local JSON fixture (`mock_gemini_response.json`) for UI dev without API dependency |
| Auth flow | Manual test: sign in → onboarding → dashboard redirect |
| Journal + AI | Submit test entry → verify Supabase `journals` row + AI fields populated |
| Error states | Temporarily disable Edge Function → verify fallback UI renders correctly |
| Accessibility | Run axe DevTools browser extension pass before final demo |
| Contrast check | Verify palette with WebAIM Contrast Checker |
