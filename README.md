# Aura — AI Exam Wellness Companion

Aura is a GenAI-powered student wellness companion designed to support students preparing for high-stakes entrance and board exams (such as JEE, NEET, SAT, UPSC, CAT). It translates unstructured, open-ended journaling and mood logs into personalized stress-management recommendations, real-time coping strategies, and interactive breathing pacing.

---

## 🚀 Live Demo
Access the deployed application at: **[Aura Wellness Companion](https://aura-wellness-rho.vercel.app)**

---

## 🌟 Key Features

1. **Empathetic Onboarding & Google Auth**
   - Secure authentication via Supabase Google OAuth.
   - Tailored student profiles featuring target exams and real-time exam countdowns.
   - "Skip Onboarding" flow auto-populating defaults to reduce login friction.

2. **AI-Powered Journal & Mood Analyzer**
   - Free-form daily journaling with a visual mood selector.
   - Deep analysis powered by Google Gemini (via Supabase Edge Functions) to identify stress scores (1–10), dominant emotions, hidden triggers, and personalized coping strategies.

3. **Contextual Chat Companion**
   - Direct conversational interface with Aura.
   - Pre-loaded with the student's latest journal insights for hyper-personalized, context-aware advice.
   - Pre-configured quick-action prompts (e.g., mock test anxiety, quick study breaks).

4. **Stress-Adaptive Breathing Pacer**
   - Visual breathing circle dynamically adjusts speed and technique according to the user's stress score:
     - **Stress ≥ 7**: 4-7-8 Breathing (promotes parasympathetic nervous system activation).
     - **Stress < 7**: 4-4-4-4 Box Breathing (improves alertness and focus).
   - Full accessibility features including screen reader announcements and a motion-safe text-based mode.

5. **Visual Progress & Analytics Dashboard**
   - Interactive custom SVG stress trend chart displaying historical data for the last 7 entries.
   - Quick access to all modules and live exam countdown alerts.

---

## 🛠 Tech Stack

| Component | Technology |
|---|---|
| **Frontend** | React 18 + Vite |
| **Styling** | Vanilla CSS (CSS Variables, Flexbox, CSS Grid, Glassmorphic effects) |
| **Authentication** | Supabase Google OAuth |
| **Database** | Supabase PostgreSQL with Row Level Security (RLS) |
| **AI Processing** | Google Gemini 1.5 Flash via Supabase Edge Function |
| **Testing** | Vitest + React Testing Library |
| **Icons** | Lucide React |

---

## 📊 System Architecture

```mermaid
sequenceDiagram
    autonumber
    actor Student as Student (React App)
    participant Edge as Supabase Edge Function<br/>(gemini-analyze)
    participant Gemini as Gemini 1.5 Flash API
    participant DB as Supabase DB (PostgreSQL)

    Student->>Edge: POST /gemini-analyze (JWT Auth Header + Journal Text)
    Note over Edge: 1. Validate User JWT<br/>2. Verify Rate Limits (<10/day)
    Edge->>Gemini: Send Prompt + Journal content (with secure Gemini API key)
    Gemini-->>Edge: Return structured analysis JSON
    Note over Edge: Parse, clean, and validate JSON schema
    Edge-->>Student: Return clean structured JSON
    Student->>DB: Write Journal Entry + AI Analysis (Protected by RLS)
    DB-->>Student: Confirm Save
```

---

## 📂 Project Structure

```
├── README.md                           # This file
├── PRD.md                              # Product Requirement Document
├── IMPLEMENTATION.md                   # Implementation Documentation
├── Problem_Statement.md                # Hackathon Problem Statement
├── index.html                          # Root HTML, SEO meta, Google Fonts
├── package.json                        # Frontend dependencies & scripts
├── vite.config.js                      # Vite configuration
├── vitest.config.js                    # Test suite runner config
│
├── src/
│   ├── main.jsx                        # App entry point
│   ├── App.jsx                         # Navigation router & state manager
│   ├── index.css                       # Global CSS & utilities
│   │
│   ├── styles/
│   │   └── theme.css                   # Color system & theme tokens
│   │
│   ├── context/
│   │   └── AuthContext.jsx             # Supabase Auth state provider
│   │
│   ├── services/
│   │   ├── supabase.js                 # Supabase client initializer
│   │   └── gemini.js                   # Client interface to Edge Function & Mocks
│   │
│   ├── components/
│   │   ├── Auth/
│   │   │   ├── LoginPage.jsx           # Landing & OAuth entry
│   │   │   └── Onboarding.jsx          # Student profile configuration
│   │   ├── shared/
│   │   │   ├── Loader.jsx              # Accessible spinner
│   │   │   ├── ErrorBanner.jsx         # Accessible error banner
│   │   │   └── OfflineBanner.jsx       # Network status monitor
│   │   ├── Dashboard.jsx               # SVG chart & countdowns
│   │   ├── Journal.jsx                 # Mood/Journal entry + AI trigger display
│   │   ├── ChatCompanion.jsx           # local-first chat interface
│   │   └── BreathingPacer.jsx          # Breathing pacer with a11y fallbacks
│   │
│   └── test/
│       ├── Journal.test.jsx            # Unit & integration tests for Journal
│       ├── components.test.jsx         # Shared component tests
│       ├── gemini.test.js              # Edge function caller tests
│       └── setup.js                    # Testing setup
│
└── supabase/
    └── functions/
        └── gemini-analyze/
            └── index.ts                # Supabase Edge Function code
```

---

## ⚙️ Setup & Local Installation

### 1. Prerequisites
- **Node.js** (v18+)
- **Supabase CLI** (for local development/deployment)

### 2. Clone and Install Dependencies
```bash
cd Prompt_wars_july_26
npm install
```

### 3. Environment Setup
Create a `.env.local` file in the root directory:
```env
VITE_SUPABASE_URL=https://your-supabase-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_USE_MOCK_GEMINI=false # Set to true to mock AI responses locally without API calls
```

---

## 🗄️ Supabase Configuration

### 1. Database Schema
Execute the following SQL in your Supabase SQL Editor:

```sql
-- 1. PROFILES Table
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  name text not null,
  target_exam text not null,
  exam_date date not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
alter table public.profiles enable row level security;
create policy "Own profile only" on public.profiles for all using (auth.uid() = id);

-- 2. JOURNALS Table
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
create policy "Own journals only" on public.journals for all using (auth.uid() = user_id);

-- 3. CHATS Table
create table public.chats (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  message text not null,
  sender text not null check (sender in ('user', 'aura')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
alter table public.chats enable row level security;
create policy "Own chats only" on public.chats for all using (auth.uid() = user_id);
```

### 2. Setup Gemini Secret
Store your Google Gemini API key as a secure secret in Supabase:
```bash
supabase secrets set gemini_api_key=your_google_gemini_api_key
```

### 3. Deploy Edge Function
Deploy the AI proxy function to Supabase:
```bash
supabase functions deploy gemini-analyze --project-ref your-project-id
```

---

## 🧪 Running Tests
Unit and integration tests are handled using Vitest.

To run the test suite once:
```bash
npm run test
```

To run the test suite in watch mode:
```bash
npm run test:watch
```

---

## 💡 Architectural Highlights

### ♿ Accessibility (A11y)
- **Screen Reader Support**: Active announcements via `aria-live="polite"`, semantic HTML, structured form labels, and descriptive `aria-label` tags for emoji selectors/SVG charts.
- **Motion Sensitivity**: Respects browser settings. Supports `@media (prefers-reduced-motion: reduce)` to stop floating backgrounds and replace breathing visuals with an accessible, text-based pacer.
- **Color Contrast**: Complies with WCAG AA standards (minimum contrast ratio ≥ 4.5:1).

### 🔒 Security First
- **Zero Exposed Keys**: Client relies on the public anonymous key. Google Gemini API keys reside securely inside Supabase Edge Function secrets.
- **Data Protection**: Strict PostgreSQL Row Level Security (RLS) restricts access to ensure students can only view or write their own data.
- **Rate-Limiting**: Edge function enforces a maximum of 10 Gemini analyses per user per day to prevent abuse.

### ⚡ Optimization & Resilience
- **Offline Syncing**: Detects internet dropouts and uses custom `OfflineBanner` to notify users. Retains local state and handles graceful fallbacks.
- **Local Chat Batching**: To prevent redundant database calls, Chat sessions are managed in `localStorage` and written in a single bulk transaction upon navigation/unmount.
- **Optimized Queries**: Limits journal loads to the latest 7 entries (`.limit(7)`) to ensure fast response times even as data grows.
