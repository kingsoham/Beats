const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const env = require('../src/config/env');
const TrackCache = require('../src/models/TrackCache');
const { parseIsoDuration } = require('../src/services/musicProvider');
const { detectTrackMood } = require('../src/services/aiVibeEngine');

const sampleTrack = {
  trackId: 'test-track-1',
  title: 'Solaris Breeze',
  artist: 'Mika Tan',
  album: 'Pastel Sky',
  genre: 'Synthwave',
  durationSec: 195,
  coverUrl: 'https://example.com/cover.jpg',
  streamUrl: 'https://example.com/track.mp3',
  source: 'jamendo',
  isPreview: false,
};

const sampleTrackTwo = {
  trackId: 'test-track-2',
  title: 'Mint Tea',
  artist: 'Lofi Garden',
  album: 'Morning Desk',
  genre: 'Lo-Fi',
  durationSec: 142,
  coverUrl: 'https://example.com/cover2.jpg',
  streamUrl: 'https://example.com/track2.mp3',
  source: 'jamendo',
  isPreview: false,
};

describe('BentoBeats API', () => {
  let userAToken = '';
  let userBToken = '';

  beforeAll(async () => {
    await connectDB();
  }, 60000);

  afterAll(async () => {
    await disconnectDB();
  });

  test('health check returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  test('auth signup, duplicate rejection, login, and protected /me', async () => {
    const signupRes = await request(app).post('/api/auth/signup').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    });
    expect(signupRes.status).toBe(201);
    expect(signupRes.body.token).toBeTruthy();
    expect(signupRes.body.user.email).toBe('alice@example.com');
    expect(signupRes.body.user.passwordHash).toBeUndefined();
    userAToken = signupRes.body.token;

    const dupRes = await request(app).post('/api/auth/signup').send({
      name: 'Alice Two',
      email: 'alice@example.com',
      password: 'password123',
    });
    expect(dupRes.status).toBe(409);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'password123',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeTruthy();

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'wrong',
    });
    expect(badLogin.status).toBe(401);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.name).toBe('Alice');

    const expiredToken = jwt.sign({ sub: signupRes.body.user.id }, env.jwtSecret, {
      expiresIn: '-1s',
    });
    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expiredRes.status).toBe(401);

    const userBRes = await request(app).post('/api/auth/signup').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'password123',
    });
    userBToken = userBRes.body.token;
  });

  test('playlist CRUD, track management, reorder, and ownership isolation', async () => {
    const createRes = await request(app)
      .post('/api/playlists')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ name: 'Sunny Coding', accentColor: 'mint' });
    expect(createRes.status).toBe(201);
    const playlistId = createRes.body.playlist._id;

    // User B cannot read or mutate User A's playlist
    const forbiddenGet = await request(app)
      .get(`/api/playlists/${playlistId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    expect(forbiddenGet.status).toBe(403);

    const forbiddenDelete = await request(app)
      .delete(`/api/playlists/${playlistId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    expect(forbiddenDelete.status).toBe(403);

    // Add two tracks
    await request(app)
      .post(`/api/playlists/${playlistId}/tracks`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ track: sampleTrack });

    const addSecond = await request(app)
      .post(`/api/playlists/${playlistId}/tracks`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ track: sampleTrackTwo });
    expect(addSecond.body.playlist.tracks).toHaveLength(2);

    // Reorder tracks
    const reorderRes = await request(app)
      .put(`/api/playlists/${playlistId}/reorder`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ trackIds: ['test-track-2', 'test-track-1'] });
    expect(reorderRes.status).toBe(200);
    expect(reorderRes.body.playlist.tracks[0].trackId).toBe('test-track-2');

    // Rename playlist
    const renameRes = await request(app)
      .patch(`/api/playlists/${playlistId}`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ name: 'Morning Focus' });
    expect(renameRes.status).toBe(200);
    expect(renameRes.body.playlist.name).toBe('Morning Focus');

    // Remove track
    const removeTrackRes = await request(app)
      .delete(`/api/playlists/${playlistId}/tracks/test-track-1`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(removeTrackRes.status).toBe(200);
    expect(removeTrackRes.body.playlist.tracks).toHaveLength(1);

    // Delete playlist
    const delRes = await request(app)
      .delete(`/api/playlists/${playlistId}`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(delRes.status).toBe(200);
  });

  test('favorites toggle and history/stats work per user', async () => {
    const toggleOn = await request(app)
      .post('/api/favorites/toggle')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ track: sampleTrack });
    expect(toggleOn.status).toBe(201);
    expect(toggleOn.body.favorited).toBe(true);

    const listRes = await request(app)
      .get('/api/favorites')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(listRes.body.favorites).toHaveLength(1);

    const toggleOff = await request(app)
      .post('/api/favorites/toggle')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ track: sampleTrack });
    expect(toggleOff.status).toBe(200);
    expect(toggleOff.body.favorited).toBe(false);

    const histPost = await request(app)
      .post('/api/history')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ track: sampleTrack });
    expect(histPost.status).toBe(201);

    const statsRes = await request(app)
      .get('/api/history/stats')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.weeklyPlays).toBe(1);
    expect(statsRes.body.topArtists[0].name).toBe('Mika Tan');
  });

  test('music search uses MongoDB TrackCache on repeat queries', async () => {
    await TrackCache.create({
      cacheKey: 'search:cachedmix::16',
      query: 'cachedmix',
      source: 'jamendo',
      tracks: [sampleTrack],
      expiresAt: new Date(Date.now() + 60000),
    });

    const searchRes = await request(app).get('/api/music/search?q=cachedmix&limit=16');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.cached).toBe(true);
    expect(searchRes.body.tracks).toHaveLength(1);
    expect(searchRes.body.tracks[0].title).toBe('Solaris Breeze');
  });

  test('YouTube search normalizes tracks, parses ISO durations, and caches results', async () => {
    expect(parseIsoDuration('PT3M45S')).toBe(225);
    expect(parseIsoDuration('PT1H2M5S')).toBe(3725);

    const prevKey = env.youtubeApiKey;
    const prevFetch = global.fetch;
    env.youtubeApiKey = 'test-yt-key';

    global.fetch = jest.fn(async (url) => {
      if (String(url).includes('/youtube/v3/search')) {
        return {
          ok: true,
          json: async () => ({
            items: [
              {
                id: { videoId: 'dQw4w9WgXcQ' },
                snippet: {
                  title: 'Midnight &amp; Echoes',
                  channelTitle: 'Synth Collective - Topic',
                  thumbnails: { high: { url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg' } },
                },
              },
            ],
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({
          items: [{ id: 'dQw4w9WgXcQ', contentDetails: { duration: 'PT4M12S' } }],
        }),
      };
    });

    try {
      const res = await request(app).get('/api/music/search?q=midnight&source=youtube&limit=5');
      expect(res.status).toBe(200);
      expect(res.body.provider).toBe('youtube');
      expect(res.body.youtubeConfigured).toBe(true);
      expect(res.body.tracks).toHaveLength(1);
      expect(res.body.tracks[0]).toMatchObject({
        trackId: 'youtube-dQw4w9WgXcQ',
        videoId: 'dQw4w9WgXcQ',
        title: 'Midnight & Echoes',
        artist: 'Synth Collective',
        durationSec: 252,
        source: 'youtube',
        isPreview: false,
      });

      const cachedRes = await request(app).get('/api/music/search?q=midnight&source=youtube&limit=5');
      expect(cachedRes.status).toBe(200);
      expect(cachedRes.body.cached).toBe(true);
      expect(global.fetch).toHaveBeenCalledTimes(2);
    } finally {
      env.youtubeApiKey = prevKey;
      global.fetch = prevFetch;
    }
  });

  test('audio-only mode skips YouTube and returns full-length Audius tracks', async () => {
    const prevKey = env.youtubeApiKey;
    const prevJamendo = env.jamendoClientId;
    const prevFetch = global.fetch;
    env.youtubeApiKey = 'test-yt-key';
    env.jamendoClientId = '';

    global.fetch = jest.fn(async (url) => {
      if (String(url).includes('api.audius.co')) {
        return {
          ok: true,
          json: async () => ({
            data: [
              {
                id: '93v00',
                title: 'Star Hunter',
                genre: 'Electronic',
                duration: 292,
                is_streamable: true,
                access: { stream: true },
                user: { name: 'Synth Hero' },
                artwork: { '480x480': 'https://example.com/art.jpg' },
              },
            ],
          }),
        };
      }
      throw new Error(`Unexpected URL called in audio-only mode: ${url}`);
    });

    try {
      const res = await request(app).get('/api/music/search?q=starhunter&source=audio&limit=4');
      expect(res.status).toBe(200);
      expect(res.body.provider).toBe('audius');
      expect(res.body.tracks).toHaveLength(1);
      expect(res.body.tracks[0]).toMatchObject({
        trackId: 'audius-93v00',
        title: 'Star Hunter',
        artist: 'Synth Hero',
        durationSec: 292,
        streamUrl: 'https://api.audius.co/v1/tracks/93v00/stream',
        source: 'audius',
        isPreview: false,
      });
    } finally {
      env.youtubeApiKey = prevKey;
      env.jamendoClientId = prevJamendo;
      global.fetch = prevFetch;
    }
  });

  test('AI DJ matches breakup -> breakup and romantic -> romantic + taste profile', async () => {
    expect(detectTrackMood({ title: 'Channa Mereya (Sad Breakup)', artist: 'Arijit' }).id).toBe(
      'breakup'
    );
    expect(detectTrackMood({ title: 'Perfect Romantic Love Song', artist: 'Ed' }).id).toBe(
      'romantic'
    );

    // Seed TrackCache for breakup & romantic queries so tests stay deterministic & fast
    await TrackCache.create([
      {
        cacheKey: 'search:sad breakup songs::12:audio',
        query: 'sad breakup songs',
        source: 'audius',
        tracks: [
          {
            trackId: 'breakup-next-1',
            title: 'Lonely Goodbye',
            artist: 'Acoustic Tears',
            genre: 'Sad',
            durationSec: 210,
            streamUrl: 'https://example.com/sad1.mp3',
            source: 'audius',
            isPreview: false,
          },
        ],
        expiresAt: new Date(Date.now() + 60000),
      },
      {
        cacheKey: 'search:romantic love songs::12:audio',
        query: 'romantic love songs',
        source: 'audius',
        tracks: [
          {
            trackId: 'romantic-next-1',
            title: 'Forever With You',
            artist: 'Warm Hearts',
            genre: 'Romantic',
            durationSec: 205,
            streamUrl: 'https://example.com/love1.mp3',
            source: 'audius',
            isPreview: false,
          },
        ],
        expiresAt: new Date(Date.now() + 60000),
      },
    ]);

    const breakupRes = await request(app)
      .post('/api/ai/next-tracks')
      .send({
        currentTrack: {
          trackId: 'seed-breakup',
          title: 'Heartbreak Tears',
          artist: 'Sad Artist',
          streamUrl: 'https://example.com/seed1.mp3',
        },
        source: 'audio',
      });
    expect(breakupRes.status).toBe(200);
    expect(breakupRes.body.mood.id).toBe('breakup');
    expect(breakupRes.body.tracks[0].trackId).toBe('breakup-next-1');

    const romanticRes = await request(app)
      .post('/api/ai/next-tracks')
      .send({
        currentTrack: {
          trackId: 'seed-romantic',
          title: 'Tum Hi Ho Romantic Love',
          artist: 'Romance Artist',
          streamUrl: 'https://example.com/seed2.mp3',
        },
        source: 'audio',
      });
    expect(romanticRes.status).toBe(200);
    expect(romanticRes.body.mood.id).toBe('romantic');
    expect(romanticRes.body.tracks[0].trackId).toBe('romantic-next-1');

    // Logged-in taste profile reflects user's history
    const tasteRes = await request(app)
      .get('/api/ai/taste-profile?source=audio')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(tasteRes.status).toBe(200);
    expect(tasteRes.body.tasteProfile.totalAnalyzed).toBeGreaterThanOrEqual(1);
    expect(tasteRes.body.tasteProfile.summary).toBeTruthy();
  });
});
