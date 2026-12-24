const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  searchTracks,
  getDiscoverFeed,
  resolveTrackStream,
  autocompleteSearch,
  getArtistDetails,
} = require('../services/musicProvider');
const { optionalAuth, requireAuth } = require('../middleware/auth');
const FollowedArtist = require('../models/FollowedArtist');
const env = require('../config/env');

const router = express.Router();

const upstreamLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many music requests. Please slow down and try again.' },
  skip: () => env.nodeEnv === 'test',
});

router.get('/autocomplete', upstreamLimiter, optionalAuth, async (req, res, next) => {
  try {
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=180');
    res.set('Vary', 'Authorization');
    const result = await autocompleteSearch({
      query: req.query.q || '',
      userId: req.userId,
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.get('/search', upstreamLimiter, optionalAuth, async (req, res, next) => {
  try {
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=180');
    res.set('Vary', 'Authorization');
    const { q = '', genre = '', language = '', limit = 16 } = req.query;
    const result = await searchTracks({
      query: q,
      genre,
      language,
      limit,
      userId: req.userId,
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.get('/artist/:artistId', upstreamLimiter, optionalAuth, async (req, res, next) => {
  try {
    res.set('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');
    res.set('Vary', 'Authorization');
    const artist = await getArtistDetails(req.params.artistId);
    if (!artist) {
      return res.status(404).json({ error: 'Artist not found' });
    }
    let isFollowed = false;
    if (req.userId) {
      const existing = await FollowedArtist.exists({
        user: req.userId,
        artistId: artist.artistId,
      });
      isFollowed = Boolean(existing);
    }
    return res.json({ artist: { ...artist, isFollowed } });
  } catch (err) {
    return next(err);
  }
});

router.post('/artist/:artistId/follow', requireAuth, async (req, res, next) => {
  try {
    const artistId = String(req.params.artistId || '').trim();
    if (!/^\d{3,16}$/.test(artistId)) {
      return res.status(400).json({ error: 'Invalid artistId' });
    }

    const existing = await FollowedArtist.findOne({ user: req.userId, artistId });
    if (existing) {
      await existing.deleteOne();
      return res.json({ followed: false });
    }

    const name = String(req.body?.name || 'Artist').trim().slice(0, 120);
    const image = String(req.body?.image || '').trim().slice(0, 400);
    await FollowedArtist.create({
      user: req.userId,
      artistId,
      name,
      image: /^https?:\/\//i.test(image) ? image : '',
    });
    return res.status(201).json({ followed: true });
  } catch (err) {
    return next(err);
  }
});

router.get('/stream/:trackId', upstreamLimiter, async (req, res, next) => {
  try {
    const resolved = await resolveTrackStream(req.params.trackId);
    if (!resolved) {
      return res.status(404).json({ error: 'Unable to refresh audio stream for this track' });
    }
    return res.json(resolved);
  } catch (err) {
    return next(err);
  }
});

router.get('/discover', async (_req, res, next) => {
  try {
    res.set('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');
    const feed = await getDiscoverFeed();
    return res.json(feed);
  } catch (err) {
    return next(err);
  }
});

router.get('/following', requireAuth, async (req, res, next) => {
  try {
    const artists = await FollowedArtist.find({ user: req.userId })
      .sort({ followedAt: -1 })
      .limit(12)
      .lean();
    return res.json({
      artists: artists.map((a) => ({
        id: a.artistId,
        name: a.name,
        image: a.image,
        description: 'Following',
      })),
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
