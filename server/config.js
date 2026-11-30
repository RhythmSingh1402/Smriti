const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const config = {
  port: parseInt(process.env.PORT) || 3000,
  timezone: process.env.TZ || 'Asia/Kolkata',
  nodeEnv: process.env.NODE_ENV || 'development',

  // API Keys (optional — app works without them)
  groqApiKey: process.env.GROQ_API_KEY || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',

  // Database
  dbPath: process.env.SMRITI_DB_PATH || path.resolve(__dirname, '..', 'data', 'smriti.db'),
  dataDir: path.resolve(__dirname, '..', 'data'),

  // AI availability
  get hasGroq() { return !!this.groqApiKey; },
  get hasGemini() { return !!this.geminiApiKey; },
  get aiMode() {
    if (this.hasGemini) return 'gemini';
    if (this.hasGroq) return 'groq';
    return 'fallback';
  },
  get sttMode() {
    if (this.hasGroq) return 'groq';
    return 'browser';
  }
};

module.exports = config;
