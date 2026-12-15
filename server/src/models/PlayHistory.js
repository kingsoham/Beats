const mongoose = require('mongoose');
const trackSchema = require('./TrackSchema');

const playHistorySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  trackId: {
    type: String,
    required: true,
  },
  track: {
    type: trackSchema,
    required: true,
  },
  playedAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

playHistorySchema.index({ user: 1, playedAt: -1 });

module.exports = mongoose.model('PlayHistory', playHistorySchema);
