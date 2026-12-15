const express = require('express');
const { searchTracks, getDiscoverFeed } = require('../services/musicProvider');
const { optionalAuth } = require('../middleware/auth');
const PlayHistory = require('../models/PlayHistory');
const Favorite = require('../models/Favorite');

const router = express.Router();

router.get('/search', async (req, res, next) => {
  try {
    const { q = '', genre = '', limit = 16, source = 'auto' } = req.query;
    const result = await searchTracks({ query: q, genre, limit, source });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.get('/discover', async (req, res, next) => {
  try {
    const source = req.query.source === 'audio' ? 'audio' : 'auto';
    const feed = await getDiscoverFeed({ source });
    return res.json(feed);
  } catch (err) {
    return next(err);
  }
});

router.get('/recommendations', optionalAuth, async (req, res, next) => {
  try {
    const source = req.query.source === 'audio' ? 'audio' : 'auto';
    let seedTerm = 'electronic chill';
    let basedOn = 'Fresh Picks';

    if (req.userId) {
      const [recentPlays, recentFavs] = await Promise.all([
        PlayHistory.find({ user: req.userId }).sort({ playedAt: -1 }).limit(12).lean(),
        Favorite.find({ user: req.userId }).sort({ addedAt: -1 }).limit(8).lean(),
      ]);

      const combined = [...recentPlays.map((p) => p.track), ...recentFavs.map((f) => f.track)];
      if (combined.length > 0) {
        const genreCounts = {};
        const artistCounts = {};
        for (const t of combined) {
          if (t?.genre) genreCounts[t.genre] = (genreCounts[t.genre] || 0) + 1;
          if (t?.artist) artistCounts[t.artist] = (artistCounts[t.artist] || 0) + 1;
        }
        const topGenre = Object.entries(genreCounts).sort((a, b) => b[1] - a[1])[0]?.[0];
        const topArtist = Object.entries(artistCounts).sort((a, b) => b[1] - a[1])[0]?.[0];

        if (topArtist && topGenre) {
          seedTerm = `${topGenre} ${topArtist}`;
          basedOn = `${topArtist} & ${topGenre}`;
        } else if (topGenre) {
          seedTerm = topGenre;
          basedOn = topGenre;
        } else if (topArtist) {
          seedTerm = topArtist;
          basedOn = topArtist;
        }
      }
    }

    const result = await searchTracks({ query: seedTerm, limit: 8, source });
    return res.json({
      tracks: result.tracks,
      basedOn,
      provider: result.provider,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
