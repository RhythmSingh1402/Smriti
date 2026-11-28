const { getDb } = require('../database/db');

class ContextService {
  constructor() {
    this.maxContextLength = 10; // Keep last 10 exchanges
  }

  /**
   * Add a message to conversation context
   */
  addMessage(role, content, intent = null, entities = null) {
    const db = getDb();
    db.prepare(`
      INSERT INTO conversation_context (role, content, intent, entities)
      VALUES (?, ?, ?, ?)
    `).run(role, content, intent, entities ? JSON.stringify(entities) : null);

    // Prune old context
    this._pruneContext();
  }

  /**
   * Get recent conversation context
   */
  getRecentContext(limit = 6) {
    const db = getDb();
    const rows = db.prepare(`
      SELECT * FROM conversation_context
      ORDER BY created_at DESC
      LIMIT ?
    `).all(limit);
    return rows.reverse(); // Chronological order
  }

  /**
   * Get the last assistant response (for repeat functionality)
   */
  getLastResponse() {
    const db = getDb();
    return db.prepare(`
      SELECT content FROM conversation_context
      WHERE role = 'assistant'
      ORDER BY created_at DESC
      LIMIT 1
    `).get();
  }

  /**
   * Get the last user intent (for follow-up context)
   */
  getLastIntent() {
    const db = getDb();
    return db.prepare(`
      SELECT intent, entities, content FROM conversation_context
      WHERE role = 'user' AND intent IS NOT NULL
      ORDER BY created_at DESC
      LIMIT 1
    `).get();
  }

  /**
   * Clear conversation context
   */
  clear() {
    const db = getDb();
    db.prepare('DELETE FROM conversation_context').run();
  }

  /**
   * Prune old context messages
   */
  _pruneContext() {
    const db = getDb();
    const count = db.prepare('SELECT COUNT(*) as cnt FROM conversation_context').get().cnt;
    if (count > this.maxContextLength * 2) {
      db.prepare(`
        DELETE FROM conversation_context
        WHERE id NOT IN (
          SELECT id FROM conversation_context ORDER BY created_at DESC LIMIT ?
        )
      `).run(this.maxContextLength * 2);
    }
  }
}

module.exports = new ContextService();
