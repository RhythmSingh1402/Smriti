const express = require('express');
const router = express.Router();
const memoryService = require('../services/memoryService');

// Get all memories
router.get('/', (req, res) => {
  try {
    const filters = {
      category: req.query.category,
      item_name: req.query.item,
      limit: req.query.limit ? parseInt(req.query.limit) : undefined
    };
    const memories = memoryService.getAll(filters);
    res.json({ success: true, data: memories });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Search memories
router.get('/search', (req, res) => {
  try {
    const query = req.query.q;
    if (!query) {
      return res.status(400).json({ success: false, error: 'Search query is required' });
    }
    const memories = memoryService.search(query);
    res.json({ success: true, data: memories });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get medication records
router.get('/medication', (req, res) => {
  try {
    const records = memoryService.getMedication({ date: req.query.date });
    res.json({ success: true, data: records });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get expense records
router.get('/expenses', (req, res) => {
  try {
    const records = memoryService.getExpenses({ date: req.query.date });
    res.json({ success: true, data: records });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Store a new memory
router.post('/', (req, res) => {
  try {
    const { content, category, item_name, location, amount, person_name, language, tags, original_input } = req.body;
    if (!content) {
      return res.status(400).json({ success: false, error: 'Content is required' });
    }
    const memory = memoryService.store({
      content, category, item_name, location, amount, person_name, language, tags, original_input
    });
    res.status(201).json({ success: true, data: memory });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update a memory
router.put('/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const existing = memoryService.getById(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Memory not found' });
    }
    const updated = memoryService.update(id, req.body);
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete a memory
router.delete('/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const existing = memoryService.getById(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Memory not found' });
    }
    const result = memoryService.delete(id);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
