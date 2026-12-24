function validateHttpUrl(value, fieldName, { required = false } = {}) {
  const raw = String(value || '').trim();
  if (!raw) {
    if (required) {
      const err = new Error(`${fieldName} is required`);
      err.statusCode = 400;
      throw err;
    }
    return '';
  }

  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    const err = new Error(`${fieldName} must be a valid URL`);
    err.statusCode = 400;
    throw err;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    const err = new Error(`${fieldName} must use http or https protocol`);
    err.statusCode = 400;
    throw err;
  }

  return parsed.toString();
}

function sanitizeTrackPayload(input) {
  if (!input || typeof input !== 'object') {
    const err = new Error('Track object is required');
    err.statusCode = 400;
    throw err;
  }

  const trackId = String(input.trackId || '').trim().slice(0, 120);
  const title = String(input.title || '').trim().slice(0, 200);
  const artist = String(input.artist || '').trim().slice(0, 200);

  if (!trackId || !title || !artist) {
    const err = new Error('Track must include trackId, title, artist, and streamUrl');
    err.statusCode = 400;
    throw err;
  }

  const streamUrl = validateHttpUrl(input.streamUrl, 'streamUrl', { required: true });
  const coverUrl = validateHttpUrl(input.coverUrl, 'coverUrl', { required: false });

  const allowedSources = ['jiosaavn', 'curated', 'custom'];
  const source = allowedSources.includes(input.source) ? input.source : 'curated';

  return {
    trackId,
    title,
    artist,
    album: String(input.album || '').trim().slice(0, 200),
    genre: String(input.genre || 'Indie').trim().slice(0, 60),
    durationSec: Math.max(0, Number(input.durationSec) || 0),
    coverUrl,
    streamUrl,
    source,
    isPreview: Boolean(input.isPreview),
  };
}

module.exports = { sanitizeTrackPayload };
