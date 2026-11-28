const { getDb } = require('./db');

function initializeDatabase() {
  const db = getDb();

  db.exec(`
    -- User profile and preferences
    CREATE TABLE IF NOT EXISTS user_profile (
      id INTEGER PRIMARY KEY DEFAULT 1,
      name TEXT DEFAULT 'User',
      preferred_language TEXT DEFAULT 'hi',
      speech_rate REAL DEFAULT 0.9,
      speech_volume REAL DEFAULT 1.0,
      listening_duration INTEGER DEFAULT 10,
      onboarding_complete INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Personal memories
    CREATE TABLE IF NOT EXISTS memories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      content TEXT NOT NULL,
      original_input TEXT,
      category TEXT DEFAULT 'general',
      subcategory TEXT,
      item_name TEXT,
      location TEXT,
      amount REAL,
      currency TEXT DEFAULT 'INR',
      person_name TEXT,
      tags TEXT,
      language TEXT DEFAULT 'hi',
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Calendar events
    CREATE TABLE IF NOT EXISTS calendar_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      event_date TEXT NOT NULL,
      event_time TEXT,
      end_time TEXT,
      category TEXT DEFAULT 'appointment',
      is_recurring INTEGER DEFAULT 0,
      recurrence_rule TEXT,
      is_completed INTEGER DEFAULT 0,
      is_cancelled INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Reminders
    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER,
      message TEXT NOT NULL,
      remind_at TEXT NOT NULL,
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
    CREATE TABLE IF NOT EXISTS vocabulary (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      word TEXT NOT NULL UNIQUE,
      category TEXT,
      frequency INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Conversation context (short-term)
    CREATE TABLE IF NOT EXISTS conversation_context (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      intent TEXT,
      entities TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Indexes
    CREATE INDEX IF NOT EXISTS idx_memories_category ON memories(category);
    CREATE INDEX IF NOT EXISTS idx_memories_active ON memories(is_active);
    CREATE INDEX IF NOT EXISTS idx_memories_item ON memories(item_name);
    CREATE INDEX IF NOT EXISTS idx_events_date ON calendar_events(event_date);
    CREATE INDEX IF NOT EXISTS idx_events_active ON calendar_events(is_cancelled);
    CREATE INDEX IF NOT EXISTS idx_reminders_time ON reminders(remind_at);
    CREATE INDEX IF NOT EXISTS idx_reminders_pending ON reminders(is_completed, is_acknowledged);
    CREATE INDEX IF NOT EXISTS idx_vocabulary_word ON vocabulary(word);
  `);

  // Insert default user profile if not exists
  const existing = db.prepare('SELECT id FROM user_profile WHERE id = 1').get();
  if (!existing) {
    db.prepare('INSERT INTO user_profile (id) VALUES (1)').run();
  }

  console.log('Database initialized successfully.');
}

module.exports = { initializeDatabase };
