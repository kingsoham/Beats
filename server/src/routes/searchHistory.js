const express = require('express');
const SearchHistory = require('../models/SearchHistory');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const items = await SearchHistory.find({ user: req.userId })
      .sort({ searchedAt: -1 })
      .limit(10)
      .lean();
    return res.json({ items });
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const raw = String(req.body?.query || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80);

    if (raw.length < 1) {
      return res.status(400).json({ error: 'Search query is required' });
    }

    const queryLower = raw.toLowerCase();
    const item = await SearchHistory.findOneAndUpdate(
      { user: req.userId, queryLower },
      { query: raw, queryLower, searchedAt: new Date() },
      { upsert: true, new: true }
    );

    // Keep at most 20 recent searches per user
    const overflow = await SearchHistory.find({ user: req.userId })
      .sort({ searchedAt: -1 })
      .skip(20)
      .select('_id')
      .lean();
    if (overflow.length > 0) {
      await SearchHistory.deleteMany({ _id: { $in: overflow.map((d) => d._id) } });
    }

    return res.status(201).json({ item });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await SearchHistory.findOneAndDelete({
      _id: req.params.id,
      user: req.userId,
    });
    if (!deleted) {
      return res.status(404).json({ error: 'Search history item not found' });
    }
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.delete('/', async (req, res, next) => {
  try {
    await SearchHistory.deleteMany({ user: req.userId });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
