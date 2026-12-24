const express = require('express');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const env = require('../config/env');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// Strict brute-force protection on login, signup, and Google auth
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again in 15 minutes.' },
  skip: () => env.nodeEnv === 'test',
});

function issueToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), tv: user.tokenVersion || 0 },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

router.get('/config', (_req, res) => {
  return res.json({
    googleEnabled: Boolean(env.googleClientId),
    googleClientId: env.googleClientId || '',
  });
});

router.post('/google', authLimiter, async (req, res, next) => {
  try {
    if (!env.googleClientId) {
      return res.status(503).json({
        error: 'Google Sign-In is not configured on the server yet.',
      });
    }

    const credential = String(req.body?.credential || '').trim();
    if (!credential) {
      return res.status(400).json({ error: 'Google credential token is required' });
    }

    const client = new OAuth2Client(env.googleClientId);
    let payload;
    try {
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: env.googleClientId,
      });
      payload = ticket.getPayload();
    } catch {
      return res.status(401).json({ error: 'Invalid or expired Google token' });
    }

    if (!payload?.sub || !payload?.email || !payload.email_verified) {
      return res.status(401).json({ error: 'Google account email must be verified' });
    }

    const normalizedEmail = String(payload.email).toLowerCase().trim();
    const googleId = String(payload.sub);
    const displayName = String(payload.name || normalizedEmail.split('@')[0])
      .trim()
      .slice(0, 60);
    const avatarUrl =
      payload.picture && /^https?:\/\//i.test(payload.picture) ? payload.picture : '';

    let user = await User.findOne({ $or: [{ googleId }, { email: normalizedEmail }] });

    if (user) {
      let dirty = false;
      if (!user.googleId) {
        user.googleId = googleId;
        dirty = true;
      }
      if (!user.avatarUrl && avatarUrl) {
        user.avatarUrl = avatarUrl;
        dirty = true;
      }
      if (dirty) await user.save();
    } else {
      user = await User.create({
        name: displayName.length >= 2 ? displayName : 'User',
        email: normalizedEmail,
        authProvider: 'google',
        googleId,
        avatarUrl,
        passwordHash: '',
      });
    }

    const token = issueToken(user);
    return res.json({ token, user: user.toSafeJSON() });
  } catch (err) {
    return next(err);
  }
});

router.post('/signup', authLimiter, async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      authProvider: 'local',
      passwordHash,
    });

    const token = issueToken(user);
    return res.status(201).json({ token, user: user.toSafeJSON() });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (user.authProvider === 'google' && !user.passwordHash) {
      return res.status(401).json({
        error: 'This account uses Google Sign-In. Please continue with Google.',
      });
    }

    const valid = await bcrypt.compare(String(password), user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = issueToken(user);
    return res.json({ token, user: user.toSafeJSON() });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(401).json({ error: 'User no longer exists' });
    }
    return res.json({ user: user.toSafeJSON() });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', optionalAuth, async (req, res, next) => {
  try {
    if (req.userId) {
      await User.findByIdAndUpdate(req.userId, { $inc: { tokenVersion: 1 } });
    }
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
