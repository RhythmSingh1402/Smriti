const { getDb } = require('../database/db');

class CalendarService {
  /**
   * Create a calendar event
   */
  createEvent(data) {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO calendar_events (title, description, event_date, event_time, end_time, category)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      data.title,
      data.description || null,
      data.event_date,
      data.event_time || null,
      data.end_time || null,
      data.category || 'appointment'
    );
    return this.getById(result.lastInsertRowid);
  }

  /**
   * Get event by ID
   */
  getById(id) {
    const db = getDb();
    return db.prepare('SELECT * FROM calendar_events WHERE id = ? AND is_cancelled = 0').get(id);
  }

  /**
   * Get events for a specific date
   */
  getEventsForDate(date) {
    const db = getDb();
    return db.prepare(`
      SELECT * FROM calendar_events
      WHERE event_date = ? AND is_cancelled = 0
      ORDER BY event_time ASC
    `).all(date);
  }

  /**
   * Get today's schedule
   */
  getTodaySchedule() {
    const today = this._getIndianDate();
    return this.getEventsForDate(today);
  }

  /**
   * Get events in a date range
   */
  getEventsInRange(startDate, endDate) {
    const db = getDb();
    return db.prepare(`
      SELECT * FROM calendar_events
      WHERE event_date >= ? AND event_date <= ? AND is_cancelled = 0
      ORDER BY event_date ASC, event_time ASC
    `).all(startDate, endDate);
  }

  /**
   * Get upcoming events (next 7 days)
   */
  getUpcoming(days = 7) {
    const today = this._getIndianDate();
    const end = this._addDays(today, days);
    return this.getEventsInRange(today, end);
  }

  /**
   * Get next upcoming event
   */
  getNextEvent() {
    const db = getDb();
    const now = this._getIndianDateTime();
    return db.prepare(`
      SELECT * FROM calendar_events
      WHERE is_cancelled = 0 AND is_completed = 0
        AND (event_date > date(?) OR (event_date = date(?) AND (event_time IS NULL OR event_time >= time(?))))
      ORDER BY event_date ASC, event_time ASC
      LIMIT 1
    `).get(now, now, now);
  }

  /**
   * Update an event
   */
  updateEvent(id, data) {
    const db = getDb();
    const fields = [];
    const params = [];

    if (data.title !== undefined) { fields.push('title = ?'); params.push(data.title); }
    if (data.description !== undefined) { fields.push('description = ?'); params.push(data.description); }
    if (data.event_date !== undefined) { fields.push('event_date = ?'); params.push(data.event_date); }
    if (data.event_time !== undefined) { fields.push('event_time = ?'); params.push(data.event_time); }
    if (data.end_time !== undefined) { fields.push('end_time = ?'); params.push(data.end_time); }
    if (data.category !== undefined) { fields.push('category = ?'); params.push(data.category); }
    if (data.is_completed !== undefined) { fields.push('is_completed = ?'); params.push(data.is_completed); }

    if (fields.length === 0) return this.getById(id);

    fields.push("updated_at = datetime('now')");
    params.push(id);

    db.prepare(`UPDATE calendar_events SET ${fields.join(', ')} WHERE id = ? AND is_cancelled = 0`).run(...params);
    return this.getById(id);
  }

  /**
   * Cancel an event
   */
  cancelEvent(id) {
    const db = getDb();
    db.prepare("UPDATE calendar_events SET is_cancelled = 1, updated_at = datetime('now') WHERE id = ?").run(id);
    return { cancelled: true, id };
  }

  /**
   * Mark event as completed
   */
  completeEvent(id) {
    const db = getDb();
    db.prepare("UPDATE calendar_events SET is_completed = 1, updated_at = datetime('now') WHERE id = ?").run(id);
    return this.getById(id);
  }

  /**
   * Search events by title
   */
  searchEvents(query) {
    const db = getDb();
    const searchTerm = `%${query}%`;
    return db.prepare(`
      SELECT * FROM calendar_events
      WHERE is_cancelled = 0
        AND (title LIKE ? OR description LIKE ?)
      ORDER BY event_date DESC
      LIMIT 20
    `).all(searchTerm, searchTerm);
  }

  /**
   * Generate daily briefing
   */
  getDailyBriefing() {
    const today = this._getIndianDate();
    const db = getDb();

    const events = this.getTodaySchedule();
    const medications = db.prepare(`
      SELECT * FROM memories
      WHERE is_active = 1 AND category = 'medication'
        AND date(created_at) = date(?)
      ORDER BY created_at DESC
    `).all(today);

    const upcoming = this.getUpcoming(3);

    return {
      date: today,
      events,
      medications,
      upcoming_events: upcoming.filter(e => e.event_date !== today),
      total_events: events.length
    };
  }

  /**
   * Get current Indian date (YYYY-MM-DD)
   */
  _getIndianDate() {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  }

  /**
   * Get current Indian datetime ISO string
   */
  _getIndianDateTime() {
    return new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }).replace(' ', 'T');
  }

  /**
   * Add days to a date string
   */
  _addDays(dateStr, days) {
    const d = new Date(dateStr);
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  }
}

module.exports = new CalendarService();
