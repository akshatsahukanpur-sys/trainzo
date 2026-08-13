const express = require('express');
const { User, UserHistory, SavedTrain, SavedPnr, TrainSchedule } = require('../models');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.get('/history', async (req, res) => {
  const history = UserHistory.find(req.user.id);

  res.json({
    history: history.map((h) => ({
      id: h.id,
      query: h.query,
      type: h.type,
      at: h.created_at ? new Date(h.created_at).getTime() : Date.now(),
    })),
  });
});

router.post('/history', async (req, res) => {
  const { query, type } = req.body || {};
  if (!query || typeof query !== 'string') {
    return res.status(400).json({ error: 'query is required' });
  }
  UserHistory.create({ userId: req.user.id, query: query.slice(0, 200), type: type || 'search' });
  res.status(201).json({ ok: true });
});

router.delete('/history/:id', async (req, res) => {
  const result = UserHistory.deleteOne({ id: req.params.id, userId: req.user.id });
  if (!result || result.changes === 0) return res.status(404).json({ error: 'History entry not found' });
  res.status(204).end();
});

router.get('/save-train', async (req, res) => {
  const saved = SavedTrain.find(req.user.id);
  const trainNumbers = saved.map((s) => s.train_number);

  const trains = saved
    .map((s) => {
      const sched = TrainSchedule.findByNumber(s.train_number);
      if (!sched) return null;
      return {
        number: s.train_number,
        name: sched.train_name,
        from: sched.from_code,
        to: sched.to_code,
        type: sched.type,
        createdAt: s.created_at,
      };
    })
    .filter(Boolean);

  res.json({ trains });
});

router.post('/save-train', async (req, res) => {
  const { trainNumber } = req.body || {};
  if (!trainNumber || !/^\d{4,6}$/.test(String(trainNumber))) {
    return res.status(400).json({ error: 'trainNumber is required' });
  }
  const exists = TrainSchedule.findByNumber(String(trainNumber));
  if (!exists) return res.status(404).json({ error: 'Train not found' });

  SavedTrain.create({ userId: req.user.id, trainNumber: String(trainNumber) });
  res.status(201).json({ ok: true });
});

router.delete('/save-train/:trainNumber', async (req, res) => {
  const result = SavedTrain.deleteOne({ userId: req.user.id, trainNumber: req.params.trainNumber });
  if (!result || result.changes === 0) return res.status(404).json({ error: 'Saved train not found' });
  res.status(204).end();
});

router.get('/save-pnr', async (req, res) => {
  const saved = SavedPnr.find(req.user.id);
  const pnrs = saved.map((s) => {
    let data = null;
    try { data = s.data ? JSON.parse(s.data) : null; } catch (e) { data = null; }
    return { pnr: s.pnr, data, createdAt: s.created_at };
  });
  res.json({ pnrs });
});

router.post('/save-pnr', async (req, res) => {
  const { pnr, data } = req.body || {};
  if (!pnr || !/^\d{10}$/.test(String(pnr))) {
    return res.status(400).json({ error: 'A valid 10-digit pnr is required' });
  }
  SavedPnr.create({
    userId: req.user.id,
    pnr: String(pnr),
    data: data ? JSON.stringify(data) : null,
  });
  res.status(201).json({ ok: true });
});

router.delete('/save-pnr/:pnr', async (req, res) => {
  const result = SavedPnr.deleteOne({ userId: req.user.id, pnr: req.params.pnr });
  if (!result || result.changes === 0) return res.status(404).json({ error: 'Saved PNR not found' });
  res.status(204).end();
});

router.put('/profile', async (req, res) => {
  const { name } = req.body || {};
  const user = User.findById(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'name must be a non-empty string' });
    }
    User.updateName(req.user.id, name.trim());
  }

  const updated = User.findById(req.user.id);
  res.json({ user: { id: updated.id, name: updated.name, email: updated.email, created_at: updated.created_at } });
});

module.exports = router;
