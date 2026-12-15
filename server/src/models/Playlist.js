const mongoose = require('mongoose');
const trackSchema = require('./TrackSchema');

const playlistTrackSchema = new mongoose.Schema(
  {
    ...trackSchema.obj,
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const playlistSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Playlist name is required'],
      trim: true,
      minlength: [1, 'Playlist name cannot be empty'],
      maxlength: [80, 'Playlist name cannot exceed 80 characters'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [240, 'Description cannot exceed 240 characters'],
    },
    accentColor: {
      type: String,
      enum: ['coral', 'mint', 'amber', 'sky', 'lilac'],
      default: 'coral',
    },
    tracks: {
      type: [playlistTrackSchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Playlist', playlistSchema);
