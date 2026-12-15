const mongoose = require('mongoose');
const trackSchema = require('./TrackSchema');

const favoriteSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  trackId: {
    type: String,
    required: true,
  },
  track: {
    type: trackSchema,
    required: true,
  },
  addedAt: {
    type: Date,
    default: Date.now,
  },
});

favoriteSchema.index({ user: 1, trackId: 1 }, { unique: true });
favoriteSchema.index({ user: 1, addedAt: -1 });

module.exports = mongoose.model('Favorite', favoriteSchema);
