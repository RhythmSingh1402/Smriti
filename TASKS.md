# Smriti – Task Tracker

## Phase 1: Planning & Project Foundation

- [x] Inspect workspace and development tools
- [x] Create PROJECT_SPEC.md
- [x] Create TECHNICAL_DESIGN.md
- [x] Create TASKS.md with acceptance criteria
- [ ] Initialize Git repository
- [ ] Connect GitHub remote
- [ ] Create .gitignore
- [ ] Create .env.example
- [ ] Scaffold application (package.json, folder structure)
- [ ] Create Dockerfile
- [ ] Create docker-compose.yml
- [ ] Verify app starts without API keys
- [ ] Commit and push Phase 1

## Phase 2: Core Backend

- [ ] Set up SQLite database with schema
- [ ] Implement memory service (CRUD)
- [ ] Implement calendar service (CRUD + relative dates)
- [ ] Implement reminder service (create, snooze, acknowledge, complete)
- [ ] Implement medication & expense record categories
- [ ] Create REST API routes
- [ ] Add input validation and error handling
- [ ] Write backend tests
- [ ] Commit and push Phase 2

## Phase 3: Functional Frontend

- [ ] Set up React + Vite + Tailwind
- [ ] Create Layout with navigation
- [ ] Build Home screen (mic button, transcript, schedule, reminders)
- [ ] Build Memories screen (list, search, manage)
- [ ] Build Schedule screen (calendar, events, tasks)
- [ ] Build Settings screen
- [ ] Create onboarding flow
- [ ] Integrate with backend APIs
- [ ] Responsive & accessible design
- [ ] Commit and push Phase 3

## Phase 4: AI & Voice Integration

- [ ] Implement microphone recording (MediaRecorder API)
- [ ] Integrate Groq Whisper API for STT
- [ ] Integrate Google Gemini API for intent classification
- [ ] Implement browser Web Speech API fallback
- [ ] Build rule-based fallback AI engine
- [ ] Implement Text-to-Speech (Speech Synthesis API)
- [ ] Implement conversation context management
- [ ] Wire up complete voice pipeline
- [ ] Commit and push Phase 4

## Phase 5: Elderly-Specific Voice Intelligence

- [ ] Extended listening & pause handling
- [ ] Multilingual/mixed-language processing
- [ ] Personal vocabulary system
- [ ] Clarification & confirmation workflows
- [ ] Adjustable speech speed & volume
- [ ] Interactive spoken reminders
- [ ] Noise handling & graceful error recovery
- [ ] Anti-echo (mute mic during TTS)
- [ ] Commit and push Phase 5

## Phase 6: Final Integration & Testing

- [ ] End-to-end workflow testing
- [ ] Browser testing (visual & functional)
- [ ] Missing API key fallback testing
- [ ] Docker startup testing
- [ ] Persistence testing
- [ ] Accessibility improvements
- [ ] Bug fixing
- [ ] Complete README.md
- [ ] Commit and push Phase 6

## Phase 7: Optional Deployment

- [ ] Research free hosting options
- [ ] Deploy with user approval (if approved)

---

## Acceptance Criteria

### Memory System
- User can store a memory via voice → confirmed and persisted
- User can retrieve a memory via natural question → correct answer returned
- User can update a memory → old value preserved in history, new value active
- User can delete a memory → confirmation required, then soft-deleted
- Nonexistent memory query → "no record found" (never fabricated)

### Calendar
- Create event with relative date → correctly resolved to actual date
- Retrieve today's schedule → all events for today listed
- Modify event → updated in DB, confirmed to user
- Cancel event → marked cancelled, confirmed
- Daily briefing → appointments, tasks, medication, bills narrated

### Reminders
- Create reminder → scheduled and persisted
- Reminder fires → user notified visually and audibly
- Snooze → rescheduled for specified delay
- Complete → marked done
- Overdue on reopen → user notified of missed reminders
- Demo: can schedule reminder within 1 minute

### Medication & Expenses
- Log medication → stored with timestamp
- Query medication → shows recorded intake (not "you didn't take it")
- Log expense → stored with amount
- Query expense → shows matching records

### Voice Intelligence
- Hindi, English, Hinglish all understood
- Extended silence tolerance (elderly-friendly)
- Unclear input → polite clarification request
- TTS doesn't trigger mic
- Speech speed/volume adjustable
- Responses are short and respectful

### Hackathon Compliance
- `docker compose up` starts everything
- Opens on http://localhost:3000
- Works without .env file
- Works without API keys (fallback mode)
- 300+ lines of original code
- Comprehensive README
