const express = require('express');
const Playlist = require('../models/Playlist');
const { requireAuth } = require('../middleware/auth');
const { sanitizeTrackPayload } = require('../utils/trackPayload');

const router = express.Router();

router.use(requireAuth);

async function findOwnedPlaylist(playlistId, userId) {
  const playlist = await Playlist.findById(playlistId);
  if (!playlist) {
    const err = new Error('Playlist not found');
    err.statusCode = 404;
    throw err;
  }
  if (playlist.owner.toString() !== userId) {
    const err = new Error('You do not have access to this playlist');
    err.statusCode = 403;
    throw err;
  }
  return playlist;
}

router.get('/', async (req, res, next) => {
  try {
    const playlists = await Playlist.find({ owner: req.userId })
      .sort({ updatedAt: -1 })
      .lean();
    return res.json({ playlists });
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, description = '', accentColor = 'coral' } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Playlist name is required' });
    }
    const playlist = await Playlist.create({
      owner: req.userId,
      name: String(name).trim(),
      description: String(description).trim(),
      accentColor,
    });
    return res.status(201).json({ playlist });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const playlist = await findOwnedPlaylist(req.params.id, req.userId);
    return res.json({ playlist });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const playlist = await findOwnedPlaylist(req.params.id, req.userId);
    const { name, description, accentColor } = req.body || {};

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ error: 'Playlist name cannot be empty' });
      }
      playlist.name = String(name).trim();
    }
    if (description !== undefined) {
      playlist.description = String(description).trim();
    }
    if (accentColor !== undefined) {
      playlist.accentColor = accentColor;
    }

    await playlist.save();
    return res.json({ playlist });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const playlist = await findOwnedPlaylist(req.params.id, req.userId);
    await playlist.deleteOne();
    return res.json({ ok: true, id: req.params.id });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/tracks', async (req, res, next) => {
  try {
    const playlist = await findOwnedPlaylist(req.params.id, req.userId);
    const track = sanitizeTrackPayload(req.body.track || req.body);

    const alreadyAdded = playlist.tracks.some((t) => t.trackId === track.trackId);
    if (!alreadyAdded) {
      playlist.tracks.push({ ...track, addedAt: new Date() });
      await playlist.save();
    }

    return res.status(201).json({ playlist });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id/tracks/:trackId', async (req, res, next) => {
  try {
    const playlist = await findOwnedPlaylist(req.params.id, req.userId);
    playlist.tracks = playlist.tracks.filter((t) => t.trackId !== req.params.trackId);
    await playlist.save();
    return res.json({ playlist });
  } catch (err) {
    return next(err);
  }
});

router.put('/:id/reorder', async (req, res, next) => {
  try {
    const playlist = await findOwnedPlaylist(req.params.id, req.userId);
    const { trackIds } = req.body || {};
    if (!Array.isArray(trackIds)) {
      return res.status(400).json({ error: 'trackIds array is required' });
    }

    const byId = new Map(playlist.tracks.map((t) => [t.trackId, t]));
    const reordered = [];
    for (const id of trackIds) {
      if (byId.has(id)) {
        reordered.push(byId.get(id));
        byId.delete(id);
      }
    }
    for (const remaining of byId.values()) {
      reordered.push(remaining);
    }

    playlist.tracks = reordered;
    await playlist.save();
    return res.json({ playlist });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
