const { getDb } = require('../database/db');

class ReminderService {
  /**
   * Create a reminder
   */
  create(data) {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO reminders (event_id, message, remind_at)
      VALUES (?, ?, ?)
    `);
    const result = stmt.run(
      data.event_id || null,
      data.message,
      data.remind_at
    );
    return this.getById(result.lastInsertRowid);
  }

  /**
   * Get reminder by ID
   */
  getById(id) {
    const db = getDb();
    return db.prepare('SELECT * FROM reminders WHERE id = ?').get(id);
  }

  /**
   * Get pending reminders (due now or overdue)
   */
  getPending() {
    const db = getDb();
    const now = this._getIndianDateTime();
    return db.prepare(`
      SELECT r.*, ce.title as event_title, ce.event_date, ce.event_time
      FROM reminders r
      LEFT JOIN calendar_events ce ON r.event_id = ce.id
      WHERE r.is_completed = 0
        AND r.is_acknowledged = 0
        AND r.remind_at <= ?
        AND (r.is_snoozed = 0 OR (r.is_snoozed = 1 AND r.snooze_until <= ?))
      ORDER BY r.remind_at ASC
    `).all(now, now);
  }

  /**
   * Get all upcoming reminders
   */
  getUpcoming() {
    const db = getDb();
    return db.prepare(`
      SELECT r.*, ce.title as event_title, ce.event_date, ce.event_time
      FROM reminders r
      LEFT JOIN calendar_events ce ON r.event_id = ce.id
      WHERE r.is_completed = 0
      ORDER BY r.remind_at ASC
      LIMIT 20
    `).all();
  }

  /**
   * Acknowledge a reminder
   */
  acknowledge(id) {
    const db = getDb();
    db.prepare("UPDATE reminders SET is_acknowledged = 1, updated_at = datetime('now') WHERE id = ?").run(id);
    return this.getById(id);
  }

  /**
   * Snooze a reminder
   */
  snooze(id, minutes = 15) {
    const db = getDb();
    const snoozeUntil = this._addMinutes(minutes);
    db.prepare(`
      UPDATE reminders
      SET is_snoozed = 1, snooze_until = ?, snooze_count = snooze_count + 1,
          is_acknowledged = 0, updated_at = datetime('now')
      WHERE id = ?
    `).run(snoozeUntil, id);
    return this.getById(id);
  }

  /**
   * Mark reminder as completed
   */
  complete(id) {
    const db = getDb();
    db.prepare("UPDATE reminders SET is_completed = 1, updated_at = datetime('now') WHERE id = ?").run(id);

    // Also complete associated event if exists
    const reminder = this.getById(id);
    if (reminder && reminder.event_id) {
      db.prepare("UPDATE calendar_events SET is_completed = 1, updated_at = datetime('now') WHERE id = ?").run(reminder.event_id);
    }
    return reminder;
  }

  /**
   * Get overdue reminders
   */
  getOverdue() {
    const db = getDb();
    const now = this._getIndianDateTime();
    return db.prepare(`
      SELECT r.*, ce.title as event_title
      FROM reminders r
      LEFT JOIN calendar_events ce ON r.event_id = ce.id
      WHERE r.is_completed = 0 AND r.is_acknowledged = 0 AND r.remind_at < ?
      ORDER BY r.remind_at ASC
    `).all(now);
  }

  /**
   * Delete a reminder
   */
  delete(id) {
    const db = getDb();
    db.prepare('DELETE FROM reminders WHERE id = ?').run(id);
    return { deleted: true, id };
  }

  _getIndianDateTime() {
    return new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }).replace(' ', 'T');
  }

  _addMinutes(minutes) {
    const now = new Date();
    now.setMinutes(now.getMinutes() + minutes);
    return now.toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }).replace(' ', 'T');
  }
}

module.exports = new ReminderService();
