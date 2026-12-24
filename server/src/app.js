const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const errorHandler = require('./middleware/errorHandler');
const { hotCache } = require('./services/hotCache');
const { jobQueue } = require('./services/jobQueue');

const authRoutes = require('./routes/auth');
const musicRoutes = require('./routes/music');
const favoritesRoutes = require('./routes/favorites');
const playlistsRoutes = require('./routes/playlists');
const historyRoutes = require('./routes/history');
const aiRoutes = require('./routes/ai');
const searchHistoryRoutes = require('./routes/searchHistory');

const app = express();
app.disable('x-powered-by');

// Strip MongoDB operator injection keys ($ne, $gt, dotted keys) recursively
function stripNoSqlOperators(value) {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      value[i] = stripNoSqlOperators(value[i]);
    }
    return value;
  }
  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        delete value[key];
      } else {
        value[key] = stripNoSqlOperators(value[key]);
      }
    }
  }
  return value;
}

app.use(
  helmet({
    crossOriginResourcePolicy: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    hsts: env.nodeEnv === 'production'
      ? { maxAge: 31536000, includeSubDomains: true, preload: true }
      : false,
    referrerPolicy: { policy: 'no-referrer' },
  })
);

const allowedOrigins = new Set(
  env.clientOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      const err = new Error('Origin not allowed by CORS');
      err.statusCode = 403;
      return callback(err);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '100kb' }));

app.use((req, _res, next) => {
  if (req.body) stripNoSqlOperators(req.body);
  if (req.query) stripNoSqlOperators(req.query);
  if (req.params) stripNoSqlOperators(req.params);
  next();
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.nodeEnv === 'test',
});
app.use('/api', apiLimiter);

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'bento-beats-api',
    cache: hotCache.stats(),
    queue: jobQueue.stats(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/music', musicRoutes);
app.use('/api/favorites', favoritesRoutes);
app.use('/api/playlists', playlistsRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/search-history', searchHistoryRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

app.use(errorHandler);

module.exports = app;
