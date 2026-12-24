const express = require('express');
const Favorite = require('../models/Favorite');
const { requireAuth } = require('../middleware/auth');
const { sanitizeTrackPayload } = require('../utils/trackPayload');

const router = express.Router();

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const favorites = await Favorite.find({ user: req.userId })
      .sort({ addedAt: -1 })
      .lean();
    return res.json({ favorites });
  } catch (err) {
    return next(err);
  }
});

// Atomic upsert: avoids duplicate-key races under concurrent clicks
router.post('/', async (req, res, next) => {
  try {
    const track = sanitizeTrackPayload(req.body.track || req.body);
    const favorite = await Favorite.findOneAndUpdate(
      { user: req.userId, trackId: track.trackId },
      { $setOnInsert: { user: req.userId, trackId: track.trackId, track, addedAt: new Date() } },
      { upsert: true, new: true }
    );
    return res.status(201).json({ favorite, favorited: true });
  } catch (err) {
    return next(err);
  }
});

// Atomic toggle: delete first in a single operation; if absent, upsert atomically
router.post('/toggle', async (req, res, next) => {
  try {
    const track = sanitizeTrackPayload(req.body.track || req.body);
    const deleted = await Favorite.findOneAndDelete({
      user: req.userId,
      trackId: track.trackId,
    });
    if (deleted) {
      return res.json({ favorited: false, trackId: track.trackId });
    }
    const favorite = await Favorite.findOneAndUpdate(
      { user: req.userId, trackId: track.trackId },
      { $setOnInsert: { user: req.userId, trackId: track.trackId, track, addedAt: new Date() } },
      { upsert: true, new: true }
    );
    return res.status(201).json({ favorited: true, favorite, trackId: track.trackId });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:trackId', async (req, res, next) => {
  try {
    const deleted = await Favorite.findOneAndDelete({
      user: req.userId,
      trackId: req.params.trackId,
    });
    if (!deleted) {
      return res.status(404).json({ error: 'Favorite track not found' });
    }
    return res.json({ ok: true, trackId: req.params.trackId });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
