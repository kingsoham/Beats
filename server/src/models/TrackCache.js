const mongoose = require('mongoose');
const trackSchema = require('./TrackSchema');

const trackCacheSchema = new mongoose.Schema({
  cacheKey: {
    type: String,
    required: true,
    unique: true,
  },
  query: {
    type: String,
    default: '',
  },
  source: {
    type: String,
    required: true,
  },
  tracks: {
    type: [trackSchema],
    default: [],
  },
  payload: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  expiresAt: {
    type: Date,
    required: true,
  },
});

trackCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('TrackCache', trackCacheSchema);
