import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  Pause,
  Sparkles,
  Heart,
  Radio,
  TrendingUp,
  ListMusic,
  Clock,
  ArrowRight,
  Disc3,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { usePlayerStore } from '../store/usePlayerStore';
import { useLibraryStore } from '../store/useLibraryStore';
import { useAuthStore } from '../store/useAuthStore';
import { getBentoTheme, formatSourceLabel } from '../utils/bentoColors';
import TrackRow from '../components/TrackRow';

export default function DiscoverPage() {
  const [feed, setFeed] = useState(null);
  const [tasteInsights, setTasteInsights] = useState(null);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();
  const { currentTrack, isPlaying, queue, videoMode, playTrack, togglePlay, setQueueOpen } =
    usePlayerStore();
  const { favorites, playlists, history, stats } = useLibraryStore();
  const { user, openAuthModal } = useAuthStore();

  useEffect(() => {
    let active = true;
    setLoading(true);
    const sourceParam = videoMode ? 'auto' : 'audio';
    Promise.all([
      apiRequest(`/api/music/discover?source=${sourceParam}`),
      apiRequest(`/api/ai/taste-profile?source=${sourceParam}`),
    ])
      .then(([discoverData, aiData]) => {
        if (!active) return;
        setFeed(discoverData);
        setTasteInsights(aiData);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, videoMode]);

  if (loading || !feed) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-6 xl:grid-cols-12 gap-4 animate-pulse">
        <div className="xl:col-span-6 h-72 rounded-3xl bg-[#FFE4DC]/70" />
        <div className="xl:col-span-6 h-72 rounded-3xl bg-white" />
        <div className="xl:col-span-4 h-52 rounded-3xl bg-[#DFF1FF]/70" />
        <div className="xl:col-span-2 h-52 rounded-3xl bg-[#DCF8EA]/70" />
        <div className="xl:col-span-6 h-52 rounded-3xl bg-[#F1E6FF]/70" />
      </div>
    );
  }

  const spotlight = currentTrack || feed.featured;
  const isSpotlightPlaying =
    spotlight && currentTrack?.trackId === spotlight.trackId && isPlaying;

  const recentOrChill =
    history.length > 0
      ? history.slice(0, 4).map((h) => h.track)
      : (feed.chillMix || []).slice(0, 4);

  return (
    <div className="space-y-5">
      {/* Main Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-6 xl:grid-cols-12 gap-4">
        {/* 1. Hero Featured Spotlight Bento Tile */}
        <section className="bento-card bento-card-interactive md:col-span-6 xl:col-span-6 p-6 bg-gradient-to-br from-[#FFE4DC] via-[#FFEEDB] to-[#FFF2C6] flex flex-col justify-between min-h-[280px]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 text-[#C83E20] text-xs font-bold">
              <Radio className="w-3.5 h-3.5" />
              {currentTrack ? 'Now Spinning' : 'Featured Pick'}
            </span>
            <span className="px-3 py-1 rounded-full bg-stone-900/10 text-stone-800 text-xs font-semibold">
              {formatSourceLabel(spotlight.source, spotlight.isPreview)}
            </span>
          </div>

          <div className="my-5 flex flex-col sm:flex-row items-center gap-5">
            <div className="relative w-32 h-32 shrink-0">
              <img
                src={spotlight.coverUrl}
                alt={spotlight.title}
                className={`w-32 h-32 rounded-full object-cover border-4 border-white shadow-md ${
                  isSpotlightPlaying ? 'animate-vinyl' : 'animate-vinyl-paused'
                }`}
              />
              <div className="absolute inset-0 m-auto w-7 h-7 rounded-full bg-[#FFF2C6] border-2 border-stone-900/15" />
            </div>

            <div className="min-w-0 text-center sm:text-left">
              <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                {spotlight.genre || 'Music'}
              </p>
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-stone-900 truncate mt-1">
                {spotlight.title}
              </h1>
              <p className="text-sm font-medium text-stone-700 truncate mt-0.5">
                {spotlight.artist}
                {spotlight.album ? ` · ${spotlight.album}` : ''}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    currentTrack?.trackId === spotlight.trackId
                      ? togglePlay()
                      : playTrack(spotlight, feed.trending)
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FF6B4A] hover:bg-[#F25634] text-white text-sm font-bold shadow-sm cursor-pointer transition-transform active:scale-95"
                >
                  {isSpotlightPlaying ? (
                    <>
                      <Pause className="w-4 h-4 fill-current" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>Play Mix</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/search')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white/85 hover:bg-white text-stone-900 text-xs font-bold cursor-pointer"
                >
                  <span>Browse Catalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Colorful Genre Moods Tile */}
        <section className="bento-card md:col-span-6 xl:col-span-6 bg-white p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-xl text-stone-900">Mood & Genre Tiles</h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Tap a color block to explore curated streams
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#F6F4EE] text-xs font-semibold text-stone-600">
              {!videoMode
                ? 'Audio Only · Ad-Free'
                : feed.youtubeConfigured
                  ? 'YouTube Full Tracks'
                  : feed.jamendoConfigured
                    ? 'Jamendo Full Audio'
                    : 'Audius + Previews'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
            {(feed.genres || []).map((g) => {
              const theme = getBentoTheme(g.color);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => navigate(`/search?q=${encodeURIComponent(g.query)}&genre=${encodeURIComponent(g.label)}`)}
                  className={`bento-card-interactive ${theme.bg} rounded-2xl p-4 text-left border border-stone-900/10 cursor-pointer flex flex-col justify-between min-h-[88px]`}
                >
                  <span className={`w-3 h-3 rounded-full ${theme.dot}`} />
                  <div>
                    <p className="font-display font-bold text-sm text-stone-900">{g.label}</p>
                    <p className="text-[11px] font-medium text-stone-600">Explore tracks →</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Live Queue Tile (Sky Pop) */}
        <section className="bento-card md:col-span-3 xl:col-span-4 bg-[#DFF1FF] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[#0EA5E9] text-white flex items-center justify-center">
                <ListMusic className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-display font-bold text-base text-stone-900">Up Next Queue</h2>
                <p className="text-[11px] text-stone-600">{queue.length} queued</p>
              </div>
            </div>
            {queue.length > 0 && (
              <button
                type="button"
                onClick={() => setQueueOpen(true)}
                className="text-xs font-bold text-[#0369A1] hover:underline cursor-pointer"
              >
                Manage
              </button>
            )}
          </div>

          {queue.length === 0 ? (
            <div className="bg-white/75 rounded-2xl p-4 text-center">
              <p className="text-xs font-semibold text-stone-700">Queue is empty</p>
              <p className="text-[11px] text-stone-500 mt-1">
                Use + Queue on any track to line up your session.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {queue.slice(0, 3).map((item, idx) => (
                <button
                  key={`${item.trackId}-${idx}`}
                  type="button"
                  onClick={() => playTrack(item, queue)}
                  className="w-full flex items-center gap-2.5 p-2 rounded-2xl bg-white/80 hover:bg-white transition-colors text-left cursor-pointer"
                >
                  <img
                    src={item.coverUrl}
                    alt={item.title}
                    className="w-9 h-9 rounded-xl object-cover bg-stone-100 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-stone-900 truncate">{item.title}</p>
                    <p className="text-[11px] text-stone-500 truncate">{item.artist}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* 4. Vibe Pulse / Stats Tile (Mint Fizz) */}
        <section className="bento-card md:col-span-3 xl:col-span-2 bg-[#DCF8EA] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="w-8 h-8 rounded-xl bg-[#10B981] text-white flex items-center justify-center">
              <Heart className="w-4 h-4 fill-current" />
            </span>
            <span className="text-[11px] font-bold text-[#047857] uppercase">Your Pulse</span>
          </div>

          {user ? (
            <div className="mt-4 space-y-2">
              <div>
                <p className="font-display font-bold text-2xl text-stone-900">{favorites.length}</p>
                <p className="text-xs text-stone-600">Liked songs</p>
              </div>
              <div className="pt-2 border-t border-stone-900/10 flex items-center justify-between text-xs">
                <span className="text-stone-600">Playlists</span>
                <span className="font-bold text-stone-900">{playlists.length}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-stone-600">7d Plays</span>
                <span className="font-bold text-stone-900">{stats.weeklyPlays || 0}</span>
              </div>
            </div>
          ) : (
            <div className="mt-4">
              <p className="text-xs font-semibold text-stone-700 mb-3">
                Sign in to save likes, playlists & listening stats.
              </p>
              <button
                type="button"
                onClick={() => openAuthModal('signup')}
                className="w-full py-2 rounded-xl bg-[#10B981] text-white text-xs font-bold cursor-pointer hover:bg-[#059669]"
              >
                Create Account
              </button>
            </div>
          )}
        </section>

        {/* 5. AI Music Taste & Vibe DJ Tile (Lilac Haze) */}
        <section className="bento-card md:col-span-6 xl:col-span-6 bg-[#F1E6FF] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-[#8B5CF6] text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display font-bold text-base text-stone-900">
                    AI DJ · Your Taste
                  </h2>
                  {tasteInsights?.tasteProfile?.dominantMood?.label && (
                    <span className="px-2 py-0.5 rounded-full bg-white text-[10px] font-bold text-[#6D28D9]">
                      {tasteInsights.tasteProfile.dominantMood.label}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-stone-600 truncate">
                  {tasteInsights?.tasteProfile?.summary ||
                    'Auto-matches breakup, romantic, chill, and hype vibes'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                tasteInsights?.suggestedTracks?.[0] &&
                playTrack(tasteInsights.suggestedTracks[0], tasteInsights.suggestedTracks)
              }
              className="px-3 py-1.5 rounded-full bg-[#8B5CF6] text-white text-xs font-bold hover:bg-[#7C3AED] cursor-pointer shrink-0"
            >
              Spin AI Mix
            </button>
          </div>

          {tasteInsights?.tasteProfile?.moodBreakdown?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {tasteInsights.tasteProfile.moodBreakdown.slice(0, 4).map((m) => (
                <span
                  key={m.id}
                  className="px-2.5 py-0.5 rounded-full bg-white/80 text-[11px] font-bold text-stone-700"
                >
                  {m.label} · {m.percent}%
                </span>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(tasteInsights?.suggestedTracks || []).slice(0, 4).map((track) => (
              <button
                key={track.trackId}
                type="button"
                onClick={() => playTrack(track)}
                className="flex items-center gap-3 p-2.5 rounded-2xl bg-white/85 hover:bg-white transition-colors text-left cursor-pointer border border-stone-900/8"
              >
                <img
                  src={track.coverUrl}
                  alt={track.title}
                  className="w-11 h-11 rounded-xl object-cover shrink-0 bg-stone-100"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-stone-900 truncate">{track.title}</p>
                  <p className="text-[11px] text-stone-500 truncate">{track.artist}</p>
                </div>
                <Play className="w-4 h-4 text-[#8B5CF6] shrink-0" />
              </button>
            ))}
          </div>
        </section>

        {/* 6. Recently Played / Chill Mix Tile (Buttercream Amber) */}
        <section className="bento-card md:col-span-6 xl:col-span-6 bg-[#FFF2C6] p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[#F59E0B] text-white flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-display font-bold text-base text-stone-900">
                  {history.length > 0 ? 'Recently Played' : 'Chill Afternoon Mix'}
                </h2>
                <p className="text-[11px] text-stone-600">
                  {history.length > 0 ? 'Jump back in' : 'Warm instrumental vibes'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {recentOrChill.map((track) => (
              <button
                key={track.trackId}
                type="button"
                onClick={() => playTrack(track, recentOrChill)}
                className="group bg-white/85 hover:bg-white rounded-2xl p-2.5 text-left border border-stone-900/8 transition-all cursor-pointer"
              >
                <div className="relative aspect-square rounded-xl overflow-hidden bg-stone-100 mb-2">
                  <img
                    src={track.coverUrl}
                    alt={track.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  <span className="absolute bottom-1.5 right-1.5 w-7 h-7 rounded-full bg-[#18181B] text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow">
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  </span>
                </div>
                <p className="text-xs font-bold text-stone-900 truncate">{track.title}</p>
                <p className="text-[11px] text-stone-500 truncate">{track.artist}</p>
              </button>
            ))}
          </div>
        </section>

        {/* 7. Indie Spotlight Quick Tile (Coral Punch) */}
        <section className="bento-card md:col-span-6 xl:col-span-6 bg-[#FFE4DC] p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[#FF6B4A] text-white flex items-center justify-center">
                <Disc3 className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-display font-bold text-base text-stone-900">Indie Spotlight</h2>
                <p className="text-[11px] text-stone-600">Colorful synth & indie grooves</p>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            {(feed.indieSpotlight || []).slice(0, 3).map((track) => (
              <TrackRow key={track.trackId} track={track} list={feed.indieSpotlight} />
            ))}
          </div>
        </section>

        {/* 8. Trending Now Full-Width Bento Mosaic */}
        <section className="bento-card md:col-span-6 xl:col-span-12 bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-2xl bg-[#18181B] text-white flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-display font-bold text-xl text-stone-900">Trending Tracks</h2>
                <p className="text-xs text-stone-500">
                  Play instantly, like, queue, or save to any Bento playlist
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
            {(feed.trending || []).map((track, idx) => (
              <TrackRow
                key={track.trackId}
                track={track}
                list={feed.trending}
                index={idx}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
