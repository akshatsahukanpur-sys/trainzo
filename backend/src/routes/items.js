const express = require('express');
const { Item } = require('../models');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.get('/', async (req, res) => {
  const items = await Item.find({ userId: req.user.id }).sort({ createdAt: -1 });
  res.json({ items: items.map((i) => i.toJSON()) });
});

router.get('/:id', async (req, res) => {
  const item = await Item.findOne({ _id: req.params.id, userId: req.user.id });
  if (!item) return res.status(404).json({ error: 'Item not found' });
  res.json({ item: item.toJSON() });
});

router.post('/', async (req, res) => {
  const { title, description, completed } = req.body || {};

  if (!title || typeof title !== 'string') {
    return res.status(400).json({ error: 'title is required' });
  }

  const item = await Item.create({
    userId: req.user.id,
    title: title.trim(),
    description: description || null,
    completed: !!completed,
  });

  res.status(201).json({ item: item.toJSON() });
});

router.put('/:id', async (req, res) => {
  const existing = await Item.findOne({ _id: req.params.id, userId: req.user.id });
  if (!existing) return res.status(404).json({ error: 'Item not found' });

  const body = req.body || {};
  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim()) {
      return res.status(400).json({ error: 'title must be a non-empty string' });
    }
    existing.title = body.title.trim();
  }
  if (body.description !== undefined) existing.description = body.description;
  if (body.completed !== undefined) existing.completed = !!body.completed;

  await existing.save();
  res.json({ item: existing.toJSON() });
});

router.delete('/:id', async (req, res) => {
  const result = await Item.deleteOne({ _id: req.params.id, userId: req.user.id });
  if (result.deletedCount === 0) return res.status(404).json({ error: 'Item not found' });
  res.status(204).end();
});

module.exports = router;
