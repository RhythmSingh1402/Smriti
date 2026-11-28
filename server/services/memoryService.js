const { getDb } = require('../database/db');

class MemoryService {
  /**
   * Store a new memory
   */
  store(data) {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO memories (content, original_input, category, subcategory, item_name, location, amount, currency, person_name, tags, language)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      data.content,
      data.original_input || data.content,
      data.category || 'general',
      data.subcategory || null,
      data.item_name || null,
      data.location || null,
      data.amount || null,
      data.currency || 'INR',
      data.person_name || null,
      data.tags ? JSON.stringify(data.tags) : null,
      data.language || 'hi'
    );

    // Update vocabulary if relevant words exist
    if (data.item_name) this._addVocabulary(data.item_name, 'object');
    if (data.person_name) this._addVocabulary(data.person_name, 'name');
    if (data.location) this._addVocabulary(data.location, 'place');

    return this.getById(result.lastInsertRowid);
  }

  /**
   * Get a memory by ID
   */
  getById(id) {
    const db = getDb();
    return db.prepare('SELECT * FROM memories WHERE id = ? AND is_active = 1').get(id);
  }

  /**
   * Search memories by query
   */
  search(query) {
    const db = getDb();
    const searchTerm = `%${query}%`;
    return db.prepare(`
      SELECT * FROM memories
      WHERE is_active = 1
        AND (content LIKE ? OR item_name LIKE ? OR location LIKE ? OR person_name LIKE ? OR tags LIKE ?)
      ORDER BY updated_at DESC
      LIMIT 20
    `).all(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
  }

  /**
   * Get all memories with optional filters
   */
  getAll(filters = {}) {
    const db = getDb();
    let query = 'SELECT * FROM memories WHERE is_active = 1';
    const params = [];

    if (filters.category) {
      query += ' AND category = ?';
      params.push(filters.category);
    }

    if (filters.item_name) {
      query += ' AND item_name LIKE ?';
      params.push(`%${filters.item_name}%`);
    }

    query += ' ORDER BY updated_at DESC';

    if (filters.limit) {
      query += ' LIMIT ?';
      params.push(filters.limit);
    } else {
      query += ' LIMIT 50';
    }

    return db.prepare(query).all(...params);
  }

  /**
   * Update a memory
   */
  update(id, data) {
    const db = getDb();
    const fields = [];
    const params = [];

    if (data.content !== undefined) { fields.push('content = ?'); params.push(data.content); }
    if (data.category !== undefined) { fields.push('category = ?'); params.push(data.category); }
    if (data.subcategory !== undefined) { fields.push('subcategory = ?'); params.push(data.subcategory); }
    if (data.item_name !== undefined) { fields.push('item_name = ?'); params.push(data.item_name); }
    if (data.location !== undefined) { fields.push('location = ?'); params.push(data.location); }
    if (data.amount !== undefined) { fields.push('amount = ?'); params.push(data.amount); }
    if (data.person_name !== undefined) { fields.push('person_name = ?'); params.push(data.person_name); }
    if (data.tags !== undefined) { fields.push('tags = ?'); params.push(JSON.stringify(data.tags)); }

    if (fields.length === 0) return this.getById(id);

    fields.push("updated_at = datetime('now')");
    params.push(id);

    db.prepare(`UPDATE memories SET ${fields.join(', ')} WHERE id = ? AND is_active = 1`).run(...params);
    return this.getById(id);
  }

  /**
   * Soft delete a memory
   */
  delete(id) {
    const db = getDb();
    db.prepare("UPDATE memories SET is_active = 0, updated_at = datetime('now') WHERE id = ?").run(id);
    return { deleted: true, id };
  }

  /**
   * Find the most relevant memory for an item
   */
  findByItem(itemName) {
    const db = getDb();
    const searchTerm = `%${itemName}%`;
    return db.prepare(`
      SELECT * FROM memories
      WHERE is_active = 1
        AND (item_name LIKE ? OR content LIKE ?)
      ORDER BY updated_at DESC
      LIMIT 5
    `).all(searchTerm, searchTerm);
  }

  /**
   * Get medication records
   */
  getMedication(filters = {}) {
    const db = getDb();
    let query = "SELECT * FROM memories WHERE is_active = 1 AND category = 'medication'";
    const params = [];

    if (filters.date) {
      query += " AND date(created_at) = date(?)";
      params.push(filters.date);
    }

    query += ' ORDER BY created_at DESC LIMIT 20';
    return db.prepare(query).all(...params);
  }

  /**
   * Get expense records
   */
  getExpenses(filters = {}) {
    const db = getDb();
    let query = "SELECT * FROM memories WHERE is_active = 1 AND category = 'expense'";
    const params = [];

    if (filters.date) {
      query += " AND date(created_at) = date(?)";
      params.push(filters.date);
    }

    query += ' ORDER BY created_at DESC LIMIT 20';
    return db.prepare(query).all(...params);
  }

  /**
   * Add a word to personal vocabulary
   */
  _addVocabulary(word, category) {
    if (!word || word.length < 2) return;
    const db = getDb();
    try {
      db.prepare(`
        INSERT INTO vocabulary (word, category) VALUES (?, ?)
        ON CONFLICT(word) DO UPDATE SET frequency = frequency + 1
      `).run(word.toLowerCase(), category);
    } catch (e) {
      // Ignore vocabulary errors
    }
  }
}

module.exports = new MemoryService();
