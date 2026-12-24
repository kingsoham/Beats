const forge = require('node-forge');
const TrackCache = require('../models/TrackCache');
const SearchHistory = require('../models/SearchHistory');
const PlayHistory = require('../models/PlayHistory');
const { hotCache } = require('./hotCache');
const { jobQueue } = require('./jobQueue');
const env = require('../config/env');

const SAAVN_DES_KEY = '38346591';
const SAAVN_API_BASE = 'https://www.jiosaavn.com/api.php';

const GENRE_QUERIES = [
  { id: 'bollywood', label: 'Bollywood Hits', query: 'arijit singh hindi hits', color: 'coral' },
  { id: 'lofi', label: 'Lo-Fi Chill', query: 'lofi chill hindi beats', color: 'mint' },
  { id: 'indie', label: 'Indie Pop', query: 'indian indie pop', color: 'amber' },
  { id: 'punjabi', label: 'Punjabi Vibes', query: 'punjabi hits', color: 'sky' },
  { id: 'electronic', label: 'Electronic', query: 'electronic dance hits', color: 'lilac' },
  { id: 'acoustic', label: 'Romantic Acoustic', query: 'romantic acoustic songs', color: 'coral' },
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
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function decryptSaavnUrl(encryptedMediaUrl, has320kbps = false) {
  if (!encryptedMediaUrl || typeof encryptedMediaUrl !== 'string') return '';
  try {
    const decipher = forge.cipher.createDecipher(
      'DES-ECB',
      forge.util.createBuffer(SAAVN_DES_KEY, 'utf8')
    );
    decipher.start();
    decipher.update(forge.util.createBuffer(forge.util.decode64(encryptedMediaUrl.trim())));
    decipher.finish();
    const rawUrl = decipher.output.getBytes().trim();
    if (!rawUrl.startsWith('http')) return '';
    const targetBitrate = has320kbps ? '_320.mp4' : '_160.mp4';
    return rawUrl.replace(/_96\.mp4$/i, targetBitrate);
  } catch {
    return '';
  }
}

function upgradeSaavnCover(url = '') {
  return String(url)
    .replace(/-(?:50x50|150x150)\./, '-500x500.')
    .replace(/_(?:50x50|150x150)\./, '_500x500.')
    .replace(/^http:\/\//i, 'https://');
}

function isDefaultArtistImage(url = '') {
  return !url || String(url).includes('artist-default');
}

function capitalize(str = '') {
  const s = String(str).trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}

function normalizeQuery(str = '') {
  return String(str).replace(/\s+/g, ' ').trim().slice(0, 80);
}

function cleanComparable(str = '') {
  return String(str)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshteinDistance(a = '', b = '') {
  const s = a.toLowerCase();
  const t = b.toLowerCase();
  if (s === t) return 0;
  if (!s.length) return t.length;
  if (!t.length) return s.length;

  const prev = new Array(t.length + 1);
  const curr = new Array(t.length + 1);
  for (let j = 0; j <= t.length; j += 1) prev[j] = j;

  for (let i = 1; i <= s.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= t.length; j += 1) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= t.length; j += 1) prev[j] = curr[j];
  }
  return prev[t.length];
}

function parseBioText(rawBio) {
  if (!rawBio) return '';
  if (typeof rawBio === 'string') {
    const trimmed = rawBio.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        return parseBioText(parsed);
      } catch {
        return trimmed;
      }
    }
    return trimmed;
  }
  if (Array.isArray(rawBio)) {
    return rawBio
      .map((entry) => (typeof entry === 'string' ? entry : entry?.text || ''))
      .filter(Boolean)
      .join(' ')
      .trim();
  }
  return '';
}

function normalizeSaavnSong(item, genreFallback = '') {
  const more = item?.more_info || {};
  const has320 = String(more['320kbps']).toLowerCase() === 'true';
  const streamUrl = decryptSaavnUrl(more.encrypted_media_url, has320);
  if (!item?.id || !streamUrl) return null;

  const primaryArtists = Array.isArray(more.artistMap?.primary_artists)
    ? more.artistMap.primary_artists
        .map((a) => decodeHtmlEntities(a.name))
        .filter(Boolean)
        .slice(0, 3)
        .join(', ')
    : '';

  const primaryArtistId = more.artistMap?.primary_artists?.[0]?.id || '';
  const fallbackSubtitle = decodeHtmlEntities(item.subtitle || '').split(' - ')[0];
  const artist = primaryArtists || fallbackSubtitle || 'Unknown Artist';

  return {
    trackId: `jiosaavn-${item.id}`,
    title: decodeHtmlEntities(item.title || 'Untitled'),
    artist,
    artistId: primaryArtistId ? String(primaryArtistId) : '',
    album: decodeHtmlEntities(more.album || ''),
    genre: genreFallback || capitalize(item.language) || 'Music',
    durationSec: Number(more.duration || item.duration) || 0,
    playCount: Number(item.play_count) || 0,
    coverUrl: upgradeSaavnCover(item.image || ''),
    streamUrl,
    source: 'jiosaavn',
    isPreview: false,
  };
}

function deduplicateTracks(tracks = []) {
  const seenIds = new Set();
  const seenKeys = new Set();
  const out = [];
  for (const t of tracks) {
    if (!t || !t.trackId) continue;
    if (seenIds.has(t.trackId)) continue;
    const key = `${cleanComparable(t.title)}|${cleanComparable(t.artist)}`;
    if (seenKeys.has(key)) continue;
    seenIds.add(t.trackId);
    seenKeys.add(key);
    out.push(t);
  }
  return out;
}

async function loadUserSearchContext(userId) {
  if (!userId) {
    return { searchedQueries: new Set(), playCountsByTrackId: {}, playCountsByTitle: {} };
  }

  const [searches, plays] = await Promise.all([
    SearchHistory.find({ user: userId }).sort({ searchedAt: -1 }).limit(30).select('queryLower').lean(),
    PlayHistory.find({ user: userId }).sort({ playedAt: -1 }).limit(100).select('track').lean(),
  ]);

  const searchedQueries = new Set(searches.map((s) => s.queryLower).filter(Boolean));
  const playCountsByTrackId = {};
  const playCountsByTitle = {};

  for (const p of plays) {
    const id = p.track?.trackId;
    const title = cleanComparable(p.track?.title || '');
    if (id) playCountsByTrackId[id] = (playCountsByTrackId[id] || 0) + 1;
    if (title) playCountsByTitle[title] = (playCountsByTitle[title] || 0) + 1;
  }

  return { searchedQueries, playCountsByTrackId, playCountsByTitle };
}

function scoreTrack(track, rawQuery, userContext) {
  const q = cleanComparable(rawQuery);
  const title = cleanComparable(track.title || '');
  const artist = cleanComparable(track.artist || '');
  const album = cleanComparable(track.album || '');

  let score = 0;

  // 1. Exact song title match (always strongest so personalization never overrides exact match)
  if (q && title === q) {
    score += 200;
  } else if (q && title.startsWith(q)) {
    score += 50;
  } else if (q && title.split(' ').some((w) => w.startsWith(q))) {
    score += 30;
  } else if (q && title.includes(q)) {
    score += 15;
  }

  // 2. Previously searched by current user
  if (userContext?.searchedQueries?.size > 0 && title) {
    for (const prev of userContext.searchedQueries) {
      if (prev.length >= 2 && (title === prev || title.includes(prev))) {
        score += 32;
        break;
      }
    }
  }

  // 3. Frequently played by current user
  const idPlays = userContext?.playCountsByTrackId?.[track.trackId] || 0;
  const titlePlays = userContext?.playCountsByTitle?.[title] || 0;
  const userPlays = Math.max(idPlays, titlePlays);
  if (userPlays > 0) {
    score += Math.min(userPlays * 7, 28);
  }

  // 4. Actual song popularity (play_count from JioSaavn)
  const pop = Number(track.playCount) || 0;
  if (pop > 0) {
    score += Math.min(Math.log10(pop + 1) * 3.2, 26);
  }

  // 5. Artist name match
  if (q && artist === q) score += 26;
  else if (q && artist.startsWith(q)) score += 18;
  else if (q && artist.includes(q)) score += 12;

  // 6. Album match
  if (q && album.includes(q)) score += 6;

  return score;
}

function rankTracks(tracks, query, userContext) {
  const unique = deduplicateTracks(tracks);
  if (!query) return unique;
  return unique
    .map((track) => ({ track, score: scoreTrack(track, query, userContext) }))
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.track);
}

function buildDidYouMean(rawQuery, artists = [], songs = []) {
  const q = cleanComparable(rawQuery);
  if (q.length < 3) return null;

  const candidates = [];
  for (const a of artists) {
    if (a?.name && !isDefaultArtistImage(a.image)) {
      candidates.push({ text: a.name, weight: 2 });
    }
  }
  for (const s of songs) {
    if (s?.title) candidates.push({ text: s.title, weight: 1 });
  }

  let best = null;
  for (const c of candidates) {
    const target = cleanComparable(c.text);
    if (!target || target === q) continue;

    // Prefix completion for partial artist/song names (e.g. "arijit sing" -> "Arijit Singh")
    const isClosePrefix =
      target.startsWith(q) && target.length - q.length <= 4 && c.weight >= 2;

    const maxAllowedDist = Math.max(1, Math.min(3, Math.floor(Math.max(q.length, target.length) * 0.3)));
    const dist = levenshteinDistance(q, target);

    if (isClosePrefix || (dist > 0 && dist <= maxAllowedDist)) {
      const rankScore = (isClosePrefix ? 0.5 : dist) - c.weight * 0.25;
      if (!best || rankScore < best.rankScore) {
        best = { text: c.text, rankScore };
      }
    }
  }

  return best ? best.text : null;
}

async function fetchWithTimeout(url, timeoutMs = 7000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; BentoBeats/1.0)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function searchJioSaavn(query, genre, limit) {
  const term = [query, genre && !query.toLowerCase().includes(genre.toLowerCase()) ? genre : '']
    .filter(Boolean)
    .join(' ')
    .trim();
  if (!term) return [];

  const params = new URLSearchParams({
    __call: 'search.getResults',
    _format: 'json',
    _marker: '0',
    api_version: '4',
    ctx: 'web6dot0',
    n: String(Math.min(Math.max(limit, 1), 30)),
    p: '1',
    q: term,
  });

  const data = await fetchWithTimeout(`${SAAVN_API_BASE}?${params.toString()}`);
  const results = Array.isArray(data?.results) ? data.results : [];

  return results
    .map((item) => normalizeSaavnSong(item, genre))
    .filter(Boolean)
    .slice(0, Math.min(Math.max(limit, 1), 30));
}

async function fetchSaavnAutocomplete(term) {
  const params = new URLSearchParams({
    __call: 'autocomplete.get',
    _format: 'json',
    _marker: '0',
    cc: 'in',
    includeMetaTags: '1',
    query: term,
  });

  return fetchWithTimeout(`${SAAVN_API_BASE}?${params.toString()}`);
}

function extractArtistsFromAutocomplete(acData) {
  const top = Array.isArray(acData?.topquery?.data)
    ? acData.topquery.data.filter((item) => item.type === 'artist')
    : [];
  const rest = Array.isArray(acData?.artists?.data) ? acData.artists.data : [];

  const seen = new Set();
  const artists = [];
  for (const item of [...top, ...rest]) {
    if (!item?.id || seen.has(String(item.id))) continue;
    seen.add(String(item.id));
    artists.push({
      id: String(item.id),
      name: decodeHtmlEntities(item.title || 'Unknown Artist'),
      image: upgradeSaavnCover(item.image || ''),
      description: decodeHtmlEntities(item.description || 'Artist'),
      ctr: Number(item.ctr) || 0,
      hasRealImage: !isDefaultArtistImage(item.image || ''),
    });
  }

  return artists
    .sort((a, b) => {
      if (a.hasRealImage !== b.hasRealImage) return a.hasRealImage ? -1 : 1;
      return b.ctr - a.ctr;
    })
    .slice(0, 5)
    .map(({ hasRealImage: _h, ctr: _c, ...clean }) => clean);
}

function extractAlbumsFromAutocomplete(acData) {
  const raw = Array.isArray(acData?.albums?.data) ? acData.albums.data : [];
  const seen = new Set();
  const albums = [];
  for (const item of raw) {
    if (!item?.id || seen.has(String(item.id))) continue;
    seen.add(String(item.id));
    albums.push({
      id: String(item.id),
      title: decodeHtmlEntities(item.title || 'Untitled Album'),
      artist: decodeHtmlEntities(item.music || ''),
      year: item.more_info?.year || '',
      language: capitalize(item.more_info?.language || ''),
      image: upgradeSaavnCover(item.image || ''),
    });
  }
  return albums.slice(0, 4);
}

async function autocompleteSearch({ query = '', userId = null } = {}) {
  const cleanQuery = normalizeQuery(query);
  if (!cleanQuery) {
    return {
      query: '',
      didYouMean: null,
      songs: [],
      artists: [],
      albums: [],
      suggestions: [],
    };
  }

  const cacheKey = `ac:${cleanQuery.toLowerCase()}`;
  const now = new Date();
  let cachedPayload = hotCache.get(cacheKey);

  if (!cachedPayload) {
    const cached = await TrackCache.findOne({ cacheKey, expiresAt: { $gt: now } }).lean();
    if (cached && cached.payload?.type === 'ac') {
      cachedPayload = cached.payload;
      hotCache.set(cacheKey, cachedPayload);
    }
  }

  let songs = [];
  let artists = [];
  let albums = [];

  if (cachedPayload) {
    songs = cachedPayload.songs || [];
    artists = cachedPayload.artists || [];
    albums = cachedPayload.albums || [];
  } else {
    const [acResult, songsResult] = await Promise.allSettled([
      fetchSaavnAutocomplete(cleanQuery),
      searchJioSaavn(cleanQuery, '', 12),
    ]);

    if (acResult.status === 'fulfilled' && acResult.value) {
      artists = extractArtistsFromAutocomplete(acResult.value);
      albums = extractAlbumsFromAutocomplete(acResult.value);
    }

    if (songsResult.status === 'fulfilled' && Array.isArray(songsResult.value)) {
      songs = deduplicateTracks(songsResult.value);
    }

    if (songs.length > 0 || artists.length > 0 || albums.length > 0) {
      const payload = { type: 'ac', songs, artists, albums };
      hotCache.set(cacheKey, payload);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
      jobQueue.enqueue(`cache:${cacheKey}`, () =>
        TrackCache.findOneAndUpdate(
          { cacheKey },
          { cacheKey, query: cleanQuery, source: 'jiosaavn', tracks: [], payload, expiresAt },
          { upsert: true, new: true }
        )
      );
    }
  }

  // Personalize per user AFTER cache retrieval so user histories never leak across accounts
  const userContext = await loadUserSearchContext(userId);
  const rankedSongs = rankTracks(songs, cleanQuery, userContext).slice(0, 5);
  const didYouMean = buildDidYouMean(cleanQuery, artists, rankedSongs);

  const suggestions = [];
  if (didYouMean) suggestions.push(didYouMean);
  for (const a of artists.slice(0, 2)) {
    if (a.name && a.name.toLowerCase() !== cleanQuery.toLowerCase() && !suggestions.includes(a.name)) {
      suggestions.push(a.name);
    }
  }
  for (const s of rankedSongs.slice(0, 2)) {
    if (s.title && s.title.toLowerCase() !== cleanQuery.toLowerCase() && !suggestions.includes(s.title)) {
      suggestions.push(s.title);
    }
  }

  return {
    query: cleanQuery,
    didYouMean,
    songs: rankedSongs,
    artists,
    albums,
    suggestions: suggestions.slice(0, 4),
  };
}

async function getArtistDetails(artistId) {
  const cleanId = String(artistId || '').trim();
  if (!cleanId || !/^\d{3,16}$/.test(cleanId)) {
    return null;
  }

  const cacheKey = `artist:${cleanId}`;
  const hotHit = hotCache.get(cacheKey);
  if (hotHit) return hotHit;

  const now = new Date();
  const cached = await TrackCache.findOne({ cacheKey, expiresAt: { $gt: now } }).lean();
  if (cached && cached.payload?.type === 'artist') {
    hotCache.set(cacheKey, cached.payload.data, 10 * 60 * 1000);
    return cached.payload.data;
  }

  const params = new URLSearchParams({
    __call: 'artist.getArtistPageDetails',
    _format: 'json',
    _marker: '0',
    api_version: '4',
    ctx: 'web6dot0',
    artistId: cleanId,
  });

  const raw = await fetchWithTimeout(`${SAAVN_API_BASE}?${params.toString()}`);
  if (!raw || !raw.name) return null;

  const topSongs = deduplicateTracks(
    (Array.isArray(raw.topSongs) ? raw.topSongs : [])
      .map((song) => normalizeSaavnSong(song))
      .filter(Boolean)
  ).slice(0, 10);

  const topAlbums = (Array.isArray(raw.topAlbums) ? raw.topAlbums : []).slice(0, 12).map((a) => ({
    id: String(a.id || ''),
    title: decodeHtmlEntities(a.title || ''),
    subtitle: decodeHtmlEntities(a.subtitle || ''),
    year: a.year || a.more_info?.year || '',
    language: capitalize(a.language || ''),
    image: upgradeSaavnCover(a.image || ''),
  }));

  const singles = (Array.isArray(raw.singles) ? raw.singles : []).slice(0, 12).map((s) => ({
    id: String(s.id || ''),
    title: decodeHtmlEntities(s.title || ''),
    subtitle: decodeHtmlEntities(s.subtitle || ''),
    year: s.year || s.more_info?.year || '',
    language: capitalize(s.language || ''),
    image: upgradeSaavnCover(s.image || ''),
  }));

  const rawPlaylists = [
    ...(Array.isArray(raw.dedicated_artist_playlist) ? raw.dedicated_artist_playlist : []),
    ...(Array.isArray(raw.featured_artist_playlist) ? raw.featured_artist_playlist : []),
  ];
  const seenPl = new Set();
  const featuredIn = [];
  for (const pl of rawPlaylists) {
    if (!pl?.id || seenPl.has(String(pl.id))) continue;
    seenPl.add(String(pl.id));
    featuredIn.push({
      id: String(pl.id),
      title: decodeHtmlEntities(pl.title || ''),
      subtitle: decodeHtmlEntities(pl.subtitle || ''),
      image: upgradeSaavnCover(pl.image || ''),
    });
    if (featuredIn.length >= 8) break;
  }

  const relatedArtists = (Array.isArray(raw.similarArtists) ? raw.similarArtists : [])
    .filter((a) => a?.id && a?.name)
    .slice(0, 8)
    .map((a) => ({
      id: String(a.id),
      name: decodeHtmlEntities(a.name),
      image: upgradeSaavnCover(a.image || ''),
      description: capitalize(a.dominantType || 'Artist'),
    }));

  const data = {
    artistId: String(raw.artistId || cleanId),
    name: decodeHtmlEntities(raw.name),
    image: upgradeSaavnCover(raw.image || ''),
    isVerified: Boolean(raw.isVerified),
    subtitle: decodeHtmlEntities(raw.subtitle || ''),
    followerCount: Number(raw.follower_count) || 0,
    fanCount: Number(raw.fan_count) || 0,
    dominantType: capitalize(raw.dominantType || 'Artist'),
    dominantLanguage: capitalize(raw.dominantLanguage || ''),
    bio: parseBioText(raw.bio),
    topSongs,
    topAlbums,
    singles,
    featuredIn,
    relatedArtists,
  };

  hotCache.set(cacheKey, data, 10 * 60 * 1000);
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  jobQueue.enqueue(`cache:${cacheKey}`, () =>
    TrackCache.findOneAndUpdate(
      { cacheKey },
      {
        cacheKey,
        query: data.name,
        source: 'jiosaavn',
        tracks: [],
        payload: { type: 'artist', data },
        expiresAt,
      },
      { upsert: true, new: true }
    )
  );

  return data;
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

async function resolveTrackStream(trackId) {
  const raw = String(trackId || '').trim();
  if (!raw.startsWith('jiosaavn-')) return null;
  const songId = raw.slice('jiosaavn-'.length).trim();
  if (!songId || !/^[a-zA-Z0-9_-]{4,24}$/.test(songId)) return null;

  const params = new URLSearchParams({
    __call: 'song.getDetails',
    _format: 'json',
    _marker: '0',
    api_version: '4',
    ctx: 'web6dot0',
    pids: songId,
  });

  const data = await fetchWithTimeout(`${SAAVN_API_BASE}?${params.toString()}`);
  const item = Array.isArray(data?.songs) ? data.songs[0] : data?.[songId];
  if (!item) return null;

  const more = item.more_info || item;
  const has320 = String(more['320kbps']).toLowerCase() === 'true';
  const streamUrl = decryptSaavnUrl(more.encrypted_media_url, has320);
  if (!streamUrl) return null;

  return {
    trackId: `jiosaavn-${songId}`,
    streamUrl,
    durationSec: Number(more.duration || item.duration) || 0,
  };
}

async function searchTracks({ query = '', genre = '', language = '', limit = 16, userId = null } = {}) {
  const cleanQuery = normalizeQuery(query);
  const cleanGenre = normalizeQuery(genre);
  const cleanLang = normalizeQuery(language).toLowerCase();
  const safeLimit = Math.min(Math.max(Number(limit) || 16, 1), 30);
  const effectiveQuery = cleanQuery || cleanGenre || (cleanLang ? `${cleanLang} hits` : 'trending hindi hits');

  if (effectiveQuery.length < 2) {
    return {
      tracks: searchCuratedFallback('', cleanGenre, safeLimit),
      provider: 'curated',
      cached: false,
    };
  }

  const cacheKey = `search:${effectiveQuery.toLowerCase()}:${cleanGenre.toLowerCase()}:${safeLimit}`;

  let tracks = [];
  let provider = 'curated';
  let wasCached = false;

  const hotHit = hotCache.get(cacheKey);
  if (hotHit && Array.isArray(hotHit.tracks) && hotHit.tracks.length > 0) {
    tracks = hotHit.tracks;
    provider = hotHit.source;
    wasCached = true;
  } else {
    const now = new Date();
    const cached = await TrackCache.findOne({ cacheKey, expiresAt: { $gt: now } }).lean();
    if (cached && Array.isArray(cached.tracks) && cached.tracks.length > 0) {
      tracks = cached.tracks;
      provider = cached.source;
      wasCached = true;
      hotCache.set(cacheKey, { tracks, source: provider });
    } else {
      try {
        const candidate = await searchJioSaavn(effectiveQuery, cleanGenre, safeLimit);
        if (candidate.length > 0) {
          tracks = deduplicateTracks(candidate);
          provider = 'jiosaavn';
        }
      } catch {
        // fall back to curated tracks if JioSaavn is unreachable
      }

      if (tracks.length === 0) {
        tracks = searchCuratedFallback(cleanQuery, cleanGenre, safeLimit);
        provider = 'curated';
      }

      if (tracks.length > 0) {
        hotCache.set(cacheKey, { tracks, source: provider });
        const expiresAt = new Date(Date.now() + env.cacheTtlMinutes * 60 * 1000);
        jobQueue.enqueue(`cache:${cacheKey}`, () =>
          TrackCache.findOneAndUpdate(
            { cacheKey },
            { cacheKey, query: effectiveQuery, source: provider, tracks, expiresAt },
            { upsert: true, new: true }
          )
        );
      }
    }
  }

  // Apply fast in-memory language filter if requested
  const filteredTracks = cleanLang
    ? tracks.filter((t) => String(t.genre || '').toLowerCase() === cleanLang)
    : tracks;
  const effectiveTracks = filteredTracks.length > 0 ? filteredTracks : tracks;

  const userContext = userId ? await loadUserSearchContext(userId) : null;
  const ranked = userId
    ? rankTracks(effectiveTracks, effectiveQuery, userContext)
    : deduplicateTracks(effectiveTracks);

  return {
    tracks: ranked,
    provider,
    cached: wasCached,
  };
}

async function getDiscoverFeed() {
  const [trendingRes, chillRes, artistsRes] = await Promise.all([
    searchTracks({ query: 'arijit singh hits', limit: 8 }),
    searchTracks({ query: 'lofi chill beats', limit: 4 }),
    Promise.allSettled([
      autocompleteSearch({ query: 'arijit singh' }),
      autocompleteSearch({ query: 'shreya ghoshal' }),
      autocompleteSearch({ query: 'atif aslam' }),
      autocompleteSearch({ query: 'prateek kuhad' }),
    ]),
  ]);

  const seenArtistIds = new Set();
  const artists = [];
  for (const res of artistsRes) {
    if (res.status !== 'fulfilled') continue;
    for (const a of res.value?.artists || []) {
      if (!a?.id || seenArtistIds.has(a.id) || isDefaultArtistImage(a.image)) continue;
      seenArtistIds.add(a.id);
      artists.push(a);
      if (artists.length >= 6) break;
    }
    if (artists.length >= 6) break;
  }

  return {
    featured: trendingRes.tracks[0] || CURATED_FALLBACK_TRACKS[0],
    trending: trendingRes.tracks,
    chillMix: chillRes.tracks,
    artists,
    genres: GENRE_QUERIES,
  };
}

module.exports = {
  decryptSaavnUrl,
  levenshteinDistance,
  buildDidYouMean,
  rankTracks,
  resolveTrackStream,
  autocompleteSearch,
  getArtistDetails,
  searchTracks,
  getDiscoverFeed,
};
