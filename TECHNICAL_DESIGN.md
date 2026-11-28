# Smriti – Technical Design Document

## 1. Architecture Overview

```
┌─────────────────────────────────────────────────┐
│                   Browser Client                 │
│  ┌──────────┐ ┌──────────┐ ┌──────────────────┐ │
│  │MediaRec. │ │WebSpeech │ │ Speech Synthesis  │ │
│  │  API     │ │  API     │ │      API          │ │
│  └────┬─────┘ └────┬─────┘ └────────▲─────────┘ │
│       │             │                │           │
│  ┌────┴─────────────┴────────────────┴─────────┐ │
│  │          React Frontend (Vite + TW)         │ │
│  │  Home | Memories | Schedule | Settings      │ │
│  └──────────────────┬──────────────────────────┘ │
└─────────────────────┼───────────────────────────┘
                      │ REST API (JSON)
┌─────────────────────┼───────────────────────────┐
│          Express.js Backend (Node.js)            │
│  ┌────────────┐ ┌────────────┐ ┌──────────────┐ │
│  │  Speech    │ │    AI      │ │   Service    │ │
│  │  Service   │ │  Engine    │ │   Layer      │ │
│  │ (Groq API) │ │(Gemini API)│ │              │ │
│  └────────────┘ └────────────┘ └──────┬───────┘ │
│  ┌────────────┐ ┌────────────┐        │         │
│  │  Fallback  │ │  Fallback  │  ┌─────┴───────┐ │
│  │  STT       │ │  Rule-     │  │  Database   │ │
│  │  (passthru)│ │  Based AI  │  │  Layer      │ │
│  └────────────┘ └────────────┘  └─────┬───────┘ │
└───────────────────────────────────────┼─────────┘
                                        │
                                   ┌────┴────┐
                                   │ SQLite  │
                                   │   DB    │
                                   └─────────┘
```

## 2. Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | React 18 + Vite | UI framework + build tool |
| Styling | Tailwind CSS | Utility-first CSS |
| Backend | Node.js + Express.js | REST API server |
| Database | SQLite (better-sqlite3) | Persistent storage |
| Primary STT | Groq Whisper API | Speech-to-text (multilingual) |
| Fallback STT | Web Speech API / text input | Browser-native recognition |
| Primary AI | Google Gemini API (Flash) | Intent classification + extraction |
| Fallback AI | Rule-based engine | Deterministic intent processing |
| TTS | Browser Speech Synthesis | Text-to-speech output |
| Container | Docker + Docker Compose | Deployment |
| VCS | Git + GitHub | Version control |

## 3. Folder Structure

```
smriti/
├── server/                    # Express.js backend
│   ├── index.js               # Entry point
│   ├── config.js              # Configuration & env vars
│   ├── database/
│   │   ├── init.js            # DB initialization & schema
│   │   └── db.js              # DB connection singleton
│   ├── services/
│   │   ├── memoryService.js   # Personal memory CRUD
│   │   ├── calendarService.js # Calendar event CRUD
│   │   ├── reminderService.js # Reminder management
│   │   ├── aiService.js       # Gemini AI integration
│   │   ├── fallbackAI.js      # Rule-based fallback
│   │   ├── speechService.js   # Groq Whisper integration
│   │   └── contextService.js  # Conversation context
│   ├── routes/
│   │   ├── memory.js          # /api/memories
│   │   ├── calendar.js        # /api/calendar
│   │   ├── reminders.js       # /api/reminders
│   │   ├── speech.js          # /api/speech
│   │   ├── ai.js              # /api/ai
│   │   └── settings.js        # /api/settings
│   └── middleware/
│       └── errorHandler.js    # Global error handling
├── client/                    # React frontend
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx
│   │   ├── components/
│   │   │   ├── Layout.jsx
│   │   │   ├── VoiceButton.jsx
│   │   │   ├── TranscriptDisplay.jsx
│   │   │   ├── ScheduleCard.jsx
│   │   │   ├── MemoryCard.jsx
│   │   │   ├── ReminderCard.jsx
│   │   │   └── OnboardingFlow.jsx
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── Memories.jsx
│   │   │   ├── Schedule.jsx
│   │   │   └── Settings.jsx
│   │   ├── hooks/
│   │   │   ├── useVoiceRecorder.js
│   │   │   ├── useSpeechSynthesis.js
│   │   │   └── useReminders.js
│   │   ├── services/
│   │   │   └── api.js
│   │   └── utils/
│   │       ├── dateUtils.js
│   │       └── languageUtils.js
│   └── public/
│       └── favicon.ico
├── tests/
│   ├── memory.test.js
│   ├── calendar.test.js
│   ├── reminders.test.js
│   ├── fallbackAI.test.js
│   └── integration.test.js
├── data/                      # SQLite DB (gitignored)
├── Dockerfile
├── docker-compose.yml
├── .env.example
├── .gitignore
├── package.json               # Root package.json (workspace)
├── PROJECT_SPEC.md
├── TECHNICAL_DESIGN.md
├── TASKS.md
└── README.md
```

## 4. Database Schema

```sql
-- User profile and preferences
CREATE TABLE user_profile (
  id INTEGER PRIMARY KEY DEFAULT 1,
  name TEXT DEFAULT 'User',
  preferred_language TEXT DEFAULT 'hi',
  speech_rate REAL DEFAULT 1.0,
  speech_volume REAL DEFAULT 1.0,
  listening_duration INTEGER DEFAULT 10,
  onboarding_complete INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Personal memories
CREATE TABLE memories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  content TEXT NOT NULL,
  category TEXT DEFAULT 'general',
  -- categories: general, item_location, medication, expense, person, event_note
  subcategory TEXT,
  item_name TEXT,           -- for item_location: what item
  location TEXT,            -- for item_location: where
  amount REAL,              -- for expense: amount
  currency TEXT DEFAULT 'INR',
  tags TEXT,                -- JSON array of tags
  language TEXT DEFAULT 'hi',
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Calendar events
CREATE TABLE calendar_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT,
  event_date TEXT NOT NULL,  -- ISO date
  event_time TEXT,           -- HH:MM format
  end_time TEXT,
  category TEXT DEFAULT 'appointment',
  -- categories: appointment, task, birthday, bill, medication, other
  is_recurring INTEGER DEFAULT 0,
  recurrence_rule TEXT,
  is_completed INTEGER DEFAULT 0,
  is_cancelled INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Reminders
CREATE TABLE reminders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER,
  message TEXT NOT NULL,
  remind_at TEXT NOT NULL,   -- ISO datetime
  is_acknowledged INTEGER DEFAULT 0,
  is_snoozed INTEGER DEFAULT 0,
  snooze_until TEXT,
  snooze_count INTEGER DEFAULT 0,
  is_completed INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (event_id) REFERENCES calendar_events(id)
);

-- Personal vocabulary
CREATE TABLE vocabulary (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  word TEXT NOT NULL,
  category TEXT,  -- name, place, object, medicine, other
  frequency INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Conversation context (short-term)
CREATE TABLE conversation_context (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role TEXT NOT NULL,        -- 'user' or 'assistant'
  content TEXT NOT NULL,
  intent TEXT,
  entities TEXT,             -- JSON
  created_at TEXT DEFAULT (datetime('now'))
);
```

## 5. API Contracts

### Memory APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/memories | Store a new memory |
| GET | /api/memories | List memories (with filters) |
| GET | /api/memories/search?q= | Search memories |
| PUT | /api/memories/:id | Update a memory |
| DELETE | /api/memories/:id | Delete a memory (soft) |

### Calendar APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/calendar/events | Create event |
| GET | /api/calendar/events | List events (date range) |
| GET | /api/calendar/today | Get today's schedule |
| PUT | /api/calendar/events/:id | Update event |
| DELETE | /api/calendar/events/:id | Cancel event |
| GET | /api/calendar/briefing | Get daily briefing |

### Reminder APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/reminders | Create reminder |
| GET | /api/reminders/pending | Get pending reminders |
| PUT | /api/reminders/:id/acknowledge | Acknowledge |
| PUT | /api/reminders/:id/snooze | Snooze |
| PUT | /api/reminders/:id/complete | Mark complete |

### Speech & AI APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/speech/transcribe | Transcribe audio (Groq) |
| POST | /api/ai/process | Process text through AI pipeline |
| GET | /api/ai/status | Check AI service availability |

### Settings APIs

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/settings | Get user profile & settings |
| PUT | /api/settings | Update settings |
| GET | /api/settings/health | System health check |

## 6. AI Processing Pipeline

```
Audio Capture → Noise Processing → STT (Groq/WebSpeech/Text)
  → Transcript Display → AI Intent Classification (Gemini/Fallback)
  → Entity Extraction → Ambiguity Resolution → Confirmation
  → DB Operation → Response Generation → TTS → UI Update
```

### Intent Classification

The AI engine classifies user input into one of these intents:

| Intent | Example |
|--------|---------|
| STORE_MEMORY | "Maine chashma bedroom mein rakha hai" |
| RETRIEVE_MEMORY | "Mera chashma kahan hai?" |
| UPDATE_MEMORY | "Actually kitchen mein rakh diya" |
| DELETE_MEMORY | "Woh yaad delete kar do" |
| CREATE_EVENT | "Kal 5 baje doctor appointment" |
| UPDATE_EVENT | "Doctor ki appointment Tuesday ko" |
| CANCEL_EVENT | "Woh cancel kar do" |
| GET_DAILY_SCHEDULE | "Aaj ka schedule kya hai?" |
| CREATE_REMINDER | "15 minute baad yaad dilana" |
| SNOOZE_REMINDER | "Thodi der baad yaad dilana" |
| COMPLETE_TASK | "Ho gaya" / "Done" |
| LOG_MEDICATION | "Maine subah ki dawai le li" |
| LOG_EXPENSE | "Doodh wale ko 800 rupaye diye" |
| QUERY_RECORD | "Kya maine dawai li hai?" |
| CHANGE_VOICE_SETTINGS | "Dheere bolo" |
| REPEAT_RESPONSE | "Dobara batao" |
| GENERAL_CONVERSATION | General chat |
| CLARIFICATION | Providing additional info |

### Gemini Structured Output Schema

```json
{
  "intent": "STORE_MEMORY",
  "confidence": 0.95,
  "entities": {
    "item": "chashma",
    "location": "bedroom ki almari",
    "category": "item_location",
    "date": null,
    "time": null,
    "amount": null,
    "person": null
  },
  "requires_clarification": false,
  "clarification_question": null,
  "requires_confirmation": false,
  "response_language": "hi",
  "context_references": []
}
```

## 7. Fallback AI Engine

The rule-based fallback uses keyword matching and regex patterns:

- Hindi keywords: रखा, कहाँ, दवाई, रुपये, appointment, doctor, etc.
- English keywords: put, where, medicine, bill, appointment, etc.
- Date patterns: kal, aaj, parso, Monday-Sunday, next week
- Time patterns: X baje, morning, shaam, dopahar
- Amount patterns: X rupaye, Rs X, ₹X

Supports basic CRUD operations without external AI services.

## 8. Voice Interaction Flow

1. User presses mic button → listening state indicator
2. MediaRecorder captures audio (configurable silence detection)
3. Manual stop or auto-stop after extended silence
4. Audio sent to backend → Groq Whisper (or WebSpeech fallback)
5. Transcript displayed to user
6. Transcript sent through AI pipeline
7. Response generated and displayed
8. TTS speaks the response (mic auto-muted during playback)
9. After TTS completes, ready for next interaction

## 9. Deployment Architecture

```yaml
# docker-compose.yml
services:
  smriti:
    build: .
    ports:
      - "3000:3000"
    volumes:
      - smriti-data:/app/data
    env_file:
      - .env
    environment:
      - NODE_ENV=production
      - PORT=3000
      - TZ=Asia/Kolkata

volumes:
  smriti-data:
```

Single container serving both frontend (built static files) and backend.

## 10. Security Considerations

- API keys stored only on backend (never exposed to frontend)
- Parameterised SQL queries (no SQL injection)
- AI model cannot execute arbitrary SQL
- Input validation on all API endpoints
- No authentication needed (single-user prototype)
