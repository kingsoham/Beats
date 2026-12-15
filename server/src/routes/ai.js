const express = require('express');
const { optionalAuth } = require('../middleware/auth');
const { getAiNextTracks, getTasteInsights } = require('../services/aiVibeEngine');

const router = express.Router();

router.post('/next-tracks', optionalAuth, async (req, res, next) => {
  try {
    const { currentTrack = null, excludeIds = [], source = 'auto' } = req.body || {};
    const effectiveSource = source === 'audio' ? 'audio' : 'auto';
    const result = await getAiNextTracks({
      currentTrack,
      userId: req.userId,
      excludeIds,
      source: effectiveSource,
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.get('/taste-profile', optionalAuth, async (req, res, next) => {
  try {
    const source = req.query.source === 'audio' ? 'audio' : 'auto';
    const insights = await getTasteInsights({ userId: req.userId, source });
    return res.json(insights);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
