const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');

function extractToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

async function verifyTokenAndVersion(token) {
  const payload = jwt.verify(token, env.jwtSecret);
  const user = await User.findById(payload.sub).select('tokenVersion').lean();
  if (!user) return null;
  const tokenVersion = typeof payload.tv === 'number' ? payload.tv : 0;
  if ((user.tokenVersion || 0) !== tokenVersion) return null;
  return payload.sub;
}

async function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const userId = await verifyTokenAndVersion(token);
    if (!userId) {
      return res.status(401).json({ error: 'Session has been revoked or expired' });
    }
    req.userId = userId;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

async function optionalAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    req.userId = null;
    return next();
  }
  try {
    req.userId = await verifyTokenAndVersion(token);
  } catch {
    req.userId = null;
  }
  return next();
}

module.exports = { requireAuth, optionalAuth };
