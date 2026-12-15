function sanitizeTrackPayload(input) {
  if (!input || typeof input !== 'object') {
    const err = new Error('Track object is required');
    err.statusCode = 400;
    throw err;
  }

  const trackId = String(input.trackId || '').trim();
  const title = String(input.title || '').trim();
  const artist = String(input.artist || '').trim();
  const streamUrl = String(input.streamUrl || '').trim();

  if (!trackId || !title || !artist || !streamUrl) {
    const err = new Error('Track must include trackId, title, artist, and streamUrl');
    err.statusCode = 400;
    throw err;
  }

  const allowedSources = ['youtube', 'audius', 'jamendo', 'deezer', 'itunes', 'curated'];
  const source = allowedSources.includes(input.source) ? input.source : 'curated';

  return {
    trackId,
    title,
    artist,
    album: String(input.album || '').trim(),
    genre: String(input.genre || 'Indie').trim(),
    durationSec: Number(input.durationSec) || 0,
    coverUrl: String(input.coverUrl || '').trim(),
    streamUrl,
    videoId: String(input.videoId || '').trim(),
    source,
    isPreview: Boolean(input.isPreview),
  };
}

module.exports = { sanitizeTrackPayload };
