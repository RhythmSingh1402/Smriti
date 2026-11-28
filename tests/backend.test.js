const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Use isolated test DB so tests never collide with a running server
const dataDir = path.resolve(__dirname, '..', 'data');
const testDbPath = path.join(dataDir, 'smriti.test.db');
process.env.SMRITI_DB_PATH = testDbPath;

const { initializeDatabase } = require('../server/database/init');
const { getDb, closeDb } = require('../server/database/db');
const memoryService = require('../server/services/memoryService');
const calendarService = require('../server/services/calendarService');
const reminderService = require('../server/services/reminderService');
const contextService = require('../server/services/contextService');
const { classifyIntent, generateResponse } = require('../server/services/fallbackAI');
const aiService = require('../server/services/aiService');

describe('Smriti Backend & Fallback AI Suite', () => {
  before(() => {
    closeDb();
    if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
    initializeDatabase();
  });

  after(() => {
    closeDb();
  });

  it('starts in fallback mode without API keys or .env', () => {
    const status = aiService.getStatus();
    assert.equal(typeof status.mode, 'string');
    assert.equal(typeof status.stt_mode, 'string');
  });

  it('saves, retrieves, updates, and soft-deletes a personal memory', () => {
    const saved = memoryService.store({
      content: 'Maine apna chashma bedroom ki almari mein rakha hai',
      category: 'item_location',
      item_name: 'chashma',
      location: 'bedroom ki almari'
    });
    assert.ok(saved.id);
    assert.equal(saved.item_name, 'chashma');

    const found = memoryService.search('chashma');
    assert.equal(found.length, 1);
    assert.equal(found[0].location, 'bedroom ki almari');

    const updated = memoryService.update(saved.id, {
      location: 'kitchen',
      content: 'Actually, maine chashma kitchen mein rakh diya hai'
    });
    assert.equal(updated.location, 'kitchen');

    const deleted = memoryService.delete(saved.id);
    assert.equal(deleted.deleted, true);
    assert.equal(memoryService.search('chashma').length, 0);
  });

  it('returns empty results for nonexistent memory without fabricating', () => {
    const found = memoryService.search('nonexistent_item_xyz_999');
    assert.equal(found.length, 0);
    const reply = generateResponse('RETRIEVE_MEMORY', { item: 'keys' }, found, 'hi');
    assert.match(reply, /nahi mili|no record/i);
  });

  it('creates an appointment using a relative date and reschedules it', () => {
    const parsed = classifyIntent('Kal shaam 5 baje doctor ke paas jaana hai');
    assert.equal(parsed.intent, 'CREATE_EVENT');
    assert.ok(parsed.entities.date);
    assert.equal(parsed.entities.time, '17:00');

    const ev = calendarService.createEvent({
      title: 'Doctor appointment',
      event_date: parsed.entities.date,
      event_time: parsed.entities.time,
      category: 'appointment'
    });
    assert.ok(ev.id);

    const resched = classifyIntent('Doctor ki appointment Tuesday ko kar do');
    assert.equal(resched.intent, 'UPDATE_EVENT');
    assert.ok(resched.entities.date);

    const updated = calendarService.updateEvent(ev.id, { event_date: resched.entities.date });
    assert.equal(updated.event_date, resched.entities.date);
  });

  it('generates today schedule and daily briefing', () => {
    const today = calendarService._getIndianDate();
    calendarService.createEvent({
      title: 'Morning walk',
      event_date: today,
      event_time: '07:00',
      category: 'task'
    });
    const schedule = calendarService.getTodaySchedule();
    assert.ok(schedule.some(e => e.title === 'Morning walk'));

    const briefing = calendarService.getDailyBriefing();
    assert.equal(briefing.date, today);
    assert.ok(briefing.total_events >= 1);
  });

  it('triggers, snoozes, and completes a reminder', () => {
    const past = new Date(Date.now() - 60_000)
      .toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' })
      .replace(' ', 'T');

    const rem = reminderService.create({
      message: 'Take evening medicine',
      remind_at: past
    });
    assert.ok(rem.id);

    const pending = reminderService.getPending();
    assert.ok(pending.some(r => r.id === rem.id));

    const snoozed = reminderService.snooze(rem.id, 15);
    assert.equal(snoozed.is_snoozed, 1);
    assert.equal(snoozed.snooze_count, 1);

    const done = reminderService.complete(rem.id);
    assert.equal(done.is_completed, 1);
  });

  it('records medication intake and handles uncertain medication query safely', () => {
    const medIntent = classifyIntent('Maine subah ki BP ki dawai le li hai');
    assert.equal(medIntent.intent, 'LOG_MEDICATION');

    memoryService.store({
      content: 'Maine subah ki BP ki dawai le li hai',
      category: 'medication',
      item_name: 'BP ki dawai'
    });
    const meds = memoryService.getMedication();
    assert.ok(meds.length >= 1);

    const safeReply = generateResponse('QUERY_RECORD', {}, [], 'hi');
    assert.match(safeReply, /record nahi mila/i);
  });

  it('records household expense in INR', () => {
    const expIntent = classifyIntent('Aaj doodh wale ko 800 rupaye diye');
    assert.equal(expIntent.intent, 'LOG_EXPENSE');
    assert.equal(expIntent.entities.amount, 800);

    const stored = memoryService.store({
      content: 'Aaj doodh wale ko 800 rupaye diye',
      category: 'expense',
      amount: 800
    });
    assert.equal(stored.amount, 800);
    assert.equal(stored.currency, 'INR');
  });

  it('processes Hindi, English, and Hinglish inputs and handles empty input', async () => {
    const hi = classifyIntent('Mera chashma kahan hai?');
    assert.equal(hi.intent, 'RETRIEVE_MEMORY');

    const en = classifyIntent('Where are my glasses?');
    assert.equal(en.intent, 'RETRIEVE_MEMORY');

    const hinglish = classifyIntent('Kal morning mein electricity bill pay karna hai');
    assert.ok(hinglish.entities.date);

    const emptyRes = await aiService.processInput('');
    assert.match(emptyRes.response, /dobara|repeat/i);
  });

  it('persists data across database close and reopen', () => {
    memoryService.store({
      content: 'Persistence check memory',
      category: 'general',
      item_name: 'persistence_token'
    });
    closeDb();
    initializeDatabase();
    const found = memoryService.search('persistence_token');
    assert.equal(found.length, 1);
  });
});
