const express = require('express');
const PlayHistory = require('../models/PlayHistory');
const { requireAuth } = require('../middleware/auth');
const { sanitizeTrackPayload } = require('../utils/trackPayload');

const router = express.Router();

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 24, 50);
    const history = await PlayHistory.find({ user: req.userId })
      .sort({ playedAt: -1 })
      .limit(limit)
      .lean();
    return res.json({ history });
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const track = sanitizeTrackPayload(req.body.track || req.body);
    const entry = await PlayHistory.create({
      user: req.userId,
      trackId: track.trackId,
      track,
    });
    return res.status(201).json({ entry });
  } catch (err) {
    return next(err);
  }
});

router.get('/stats', async (req, res, next) => {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const plays = await PlayHistory.find({
      user: req.userId,
      playedAt: { $gte: sevenDaysAgo },
    }).lean();

    const artistCounts = {};
    const genreCounts = {};
    for (const item of plays) {
      const artist = item.track?.artist;
      const genre = item.track?.genre;
      if (artist) artistCounts[artist] = (artistCounts[artist] || 0) + 1;
      if (genre) genreCounts[genre] = (genreCounts[genre] || 0) + 1;
    }

    const topArtists = Object.entries(artistCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, playsCount]) => ({ name, plays: playsCount }));

    const topGenres = Object.entries(genreCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, playsCount]) => ({ name, plays: playsCount }));

    return res.json({
      weeklyPlays: plays.length,
      topArtists,
      topGenres,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
