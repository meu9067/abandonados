const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { readItems, addItem, updateItem, deleteItem } = require('../lib/items');

// Render the admin page shell (data is then loaded client-side via fetch)
router.get('/', (req, res) => {
  res.render('admin', {
    title: 'Admin',
  });
});

// --- JSON API ---

// List items
router.get('/api/items', (req, res) => {
  res.json(readItems());
});

// Create
router.post('/api/items', (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Name is required' });
  }
  const items = addItem({ name: name.trim(), id: uuidv4() });
  res.status(201).json(items);
});

// Update
router.put('/api/items/:id', (req, res) => {
  const { id } = req.params;
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Name is required' });
  }
  const updated = updateItem(id, { name: name.trim() });
  if (!updated) {
    return res.status(404).json({ error: 'Item not found' });
  }
  res.json(readItems());
});

// Delete
router.delete('/api/items/:id', (req, res) => {
  const { id } = req.params;
  const items = deleteItem(id);
  res.json(items);
});

module.exports = router;
