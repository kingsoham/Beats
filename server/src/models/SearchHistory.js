const mongoose = require('mongoose');

const searchHistorySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  query: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80,
  },
  queryLower: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    maxlength: 80,
  },
  searchedAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

searchHistorySchema.index({ user: 1, queryLower: 1 }, { unique: true });

module.exports = mongoose.model('SearchHistory', searchHistorySchema);
