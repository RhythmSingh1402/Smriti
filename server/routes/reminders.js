const express = require('express');
const router = express.Router();
const reminderService = require('../services/reminderService');

// Get pending reminders
router.get('/pending', (req, res) => {
  try {
    const reminders = reminderService.getPending();
    res.json({ success: true, data: reminders });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get upcoming reminders
router.get('/upcoming', (req, res) => {
  try {
    const reminders = reminderService.getUpcoming();
    res.json({ success: true, data: reminders });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get overdue reminders
router.get('/overdue', (req, res) => {
  try {
    const reminders = reminderService.getOverdue();
    res.json({ success: true, data: reminders });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create reminder
router.post('/', (req, res) => {
  try {
    const { event_id, message, remind_at } = req.body;
    if (!message || !remind_at) {
      return res.status(400).json({ success: false, error: 'Message and remind_at are required' });
    }
    const reminder = reminderService.create({ event_id, message, remind_at });
    res.status(201).json({ success: true, data: reminder });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Acknowledge reminder
router.put('/:id/acknowledge', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const reminder = reminderService.acknowledge(id);
    if (!reminder) {
      return res.status(404).json({ success: false, error: 'Reminder not found' });
    }
    res.json({ success: true, data: reminder });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Snooze reminder
router.put('/:id/snooze', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const minutes = parseInt(req.body.minutes) || 15;
    const reminder = reminderService.snooze(id, minutes);
    if (!reminder) {
      return res.status(404).json({ success: false, error: 'Reminder not found' });
    }
    res.json({ success: true, data: reminder });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Complete reminder
router.put('/:id/complete', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const reminder = reminderService.complete(id);
    if (!reminder) {
      return res.status(404).json({ success: false, error: 'Reminder not found' });
    }
    res.json({ success: true, data: reminder });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete reminder
router.delete('/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const result = reminderService.delete(id);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
