const express = require('express');
const router = express.Router();
const calendarService = require('../services/calendarService');

// Get today's schedule
router.get('/today', (req, res) => {
  try {
    const events = calendarService.getTodaySchedule();
    res.json({ success: true, data: events });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get daily briefing
router.get('/briefing', (req, res) => {
  try {
    const briefing = calendarService.getDailyBriefing();
    res.json({ success: true, data: briefing });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get upcoming events
router.get('/upcoming', (req, res) => {
  try {
    const days = parseInt(req.query.days) || 7;
    const events = calendarService.getUpcoming(days);
    res.json({ success: true, data: events });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get next event
router.get('/next', (req, res) => {
  try {
    const event = calendarService.getNextEvent();
    res.json({ success: true, data: event });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Search events
router.get('/search', (req, res) => {
  try {
    const query = req.query.q;
    if (!query) {
      return res.status(400).json({ success: false, error: 'Search query is required' });
    }
    const events = calendarService.searchEvents(query);
    res.json({ success: true, data: events });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get events for date range
router.get('/events', (req, res) => {
  try {
    if (req.query.date) {
      const events = calendarService.getEventsForDate(req.query.date);
      return res.json({ success: true, data: events });
    }
    if (req.query.start && req.query.end) {
      const events = calendarService.getEventsInRange(req.query.start, req.query.end);
      return res.json({ success: true, data: events });
    }
    const events = calendarService.getUpcoming();
    res.json({ success: true, data: events });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create event
router.post('/events', (req, res) => {
  try {
    const { title, description, event_date, event_time, end_time, category } = req.body;
    if (!title || !event_date) {
      return res.status(400).json({ success: false, error: 'Title and event_date are required' });
    }
    // Validate date format
    if (!/^\d{4}-\d{2}-\d{2}$/.test(event_date)) {
      return res.status(400).json({ success: false, error: 'Invalid date format. Use YYYY-MM-DD' });
    }
    const event = calendarService.createEvent({ title, description, event_date, event_time, end_time, category });
    res.status(201).json({ success: true, data: event });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update event
router.put('/events/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const existing = calendarService.getById(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Event not found' });
    }
    const updated = calendarService.updateEvent(id, req.body);
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Cancel event
router.delete('/events/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const existing = calendarService.getById(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Event not found' });
    }
    const result = calendarService.cancelEvent(id);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Complete event
router.put('/events/:id/complete', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const result = calendarService.completeEvent(id);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
