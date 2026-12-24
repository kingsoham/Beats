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
    const { name, description, accentColor } = req.body || {};
    const update = {};

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ error: 'Playlist name cannot be empty' });
      }
      update.name = String(name).trim();
    }
    if (description !== undefined) {
      update.description = String(description).trim();
    }
    if (accentColor !== undefined) {
      update.accentColor = accentColor;
    }

    const updated = await Playlist.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId },
      { $set: update },
      { new: true, runValidators: true }
    );
    if (!updated) {
      // Throw proper 404 or 403
      await findOwnedPlaylist(req.params.id, req.userId);
    }
    return res.json({ playlist: updated });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await Playlist.findOneAndDelete({
      _id: req.params.id,
      owner: req.userId,
    });
    if (!deleted) {
      await findOwnedPlaylist(req.params.id, req.userId);
    }
    return res.json({ ok: true, id: req.params.id });
  } catch (err) {
    return next(err);
  }
});

// Atomic add: prevents duplicate tracks even under concurrent double-clicks
router.post('/:id/tracks', async (req, res, next) => {
  try {
    const track = sanitizeTrackPayload(req.body.track || req.body);

    let updated = await Playlist.findOneAndUpdate(
      {
        _id: req.params.id,
        owner: req.userId,
        'tracks.trackId': { $ne: track.trackId },
      },
      { $push: { tracks: { ...track, addedAt: new Date() } } },
      { new: true }
    );

    if (!updated) {
      // Either already exists in playlist, doesn't exist, or belongs to another user
      updated = await findOwnedPlaylist(req.params.id, req.userId);
    }

    return res.status(201).json({ playlist: updated });
  } catch (err) {
    return next(err);
  }
});

// Atomic remove using $pull
router.delete('/:id/tracks/:trackId', async (req, res, next) => {
  try {
    const updated = await Playlist.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId },
      { $pull: { tracks: { trackId: req.params.trackId } } },
      { new: true }
    );
    if (!updated) {
      await findOwnedPlaylist(req.params.id, req.userId);
    }
    return res.json({ playlist: updated });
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

    const updated = await Playlist.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId },
      { $set: { tracks: reordered } },
      { new: true }
    );
    return res.json({ playlist: updated });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
