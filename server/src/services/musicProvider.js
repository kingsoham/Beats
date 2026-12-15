const TrackCache = require('../models/TrackCache');
const env = require('../config/env');

const GENRE_QUERIES = [
  { id: 'synthwave', label: 'Synthwave', query: 'synthwave', color: 'coral' },
  { id: 'lofi', label: 'Lo-Fi Chill', query: 'lofi chill beats', color: 'mint' },
  { id: 'indie', label: 'Indie Pop', query: 'indie pop', color: 'amber' },
  { id: 'jazz', label: 'Jazz & Soul', query: 'nu jazz soul', color: 'sky' },
  { id: 'electronic', label: 'Electronic', query: 'electronic house', color: 'lilac' },
  { id: 'acoustic', label: 'Acoustic', query: 'acoustic folk', color: 'coral' },
];

const CURATED_FALLBACK_TRACKS = [
  {
    trackId: 'curated-1',
    title: 'Morning Sunbeam',
    artist: 'Studio Bento',
    album: 'Daylight Sessions',
    genre: 'Lo-Fi',
    durationSec: 185,
    coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop',
    streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    source: 'curated',
    isPreview: false,
  },
  {
    trackId: 'curated-2',
    title: 'Neon Boulevard',
    artist: 'Parallax Drive',
    album: 'Retro Futures',
    genre: 'Synthwave',
    durationSec: 212,
    coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop',
    streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    source: 'curated',
    isPreview: false,
  },
  {
    trackId: 'curated-3',
    title: 'Matcha Afternoon',
    artist: 'Koto & Tape',
    album: 'Kyoto Sketches',
    genre: 'Jazz',
    durationSec: 194,
    coverUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&auto=format&fit=crop',
    streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    source: 'curated',
    isPreview: false,
  },
  {
    trackId: 'curated-4',
    title: 'Paper Kites',
    artist: 'Clara & The Waves',
    album: 'Summer Postcards',
    genre: 'Indie Pop',
    durationSec: 204,
    coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop',
    streamUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
    source: 'curated',
    isPreview: false,
  },
];

function decodeHtmlEntities(str = '') {
  return String(str)
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function parseIsoDuration(iso = '') {
  const match = String(iso).match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return 0;
  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const seconds = Number(match[3] || 0);
  return hours * 3600 + minutes * 60 + seconds;
}

async function fetchWithTimeout(url, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function searchYouTube(query, genre, limit) {
  if (!env.youtubeApiKey) return [];

  const q = [query, genre].filter(Boolean).join(' ').trim() || 'music';
  const searchParams = new URLSearchParams({
    part: 'snippet',
    type: 'video',
    videoCategoryId: '10',
    videoEmbeddable: 'true',
    maxResults: String(Math.min(limit, 25)),
    q,
    key: env.youtubeApiKey,
  });

  const data = await fetchWithTimeout(
    `https://www.googleapis.com/youtube/v3/search?${searchParams.toString()}`
  );
  const items = Array.isArray(data?.items) ? data.items : [];
  const videoIds = items.map((i) => i.id?.videoId).filter(Boolean);
  if (videoIds.length === 0) return [];

  const durationById = {};
  try {
    const detailsParams = new URLSearchParams({
      part: 'contentDetails',
      id: videoIds.join(','),
      key: env.youtubeApiKey,
    });
    const details = await fetchWithTimeout(
      `https://www.googleapis.com/youtube/v3/videos?${detailsParams.toString()}`
    );
    for (const v of details?.items || []) {
      durationById[v.id] = parseIsoDuration(v.contentDetails?.duration);
    }
  } catch {
    // non-fatal if contentDetails lookup fails
  }

  return items
    .filter((item) => item.id?.videoId)
    .map((item) => {
      const videoId = item.id.videoId;
      const snippet = item.snippet || {};
      const thumbs = snippet.thumbnails || {};
      const coverUrl =
        thumbs.high?.url || thumbs.medium?.url || thumbs.default?.url || '';
      const rawTitle = decodeHtmlEntities(snippet.title || 'Untitled');
      const channel = decodeHtmlEntities(snippet.channelTitle || 'YouTube Artist').replace(
        /\s*-\s*Topic$/i,
        ''
      );

      return {
        trackId: `youtube-${videoId}`,
        videoId,
        title: rawTitle,
        artist: channel,
        album: 'YouTube Music',
        genre: genre || 'YouTube',
        durationSec: durationById[videoId] || 0,
        coverUrl,
        streamUrl: `https://www.youtube.com/watch?v=${videoId}`,
        source: 'youtube',
        isPreview: false,
      };
    });
}

async function searchJamendo(query, genre, limit) {
  if (!env.jamendoClientId) return [];

  const params = new URLSearchParams({
    client_id: env.jamendoClientId,
    format: 'json',
    limit: String(limit),
    audioformat: 'mp32',
    include: 'musicinfo',
  });

  if (query) params.set('search', query);
  if (genre) params.set('tags', genre.toLowerCase());

  const data = await fetchWithTimeout(`https://api.jamendo.com/v3.0/tracks/?${params.toString()}`);
  const results = Array.isArray(data?.results) ? data.results : [];

  return results
    .filter((item) => item.audio)
    .map((item) => ({
      trackId: `jamendo-${item.id}`,
      title: item.name || 'Untitled',
      artist: item.artist_name || 'Unknown Artist',
      album: item.album_name || 'Single',
      genre: item.musicinfo?.tags?.genres?.[0] || genre || 'Independent',
      durationSec: Number(item.duration) || 0,
      coverUrl: item.album_image || item.image || '',
      streamUrl: item.audio,
      source: 'jamendo',
      isPreview: false,
    }));
}

async function searchDeezer(query, limit) {
  const term = query || 'indie electronic';
  const params = new URLSearchParams({ q: term, limit: String(limit) });
  const data = await fetchWithTimeout(`https://api.deezer.com/search?${params.toString()}`);
  const results = Array.isArray(data?.data) ? data.data : [];

  return results
    .filter((item) => item.preview)
    .map((item) => ({
      trackId: `deezer-${item.id}`,
      title: item.title_short || item.title || 'Untitled',
      artist: item.artist?.name || 'Unknown Artist',
      album: item.album?.title || 'Single',
      genre: 'Pop & Electronic',
      durationSec: Number(item.duration) || 30,
      coverUrl: item.album?.cover_big || item.album?.cover_medium || '',
      streamUrl: item.preview,
      source: 'deezer',
      isPreview: true,
    }));
}

async function searchItunes(query, limit) {
  const term = query || 'synthwave';
  const params = new URLSearchParams({
    term,
    media: 'music',
    entity: 'song',
    limit: String(limit),
  });
  const data = await fetchWithTimeout(`https://itunes.apple.com/search?${params.toString()}`);
  const results = Array.isArray(data?.results) ? data.results : [];

  return results
    .filter((item) => item.previewUrl)
    .map((item) => ({
      trackId: `itunes-${item.trackId}`,
      title: item.trackName || 'Untitled',
      artist: item.artistName || 'Unknown Artist',
      album: item.collectionName || 'Single',
      genre: item.primaryGenreName || 'Music',
      durationSec: item.trackTimeMillis ? Math.round(item.trackTimeMillis / 1000) : 30,
      coverUrl: (item.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
      streamUrl: item.previewUrl,
      source: 'itunes',
      isPreview: true,
    }));
}

async function searchAudius(query, limit) {
  const term = query || 'electronic';
  const params = new URLSearchParams({ query: term });
  const data = await fetchWithTimeout(`https://api.audius.co/v1/tracks/search?${params.toString()}`);
  const results = Array.isArray(data?.data) ? data.data : [];

  return results
    .filter((item) => item?.id && item.is_streamable !== false && item.access?.stream !== false)
    .slice(0, limit)
    .map((item) => ({
      trackId: `audius-${item.id}`,
      title: item.title || 'Untitled',
      artist: item.user?.name || 'Audius Artist',
      album: 'Audius',
      genre: item.genre || 'Independent',
      durationSec: Number(item.duration) || 0,
      coverUrl:
        item.artwork?.['480x480'] ||
        item.artwork?.['1000x1000'] ||
        item.artwork?.['150x150'] ||
        '',
      streamUrl: `https://api.audius.co/v1/tracks/${encodeURIComponent(item.id)}/stream`,
      videoId: '',
      source: 'audius',
      isPreview: false,
    }));
}

function searchCuratedFallback(query, genre, limit) {
  const q = (query || '').toLowerCase();
  const g = (genre || '').toLowerCase();
  const filtered = CURATED_FALLBACK_TRACKS.filter((t) => {
    const matchesQ =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.artist.toLowerCase().includes(q) ||
      t.genre.toLowerCase().includes(q);
    const matchesG = !g || t.genre.toLowerCase().includes(g);
    return matchesQ && matchesG;
  });
  return (filtered.length > 0 ? filtered : CURATED_FALLBACK_TRACKS).slice(0, limit);
}

const PROVIDERS = {
  youtube: (q, g, limit) => searchYouTube(q, g, limit),
  jamendo: (q, g, limit) => searchJamendo(q, g, limit),
  audius: (q, _g, limit) => searchAudius(q, limit),
  deezer: (q, _g, limit) => searchDeezer(q, limit),
  itunes: (q, _g, limit) => searchItunes(q, limit),
};

const SOURCE_CHAINS = {
  auto: ['youtube', 'jamendo', 'audius', 'deezer', 'itunes'],
  audio: ['jamendo', 'audius', 'deezer', 'itunes'],
  youtube: ['youtube'],
  audius: ['audius'],
  jamendo: ['jamendo'],
  itunes: ['itunes'],
};

async function searchTracks({ query = '', genre = '', limit = 16, source = 'auto' } = {}) {
  const cleanQuery = String(query).trim();
  const cleanGenre = String(genre).trim();
  const safeLimit = Math.min(Math.max(Number(limit) || 16, 1), 30);
  const effectiveQuery = cleanQuery || cleanGenre || 'indie pop';
  const cleanSource = Object.prototype.hasOwnProperty.call(SOURCE_CHAINS, source) ? source : 'auto';
  const baseKey = `search:${effectiveQuery.toLowerCase()}:${cleanGenre.toLowerCase()}:${safeLimit}`;
  const cacheKey = cleanSource === 'auto' ? baseKey : `${baseKey}:${cleanSource}`;

  const now = new Date();
  const cached = await TrackCache.findOne({ cacheKey, expiresAt: { $gt: now } }).lean();
  if (cached && Array.isArray(cached.tracks) && cached.tracks.length > 0) {
    return {
      tracks: cached.tracks,
      provider: cached.source,
      cached: true,
      youtubeConfigured: Boolean(env.youtubeApiKey),
    };
  }

  let tracks = [];
  let provider = 'curated';

  for (const providerKey of SOURCE_CHAINS[cleanSource]) {
    try {
      const candidate = await PROVIDERS[providerKey](effectiveQuery, cleanGenre, safeLimit);
      if (candidate.length > 0) {
        tracks = candidate;
        provider = providerKey;
        break;
      }
    } catch {
      // try next provider in chain
    }
  }

  if (tracks.length === 0 && (cleanSource === 'auto' || cleanSource === 'audio')) {
    tracks = searchCuratedFallback(cleanQuery, cleanGenre, safeLimit);
    provider = 'curated';
  }

  if (tracks.length > 0) {
    const expiresAt = new Date(Date.now() + env.cacheTtlMinutes * 60 * 1000);
    await TrackCache.findOneAndUpdate(
      { cacheKey },
      { cacheKey, query: effectiveQuery, source: provider, tracks, expiresAt },
      { upsert: true, new: true }
    );
  }

  return {
    tracks,
    provider,
    cached: false,
    youtubeConfigured: Boolean(env.youtubeApiKey),
  };
}

async function getDiscoverFeed({ source = 'auto' } = {}) {
  const effectiveSource = source === 'audio' ? 'audio' : 'auto';
  const [trendingRes, chillRes, indieRes] = await Promise.all([
    searchTracks({ query: 'daft punk', limit: 8, source: effectiveSource }),
    searchTracks({ query: 'lofi chillhop', limit: 6, source: effectiveSource }),
    searchTracks({ query: 'tame impala', limit: 6, source: effectiveSource }),
  ]);

  return {
    featured: trendingRes.tracks[0] || CURATED_FALLBACK_TRACKS[0],
    trending: trendingRes.tracks,
    chillMix: chillRes.tracks,
    indieSpotlight: indieRes.tracks,
    genres: GENRE_QUERIES,
    jamendoConfigured: Boolean(env.jamendoClientId),
    youtubeConfigured: Boolean(env.youtubeApiKey),
    mode: effectiveSource,
  };
}

module.exports = {
  GENRE_QUERIES,
  CURATED_FALLBACK_TRACKS,
  searchTracks,
  searchYouTube,
  searchAudius,
  parseIsoDuration,
  getDiscoverFeed,
};
