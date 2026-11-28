const express = require('express');
const router = express.Router();
const speechService = require('../services/speechService');

// Transcribe audio
router.post('/transcribe', express.raw({ type: ['audio/*', 'application/octet-stream'], limit: '10mb' }), async (req, res) => {
  try {
    if (!req.body || req.body.length === 0) {
      return res.status(400).json({ success: false, error: 'No audio data provided' });
    }

    const vocabularyPrompt = speechService.getVocabularyPrompt();
    const result = await speechService.transcribe(req.body, {
      language: req.query.language || '',
      mimeType: req.headers['content-type'] || 'audio/webm',
      prompt: vocabularyPrompt || undefined
    });

    res.json({ success: result.success, data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
