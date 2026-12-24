const express = require('express');
const mongoose = require('mongoose');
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

// Server-side MongoDB aggregation pipeline instead of loading all plays into Node memory
router.get('/stats', async (req, res, next) => {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const userObjectId = new mongoose.Types.ObjectId(req.userId);

    const [agg] = await PlayHistory.aggregate([
      { $match: { user: userObjectId, playedAt: { $gte: sevenDaysAgo } } },
      {
        $facet: {
          total: [{ $count: 'count' }],
          topArtists: [
            { $match: { 'track.artist': { $exists: true, $ne: '' } } },
            { $group: { _id: '$track.artist', plays: { $sum: 1 } } },
            { $sort: { plays: -1 } },
            { $limit: 5 },
            { $project: { _id: 0, name: '$_id', plays: 1 } },
          ],
          topGenres: [
            { $match: { 'track.genre': { $exists: true, $ne: '' } } },
            { $group: { _id: '$track.genre', plays: { $sum: 1 } } },
            { $sort: { plays: -1 } },
            { $limit: 5 },
            { $project: { _id: 0, name: '$_id', plays: 1 } },
          ],
        },
      },
    ]);

    return res.json({
      weeklyPlays: agg?.total?.[0]?.count || 0,
      topArtists: agg?.topArtists || [],
      topGenres: agg?.topGenres || [],
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
