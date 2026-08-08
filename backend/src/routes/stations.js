const express = require('express');
const { Station } = require('../models');

const router = express.Router();

router.get('/search', async (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  if (!q) return res.json({ stations: [] });

  const stations = Station.search(q);
  res.json({ stations: stations.map((s) => ({ code: s.code, name: s.name })) });
});

module.exports = router;
