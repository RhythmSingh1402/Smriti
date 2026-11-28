# Smriti – Project Specification

## 1. Product Vision

**Smriti** is a multilingual, voice-first personal memory and daily life companion designed specifically for elderly individuals in India who experience age-related forgetfulness or difficulty using conventional digital applications.

It acts as an extension of their personal memory — allowing them to remember information, retrieve forgotten details, manage daily schedules, and receive interactive reminders entirely through natural conversations.

## 2. Target Users

- Elderly individuals (60+) in India
- People experiencing age-related forgetfulness
- Users who find traditional apps/interfaces difficult to use
- Hindi, English, and Hinglish speakers

## 3. Core Problem Statement

Elderly individuals often struggle with:
- Remembering where they placed everyday items
- Tracking medication schedules
- Managing appointments and daily routines
- Using complex smartphone interfaces
- Keeping track of household expenses and bills

Existing voice assistants expect users to adapt to technology. Smriti adapts to elderly users instead.

## 4. Core Features (Prototype Scope)

### A. Personal Memory System
- Store everyday information through natural speech
- Retrieve memories through natural questions
- Contextual corrections and updates
- Voice-based editing and deletion with confirmation
- Categories: general, medication, expenses, items/locations

### B. Calendar & Daily Planning
- Create/retrieve/modify/cancel events through voice
- Relative date interpretation (today, tomorrow, Monday, next week)
- Ambiguous date resolution via clarification
- Daily briefings (appointments, tasks, birthdays, medications, bills)
- Internal calendar (no external integration)
- Asia/Kolkata timezone

### C. Interactive Reminders
- Scheduled reminders (while app is open)
- Verbal acknowledge/snooze/complete/reschedule
- Persist reminder schedules and completion status
- Handle overdue reminders on reopen
- Demo-friendly: schedule within 1 minute

### D. Medication & Expense Records
- Lightweight categories within memory system
- Medication intake logging (not medical advice)
- Household expense tracking
- Clear distinction: "recorded" vs "verified" intake

## 5. Supported Languages
- Hindi
- English
- Hinglish (mixed Hindi and English)

## 6. Hackathon Context

**Event:** Scaler × Wispr Flow India Runs on Voice Hackathon
**Deadline:** 30 November 2026, 11:59 PM IST
**Key Requirements:**
- `docker compose up` starts everything
- Works without API keys (fallback mode)
- ~300+ lines of original code
- Comprehensive README
- Video demo capability

## 7. Success Criteria

See Definition of Done in the main prompt document (Section 14).
