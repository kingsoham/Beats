const mongoose = require('mongoose');

const trackSchema = new mongoose.Schema(
  {
    trackId: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    artist: { type: String, required: true, trim: true },
    album: { type: String, default: '', trim: true },
    genre: { type: String, default: 'Indie', trim: true },
    durationSec: { type: Number, default: 0 },
    coverUrl: { type: String, default: '' },
    streamUrl: { type: String, required: true },
    videoId: { type: String, default: '' },
    source: {
      type: String,
      enum: ['youtube', 'audius', 'jamendo', 'deezer', 'itunes', 'curated'],
      default: 'curated',
    },
    isPreview: { type: Boolean, default: false },
  },
  { _id: false }
);

module.exports = trackSchema;
