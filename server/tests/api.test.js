const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const env = require('../src/config/env');
const TrackCache = require('../src/models/TrackCache');
const {
  decryptSaavnUrl,
  buildDidYouMean,
  rankTracks,
} = require('../src/services/musicProvider');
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
  source: 'curated',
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
  source: 'curated',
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
      source: 'curated',
      tracks: [sampleTrack],
      expiresAt: new Date(Date.now() + 60000),
    });

    const searchRes = await request(app).get('/api/music/search?q=cachedmix&limit=16');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.cached).toBe(true);
    expect(searchRes.body.tracks).toHaveLength(1);
    expect(searchRes.body.tracks[0].title).toBe('Solaris Breeze');
  });

  test('JioSaavn search decrypts media URLs, normalizes tracks, and caches results', async () => {
    const encryptedSample =
      'ID2ieOjCrwfgWvL5sXl4B1ImC5QfbsDy8nVlJ30W/JWSHLJuuQw3aQwm7MpPuw33buRfgf8pZQ4/IwtEzJQ4+Rw7tS9a8Gtq';
    const decrypted = decryptSaavnUrl(encryptedSample, true);
    expect(decrypted).toBe('https://aac.saavncdn.com/423/852ad6cc81d7733c5e9bfc46d7b063e2_320.mp4');

    const prevFetch = global.fetch;
    global.fetch = jest.fn(async () => ({
      ok: true,
      json: async () => ({
        results: [
          {
            id: 'KGfDrbWe',
            title: 'Kesariya &amp; Love',
            subtitle: 'Pritam, Arijit Singh - Brahmastra',
            language: 'hindi',
            image: 'https://c.saavncdn.com/423/test-150x150.jpg',
            more_info: {
              album: 'Brahmastra',
              duration: '268',
              '320kbps': 'true',
              encrypted_media_url: encryptedSample,
              artistMap: {
                primary_artists: [{ name: 'Pritam' }, { name: 'Arijit Singh' }],
              },
            },
          },
        ],
      }),
    }));

    try {
      const res = await request(app).get('/api/music/search?q=kesariyatest&limit=4');
      expect(res.status).toBe(200);
      expect(res.body.provider).toBe('jiosaavn');
      expect(res.body.tracks).toHaveLength(1);
      expect(res.body.tracks[0]).toMatchObject({
        trackId: 'jiosaavn-KGfDrbWe',
        title: 'Kesariya & Love',
        artist: 'Pritam, Arijit Singh',
        album: 'Brahmastra',
        durationSec: 268,
        coverUrl: 'https://c.saavncdn.com/423/test-500x500.jpg',
        streamUrl: decrypted,
        source: 'jiosaavn',
        isPreview: false,
      });

      const cachedRes = await request(app).get('/api/music/search?q=kesariyatest&limit=4');
      expect(cachedRes.status).toBe(200);
      expect(cachedRes.body.cached).toBe(true);
      expect(global.fetch).toHaveBeenCalledTimes(1);
    } finally {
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
        cacheKey: 'search:sad breakup songs::12',
        query: 'sad breakup songs',
        source: 'curated',
        tracks: [
          {
            trackId: 'breakup-next-1',
            title: 'Lonely Goodbye',
            artist: 'Acoustic Tears',
            genre: 'Sad',
            durationSec: 210,
            streamUrl: 'https://example.com/sad1.mp3',
            source: 'curated',
            isPreview: false,
          },
        ],
        expiresAt: new Date(Date.now() + 60000),
      },
      {
        cacheKey: 'search:romantic love songs::12',
        query: 'romantic love songs',
        source: 'curated',
        tracks: [
          {
            trackId: 'romantic-next-1',
            title: 'Forever With You',
            artist: 'Warm Hearts',
            genre: 'Romantic',
            durationSec: 205,
            streamUrl: 'https://example.com/love1.mp3',
            source: 'curated',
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
      });
    expect(romanticRes.status).toBe(200);
    expect(romanticRes.body.mood.id).toBe('romantic');
    expect(romanticRes.body.tracks[0].trackId).toBe('romantic-next-1');

    // Logged-in taste profile reflects user's history
    const tasteRes = await request(app)
      .get('/api/ai/taste-profile')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(tasteRes.status).toBe(200);
    expect(tasteRes.body.tasteProfile.totalAnalyzed).toBeGreaterThanOrEqual(1);
    expect(tasteRes.body.tasteProfile.summary).toBeTruthy();
  });

  test('URL validation rejects non-http(s) streamUrl and logout revokes JWT', async () => {
    const badFav = await request(app)
      .post('/api/favorites/toggle')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        track: {
          trackId: 'bad-track',
          title: 'Bad URL',
          artist: 'Tester',
          streamUrl: 'javascript:alert(1)',
        },
      });
    expect(badFav.status).toBe(400);

    // 1-character search query skips upstream and cache
    const shortRes = await request(app).get('/api/music/search?q=a');
    expect(shortRes.status).toBe(200);
    expect(shortRes.body.provider).toBe('curated');
    expect(shortRes.body.cached).toBe(false);

    // Revoking JWT via logout invalidates subsequent /me requests
    const tempSignup = await request(app).post('/api/auth/signup').send({
      name: 'Charlie',
      email: 'charlie@example.com',
      password: 'password123',
    });
    const tempToken = tempSignup.body.token;
    expect(tempToken).toBeTruthy();

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${tempToken}`);
    expect(logoutRes.status).toBe(200);

    const afterLogout = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tempToken}`);
    expect(afterLogout.status).toBe(401);
  });

  test('smart search typo correction, ranking priority, search history isolation, and artist follow', async () => {
    // Fuzzy typo correction
    expect(
      buildDidYouMean(
        'arijit sing',
        [{ name: 'Arijit Singh', image: 'https://c.saavncdn.com/artists/arijit.jpg' }],
        []
      )
    ).toBe('Arijit Singh');
    expect(
      buildDidYouMean(
        'shreya goshal',
        [{ name: 'Shreya Ghoshal', image: 'https://c.saavncdn.com/artists/shreya.jpg' }],
        []
      )
    ).toBe('Shreya Ghoshal');

    // Ranking priority: exact match beats personalized/popular partial match
    const ranked = rankTracks(
      [
        { trackId: '1', title: 'Believer Remix', artist: 'Someone', playCount: 99999999 },
        { trackId: '2', title: 'Believer', artist: 'Imagine Dragons', playCount: 100 },
      ],
      'Believer',
      {
        searchedQueries: new Set(['believer remix']),
        playCountsByTrackId: { 1: 50 },
        playCountsByTitle: {},
      }
    );
    expect(ranked[0].trackId).toBe('2');

    // Search history CRUD + strict per-user isolation
    const addHist = await request(app)
      .post('/api/search-history')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ query: 'Tum Hi Ho' });
    expect(addHist.status).toBe(201);
    const histId = addHist.body.item._id;

    const userAList = await request(app)
      .get('/api/search-history')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(userAList.body.items.some((i) => i.query === 'Tum Hi Ho')).toBe(true);

    const userBList = await request(app)
      .get('/api/search-history')
      .set('Authorization', `Bearer ${userBToken}`);
    expect(userBList.body.items.some((i) => i.query === 'Tum Hi Ho')).toBe(false);

    const userBDel = await request(app)
      .delete(`/api/search-history/${histId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    expect(userBDel.status).toBe(404);

    const userADel = await request(app)
      .delete(`/api/search-history/${histId}`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(userADel.status).toBe(200);

    // Artist follow toggle
    const followOn = await request(app)
      .post('/api/music/artist/459320/follow')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ name: 'Arijit Singh', image: 'https://c.saavncdn.com/artists/arijit.jpg' });
    expect(followOn.status).toBe(201);
    expect(followOn.body.followed).toBe(true);

    const followOff = await request(app)
      .post('/api/music/artist/459320/follow')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ name: 'Arijit Singh' });
    expect(followOff.status).toBe(200);
    expect(followOff.body.followed).toBe(false);
  });

  test('auth config exposes Google status and Google endpoint handles unconfigured/missing token', async () => {
    const prevGoogleId = env.googleClientId;
    env.googleClientId = '';
    try {
      const cfg = await request(app).get('/api/auth/config');
      expect(cfg.status).toBe(200);
      expect(cfg.body.googleEnabled).toBe(false);

      const unconf = await request(app).post('/api/auth/google').send({ credential: 'abc' });
      expect(unconf.status).toBe(503);

      env.googleClientId = 'test-google-client-id.apps.googleusercontent.com';
      const missingCred = await request(app).post('/api/auth/google').send({});
      expect(missingCred.status).toBe(400);
    } finally {
      env.googleClientId = prevGoogleId;
    }
  });

  test('security headers, CORS allowlist, and NoSQL operator sanitization', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toContain("default-src 'none'");
    expect(res.headers['referrer-policy']).toBe('no-referrer');

    const badOrigin = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil-attacker.example');
    expect(badOrigin.status).toBe(403);

    const nosqlLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: null }, password: { $ne: null } });
    expect(nosqlLogin.status).toBe(401);
  });
});
