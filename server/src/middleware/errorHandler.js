const env = require('../config/env');

function errorHandler(err, req, res, _next) {
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: messages[0] || 'Validation failed', details: messages });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid resource ID format' });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: 'Duplicate record already exists' });
  }

  const status = err.statusCode || 500;
  const message = status >= 500 && env.nodeEnv === 'production'
    ? 'Internal server error'
    : err.message || 'Internal server error';

  return res.status(status).json({ error: message });
}

module.exports = errorHandler;
