const mongoose = require('mongoose');

const AVATAR_COLORS = ['coral', 'mint', 'amber', 'sky', 'lilac'];

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [60, 'Name cannot exceed 60 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email'],
  },
  passwordHash: {
    type: String,
    required() {
      return this.authProvider !== 'google';
    },
    default: '',
  },
  authProvider: {
    type: String,
    enum: ['local', 'google'],
    default: 'local',
  },
  googleId: {
    type: String,
    default: '',
    index: true,
  },
  avatarUrl: {
    type: String,
    default: '',
  },
  avatarColor: {
    type: String,
    enum: AVATAR_COLORS,
    default: () => AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
  },
  tokenVersion: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    avatarColor: this.avatarColor,
    avatarUrl: this.avatarUrl || '',
    authProvider: this.authProvider || 'local',
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);
