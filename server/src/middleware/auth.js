const jwt = require('jsonwebtoken');
const env = require('../config/env');

function extractToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.userId = payload.sub;
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function optionalAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    req.userId = null;
    return next();
  }
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.userId = payload.sub;
  } catch {
    req.userId = null;
  }
  return next();
}

module.exports = { requireAuth, optionalAuth };
