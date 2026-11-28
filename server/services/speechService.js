const config = require('../config');

class SpeechService {
  constructor() {
    this.groqEndpoint = 'https://api.groq.com/openai/v1/audio/transcriptions';
  }

  /**
   * Transcribe audio using Groq Whisper API
   */
  async transcribe(audioBuffer, options = {}) {
    if (!config.hasGroq) {
      return {
        success: false,
        mode: 'browser',
        message: 'Groq API key not configured. Using browser speech recognition.'
      };
    }

    try {
      const mimeType = (options.mimeType || 'audio/webm').split(';')[0].trim();
      const ext = mimeType.includes('wav')
        ? 'wav'
        : mimeType.includes('ogg')
          ? 'ogg'
          : mimeType.includes('mp4')
            ? 'mp4'
            : 'webm';

      const formData = new FormData();
      const audioBlob = new Blob([audioBuffer], { type: mimeType });
      formData.append('file', audioBlob, `audio.${ext}`);
      formData.append('model', 'whisper-large-v3-turbo');
      if (options.language) {
        formData.append('language', options.language);
      }
      formData.append('response_format', 'verbose_json');

      if (options.prompt) {
        formData.append('prompt', options.prompt);
      }

      const response = await fetch(this.groqEndpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.groqApiKey}`
        },
        body: formData
      });

      if (!response.ok) {
        const error = await response.text();
        console.error('Groq API error:', error);
        return {
          success: false,
          mode: 'browser',
          message: 'Speech recognition service error. Using browser fallback.',
          error
        };
      }

      const result = await response.json();
      return {
        success: true,
        mode: 'groq',
        text: result.text,
        language: result.language,
        duration: result.duration,
        segments: result.segments
      };
    } catch (error) {
      console.error('Transcription error:', error.message);
      return {
        success: false,
        mode: 'browser',
        message: 'Speech recognition failed. Using browser fallback.',
        error: error.message
      };
    }
  }

  /**
   * Get personal vocabulary for transcription hints
   */
  getVocabularyPrompt() {
    try {
      const { getDb } = require('../database/db');
      const db = getDb();
      const words = db.prepare(`
        SELECT word FROM vocabulary
        ORDER BY frequency DESC
        LIMIT 50
      `).all();
      return words.map(w => w.word).join(', ');
    } catch {
      return '';
    }
  }
}

module.exports = new SpeechService();
