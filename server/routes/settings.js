const express = require('express');
const router = express.Router();
const { getDb } = require('../database/db');
const config = require('../config');

// Get user settings
router.get('/', (req, res) => {
  try {
    const db = getDb();
    const profile = db.prepare('SELECT * FROM user_profile WHERE id = 1').get();
    res.json({ success: true, data: profile });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update user settings
router.put('/', (req, res) => {
  try {
    const db = getDb();
    const { name, preferred_language, speech_rate, speech_volume, listening_duration, onboarding_complete } = req.body;
    const fields = [];
    const params = [];

    if (name !== undefined) { fields.push('name = ?'); params.push(name); }
    if (preferred_language !== undefined) { fields.push('preferred_language = ?'); params.push(preferred_language); }
    if (speech_rate !== undefined) { fields.push('speech_rate = ?'); params.push(speech_rate); }
    if (speech_volume !== undefined) { fields.push('speech_volume = ?'); params.push(speech_volume); }
    if (listening_duration !== undefined) { fields.push('listening_duration = ?'); params.push(listening_duration); }
    if (onboarding_complete !== undefined) { fields.push('onboarding_complete = ?'); params.push(onboarding_complete); }

    if (fields.length === 0) {
      return res.status(400).json({ success: false, error: 'No fields to update' });
    }

    fields.push("updated_at = datetime('now')");
    params.push(1);

    db.prepare(`UPDATE user_profile SET ${fields.join(', ')} WHERE id = ?`).run(...params);
    const profile = db.prepare('SELECT * FROM user_profile WHERE id = 1').get();
    res.json({ success: true, data: profile });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Health check
router.get('/health', (req, res) => {
  try {
    const db = getDb();
    db.prepare('SELECT 1').get();
    res.json({
      success: true,
      data: {
        status: 'healthy',
        database: 'connected',
        ai_mode: config.aiMode,
        stt_mode: config.sttMode,
        gemini_available: config.hasGemini,
        groq_available: config.hasGroq,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      data: { status: 'unhealthy', error: error.message }
    });
  }
});

module.exports = router;
