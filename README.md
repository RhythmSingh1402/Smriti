# Smriti – Voice-First Personal Memory & Daily Life Companion for the Elderly

**Smriti** is a multilingual, voice-first personal memory and daily schedule assistant built specifically for elderly individuals in India. It adapts to slower speech, pauses, and mixed-language (**Hindi, English, and Hinglish**) conversations so users can store everyday memories, manage appointments, track medications and household expenses, and receive interactive spoken reminders without navigating complex app menus.

---

## Problem Statement & Target Users

Elderly individuals (60+) in India often experience age-related forgetfulness—misplacing everyday items, forgetting whether they took their morning medicine, or losing track of appointments and household bills. Conventional digital apps and voice assistants expect users to speak quickly, stick to one language, and tap through small UI controls.

**Smriti** reverses that burden:
- **Warm, high-contrast, elderly-friendly interface** with large tap targets and Devanagari support.
- **Extended listening intervals** (configurable 5–20 seconds) so users are never cut off mid-thought.
- **Natural Hindi, English, and Hinglish** support without manual language switching.
- **Zero-key offline fallback mode** so the entire application works out of the box.

---

## Core Features

1. **Personal Memory System**
   - Store everyday item locations, notes, and facts naturally (e.g., *"Maine apna chashma bedroom ki almari mein rakha hai"*).
   - Retrieve the latest confirmed memory without ever fabricating missing records.
   - Contextual updates and soft-deletion with explicit confirmation.
2. **Built-in Calendar & Daily Briefings**
   - Create, reschedule, and cancel events with relative date resolution (`aaj`, `kal`, `parso`, weekdays, `next week`) in `Asia/Kolkata`.
   - Automatic clarification when time or details are missing.
   - Spoken daily briefings summarizing today's appointments and tasks.
3. **Interactive Reminders**
   - Due and overdue reminder alerts while the app is open, read aloud automatically.
   - Verbal or one-tap **Done**, **Snooze (15 min)**, and **Acknowledge** controls.
   - Built-in **30-second Demo Reminder** button for quick live demonstrations.
4. **Medication & Household Expense Records**
   - Lightweight categories within the memory system (`medication`, `expense`).
   - Safe medication responses that distinguish *recorded intake* from *verified consumption* and never offer medical diagnoses or dosage advice.

---

## Architecture & Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Lucide Icons
- **Backend:** Node.js, Express.js (serves both REST APIs and production React build)
- **Database:** SQLite (`better-sqlite3`) persisted on a Docker volume (`/app/data/smriti.db`)
- **Primary Speech-to-Text:** Groq Whisper API (`whisper-large-v3-turbo`) via browser `MediaRecorder` with `noiseSuppression`, `echoCancellation`, and `autoGainControl`
- **Fallback Speech-to-Text:** Browser Web Speech API (`SpeechRecognition`) + accessible text input
- **Primary AI Engine:** Google Gemini Flash (`gemini-2.0-flash`) with structured JSON intent & entity extraction
- **Fallback AI Engine:** Deterministic rule-based Hindi/English/Hinglish intent classifier
- **Text-to-Speech:** Browser `SpeechSynthesis` API with adjustable speed, volume, replay, stop, and anti-echo mic muting

---

## Quick Start with Docker Compose (Recommended)

No local Node.js, npm, or database installation is required, and **no API keys or `.env` file are needed** to start:

```bash
docker compose up --build
```

Open **http://localhost:3000** in your browser.

---

## Local Development Setup

```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd client && npm install && cd ..

# Build frontend and start server on port 3000
npm run build
npm start
```

For hot-reload development (backend on `:3000`, Vite dev server on `:5173`):
```bash
npm run server:dev
# in another terminal:
npm run client:dev
```

---

## Optional API Configuration

Copy `.env.example` to `.env` if you want to enable cloud AI & Whisper transcription:

```env
PORT=3000
TZ=Asia/Kolkata
GROQ_API_KEY=your_groq_api_key
GEMINI_API_KEY=your_gemini_api_key
```

### AI-Powered Mode vs. Fallback Mode

| Capability | With API Keys | Without API Keys (Fallback Mode) |
|---|---|---|
| **Intent & Entity Parsing** | Google Gemini Flash (`gemini-2.0-flash`) | Rule-based Hindi/English/Hinglish engine |
| **Speech-to-Text** | Groq Whisper (`whisper-large-v3-turbo`) | Browser Web Speech API + Text input |
| **Database & Reminders** | SQLite (Full persistence) | SQLite (Full persistence) |
| **Text-to-Speech** | Browser `SpeechSynthesis` | Browser `SpeechSynthesis` |

---

## Supported Languages & Example Voice Commands

Smriti supports **Hindi**, **English**, and **Hinglish**:

- **Store Memory:** *"Maine apna chashma bedroom ki almari mein rakha hai."*
- **Retrieve Memory:** *"Mera chashma kahan hai?"* / *"Where are my glasses?"*
- **Update Memory:** *"Actually, maine chashma kitchen mein rakh diya hai."*
- **Create Event:** *"Kal shaam 5 baje doctor ke paas jaana hai."*
- **Reschedule Event:** *"Doctor ki appointment Tuesday ko kar do."*
- **Daily Schedule:** *"Aaj mujhe kya-kya karna hai?"*
- **Medication:** *"Maine subah ki BP ki dawai le li hai."* / *"Have I taken my morning medicine?"*
- **Expenses:** *"Aaj doodh wale ko 800 rupaye diye."*
- **Voice Controls:** *"Dheere bolo."* / *"Dobara batao."*

---

## Testing

Run the automated backend and fallback-AI test suite:

```bash
npm test
```

The test suite verifies memory CRUD, nonexistent memory safety, relative date resolution, event rescheduling, daily briefings, reminder snooze/completion, medication & expense logging, Hindi/English/Hinglish parsing, empty input handling, and SQLite persistence across restarts.

---

## Known Limitations & Third-Party Dependencies

- **Background Notifications:** Reminders work while the Smriti browser tab is open (no native mobile push service).
- **Browser Compatibility:** Web Speech Recognition fallback works best in Chromium-based browsers (Chrome/Edge); Firefox/Safari users can use Groq Whisper (with `GROQ_API_KEY`) or the built-in text input.
- **Third-Party APIs (Optional):**
  - **Google Gemini API:** Free tier available via Google AI Studio; subject to rate limits.
  - **Groq Whisper API:** Free tier available via Groq Console; subject to rate limits.
  - **App Startup:** 100% free and functional without any external API keys.
