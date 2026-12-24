const mongoose = require('mongoose');

const followedArtistSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  artistId: {
    type: String,
    required: true,
    trim: true,
    maxlength: 40,
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120,
  },
  image: {
    type: String,
    default: '',
  },
  followedAt: {
    type: Date,
    default: Date.now,
  },
});

followedArtistSchema.index({ user: 1, artistId: 1 }, { unique: true });

module.exports = mongoose.model('FollowedArtist', followedArtistSchema);
