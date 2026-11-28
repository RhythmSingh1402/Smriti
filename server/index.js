const express = require('express');
const path = require('path');
const cors = require('cors');
const config = require('./config');
const { initializeDatabase } = require('./database/init');
const errorHandler = require('./middleware/errorHandler');

// Import routes
const memoryRoutes = require('./routes/memory');
const calendarRoutes = require('./routes/calendar');
const reminderRoutes = require('./routes/reminders');
const speechRoutes = require('./routes/speech');
const aiRoutes = require('./routes/ai');
const settingsRoutes = require('./routes/settings');

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// API routes
app.use('/api/memories', memoryRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/speech', speechRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/settings', settingsRoutes);

// Serve static frontend in production
const clientDistPath = path.resolve(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDistPath));

// SPA fallback — serve index.html for all non-API routes
app.get('/{*splat}', (req, res) => {
  const indexPath = path.join(clientDistPath, 'index.html');
  const fs = require('fs');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    // Dev mode — no built client yet
    res.json({
      name: 'Smriti',
      version: '1.0.0',
      description: 'Voice-First Personal Memory Companion for the Elderly',
      status: 'API running',
      ai_mode: config.aiMode,
      stt_mode: config.sttMode,
      endpoints: {
        health: '/api/settings/health',
        ai_status: '/api/ai/status',
        memories: '/api/memories',
        calendar: '/api/calendar/today',
        reminders: '/api/reminders/pending'
      }
    });
  }
});

// Error handler
app.use(errorHandler);

// Initialize and start
async function start() {
  try {
    // Initialize database
    initializeDatabase();

    // Start server
    app.listen(config.port, () => {
      console.log('');
      console.log('  ╔══════════════════════════════════════════════╗');
      console.log('  ║           🙏 Smriti is running! 🙏           ║');
      console.log('  ╠══════════════════════════════════════════════╣');
      console.log(`  ║  URL:      http://localhost:${config.port}            ║`);
      console.log(`  ║  AI Mode:  ${(config.aiMode).padEnd(31)}║`);
      console.log(`  ║  STT Mode: ${(config.sttMode).padEnd(31)}║`);
      console.log(`  ║  Gemini:   ${(config.hasGemini ? '✅ Available' : '❌ Not configured').padEnd(31)}║`);
      console.log(`  ║  Groq:     ${(config.hasGroq ? '✅ Available' : '❌ Not configured').padEnd(31)}║`);
      console.log('  ╚══════════════════════════════════════════════╝');
      console.log('');
      if (!config.hasGemini || !config.hasGroq) {
        console.log('  💡 Running in fallback mode. Add API keys to .env for full features.');
        console.log('');
      }
    });
  } catch (error) {
    console.error('Failed to start Smriti:', error);
    process.exit(1);
  }
}

start();
