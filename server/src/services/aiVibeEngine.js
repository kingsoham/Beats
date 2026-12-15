const env = require('../config/env');
const PlayHistory = require('../models/PlayHistory');
const Favorite = require('../models/Favorite');
const { searchTracks } = require('./musicProvider');

const MOOD_PROFILES = {
  breakup: {
    id: 'breakup',
    label: 'Heartbreak & Breakup',
    color: 'sky',
    keywords: [
      'breakup',
      'break up',
      'heartbreak',
      'heartbroken',
      'broken heart',
      'sad',
      'tears',
      'cry',
      'crying',
      'goodbye',
      'lonely',
      'miss you',
      'someone like you',
      'let her go',
      'drivers license',
      'all too well',
      'fix you',
      'hurt',
      'pain',
      'without you',
      'bewafa',
      'channa mereya',
      'kabira',
      'judai',
      'tujhe bhula',
      'agar tum saath',
      'emotional',
    ],
    queries: [
      'sad breakup songs',
      'heartbreak emotional acoustic',
      'sad songs playlist',
    ],
  },
  romantic: {
    id: 'romantic',
    label: 'Romantic & Love',
    color: 'coral',
    keywords: [
      'love',
      'romantic',
      'romance',
      'kiss',
      'forever',
      'darling',
      'sweetheart',
      'crush',
      'perfect',
      'all of me',
      'valentine',
      'adore',
      'ishq',
      'pyaar',
      'pyar',
      'mohabbat',
      'tum hi ho',
      'kesariya',
      'raabta',
      'tere bina',
      'lovestory',
      'love story',
      'affection',
    ],
    queries: [
      'romantic love songs',
      'soft romantic acoustic',
      'love ballads playlist',
    ],
  },
  chill: {
    id: 'chill',
    label: 'Chill & Lo-Fi',
    color: 'mint',
    keywords: [
      'lofi',
      'lo-fi',
      'chill',
      'chillhop',
      'calm',
      'sleep',
      'rain',
      'study',
      'coffee',
      'ambient',
      'midnight',
      'sunset',
      'breeze',
      'peaceful',
      'relax',
      'soft',
    ],
    queries: [
      'lofi chillhop beats',
      'late night chill music',
      'ambient acoustic chill',
    ],
  },
  hype: {
    id: 'hype',
    label: 'Party & Hype',
    color: 'amber',
    keywords: [
      'party',
      'dance',
      'club',
      'gym',
      'workout',
      'remix',
      'bass',
      'drop',
      'fire',
      'hype',
      'pump',
      'energy',
      'trap',
      'phonk',
      'rock',
      'hip hop',
      'upbeat',
    ],
    queries: [
      'upbeat dance party hits',
      'high energy workout music',
      'electronic club mix',
    ],
  },
  nostalgic: {
    id: 'nostalgic',
    label: 'Retro & Synth',
    color: 'lilac',
    keywords: [
      'retro',
      '80s',
      '90s',
      'synthwave',
      'synth',
      'vintage',
      'classic',
      'memory',
      'memories',
      'nostalgia',
      'throwback',
      'neon',
      'dream',
    ],
    queries: [
      'synthwave retro vibes',
      'dreamy indie synth',
      'nostalgic throwback music',
    ],
  },
};

function matchesKeyword(haystack, keyword) {
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`\\b${escaped}\\b`, 'i');
  return pattern.test(haystack);
}

function detectTrackMood(track) {
  if (!track) return null;
  const text = [track.title, track.artist, track.album, track.genre]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  let bestMood = null;
  let bestMatches = [];

  for (const profile of Object.values(MOOD_PROFILES)) {
    const hits = profile.keywords.filter((kw) => matchesKeyword(text, kw));
    if (hits.length > bestMatches.length) {
      bestMatches = hits;
      bestMood = profile;
    }
  }

  if (bestMood) {
    return {
      id: bestMood.id,
      label: bestMood.label,
      color: bestMood.color,
      matchedKeywords: bestMatches,
      queries: bestMood.queries,
    };
  }

  const fallbackGenre = (track.genre || '').trim();
  const fallbackArtist = (track.artist || '').trim();
  return {
    id: 'signature',
    label: fallbackGenre && fallbackGenre !== 'YouTube' ? `${fallbackGenre} Vibe` : 'Artist Radio',
    color: 'lilac',
    matchedKeywords: [],
    queries: [
      [fallbackArtist, fallbackGenre !== 'YouTube' ? fallbackGenre : ''].filter(Boolean).join(' ') ||
        'indie electronic',
    ],
  };
}

function analyzeTasteProfile(tracks = []) {
  const moodCounts = {};
  const artistCounts = {};
  const genreCounts = {};

  for (const t of tracks) {
    if (!t) continue;
    const detected = detectTrackMood(t);
    if (detected && MOOD_PROFILES[detected.id]) {
      moodCounts[detected.id] = (moodCounts[detected.id] || 0) + 1;
    }
    if (t.artist) artistCounts[t.artist] = (artistCounts[t.artist] || 0) + 1;
    if (t.genre && t.genre !== 'YouTube') {
      genreCounts[t.genre] = (genreCounts[t.genre] || 0) + 1;
    }
  }

  const totalMoodHits = Object.values(moodCounts).reduce((a, b) => a + b, 0) || 1;
  const moodBreakdown = Object.entries(moodCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([id, count]) => ({
      id,
      label: MOOD_PROFILES[id].label,
      color: MOOD_PROFILES[id].color,
      count,
      percent: Math.round((count / totalMoodHits) * 100),
    }));

  const topArtists = Object.entries(artistCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([name, count]) => ({ name, count }));

  const topGenres = Object.entries(genreCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([name, count]) => ({ name, count }));

  const dominantMood = moodBreakdown[0] || {
    id: 'chill',
    label: 'Chill & Discovery',
    color: 'mint',
    percent: 100,
  };

  let summary = 'Play or like a few songs and AI DJ will map your personal music taste.';
  if (tracks.length > 0) {
    const artistBit = topArtists[0] ? ` with artists like ${topArtists[0].name}` : '';
    summary = `Your listening leans toward ${dominantMood.label}${artistBit}.`;
  }

  return {
    totalAnalyzed: tracks.length,
    dominantMood,
    moodBreakdown,
    topArtists,
    topGenres,
    summary,
  };
}

async function loadUserTasteTracks(userId) {
  if (!userId) return [];
  const [recentPlays, recentFavs] = await Promise.all([
    PlayHistory.find({ user: userId }).sort({ playedAt: -1 }).limit(15).lean(),
    Favorite.find({ user: userId }).sort({ addedAt: -1 }).limit(10).lean(),
  ]);
  return [...recentPlays.map((p) => p.track), ...recentFavs.map((f) => f.track)].filter(Boolean);
}

async function askGeminiForVibe({ currentTrack, tasteProfile }) {
  if (!env.geminiApiKey) return null;

  const prompt = [
    'You are an AI music DJ like Spotify DJ.',
    'Analyze the current song and listener taste, and return ONLY valid JSON with keys:',
    '{"moodLabel": string, "reason": string, "queries": [string, string]}',
    'Rule: match emotional continuity strictly (breakup -> breakup songs, romantic -> romantic songs, workout -> workout songs, chill -> chill songs).',
    `Current track: ${JSON.stringify({
      title: currentTrack?.title,
      artist: currentTrack?.artist,
      genre: currentTrack?.genre,
    })}`,
    `Listener taste: ${JSON.stringify({
      dominantMood: tasteProfile?.dominantMood?.label,
      topArtists: tasteProfile?.topArtists?.map((a) => a.name),
    })}`,
  ].join('\n');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        env.geminiApiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 200 },
        }),
        signal: controller.signal,
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = raw.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed?.queries) && parsed.queries.length > 0) {
      return {
        moodLabel: String(parsed.moodLabel || '').trim(),
        reason: String(parsed.reason || '').trim(),
        queries: parsed.queries.map((q) => String(q).trim()).filter(Boolean),
      };
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function getAiNextTracks({ currentTrack, userId, excludeIds = [], source = 'auto' } = {}) {
  const userTracks = await loadUserTasteTracks(userId);
  const tasteProfile = analyzeTasteProfile(
    currentTrack ? [currentTrack, ...userTracks] : userTracks
  );

  const trackMood = detectTrackMood(currentTrack);
  const geminiResult = await askGeminiForVibe({ currentTrack, tasteProfile });

  let moodLabel = geminiResult?.moodLabel || trackMood?.label || tasteProfile.dominantMood.label;
  let moodColor = trackMood?.color || tasteProfile.dominantMood.color || 'lilac';
  let queryUsed =
    geminiResult?.queries?.[0] ||
    trackMood?.queries?.[0] ||
    MOOD_PROFILES[tasteProfile.dominantMood.id]?.queries?.[0] ||
    'chill indie pop';

  // If currentTrack has no specific emotional keywords, blend with user's dominant mood if available
  if (
    !geminiResult &&
    trackMood?.id === 'signature' &&
    userTracks.length > 0 &&
    MOOD_PROFILES[tasteProfile.dominantMood.id]
  ) {
    const artistHint = currentTrack?.artist ? `${currentTrack.artist} ` : '';
    queryUsed = `${artistHint}${MOOD_PROFILES[tasteProfile.dominantMood.id].queries[0]}`.trim();
    moodLabel = `${tasteProfile.dominantMood.label}`;
    moodColor = tasteProfile.dominantMood.color;
  }

  const reason =
    geminiResult?.reason ||
    (currentTrack
      ? `Matched "${currentTrack.title}" to ${moodLabel} vibes`
      : `Tailored to your ${moodLabel} listening taste`);

  const searchRes = await searchTracks({ query: queryUsed, limit: 12, source });
  const excluded = new Set([
    ...(Array.isArray(excludeIds) ? excludeIds : []),
    ...(currentTrack?.trackId ? [currentTrack.trackId] : []),
  ]);

  const candidates = (searchRes.tracks || []).filter((t) => !excluded.has(t.trackId));
  const targetMoodId = trackMood?.id;

  const ranked = [...candidates].sort((a, b) => {
    const score = (item) => {
      let s = 0;
      const m = detectTrackMood(item);
      if (targetMoodId && m?.id === targetMoodId) s += 3;
      if (currentTrack?.artist && item.artist?.toLowerCase() === currentTrack.artist.toLowerCase()) {
        s += 1;
      }
      return s;
    };
    return score(b) - score(a);
  });

  return {
    tracks: ranked.slice(0, 6),
    mood: {
      id: trackMood?.id || tasteProfile.dominantMood.id,
      label: moodLabel,
      color: moodColor,
    },
    reason,
    queryUsed,
    aiEngine: geminiResult ? 'gemini' : 'built-in',
    provider: searchRes.provider,
    tasteProfile,
  };
}

async function getTasteInsights({ userId, source = 'auto' } = {}) {
  const userTracks = await loadUserTasteTracks(userId);
  const tasteProfile = analyzeTasteProfile(userTracks);
  const seedMood = MOOD_PROFILES[tasteProfile.dominantMood.id] || MOOD_PROFILES.chill;
  const seedQuery = tasteProfile.topArtists[0]
    ? `${tasteProfile.topArtists[0].name} ${seedMood.queries[0]}`
    : seedMood.queries[0];

  const rec = await searchTracks({ query: seedQuery, limit: 6, source });

  return {
    tasteProfile,
    suggestedTracks: rec.tracks || [],
    provider: rec.provider,
    aiEngine: env.geminiApiKey ? 'gemini-ready' : 'built-in',
  };
}

module.exports = {
  MOOD_PROFILES,
  detectTrackMood,
  analyzeTasteProfile,
  getAiNextTracks,
  getTasteInsights,
};
