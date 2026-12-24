import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Play,
  Pause,
  Heart,
  ArrowRight,
  User,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { usePlayerStore } from '../store/usePlayerStore';
import { useLibraryStore } from '../store/useLibraryStore';
import { useAuthStore } from '../store/useAuthStore';
import { getBentoTheme } from '../utils/bentoColors';
import TrackRow from '../components/TrackRow';

export default function DiscoverPage() {
  const [feed, setFeed] = useState(null);
  const [followedArtists, setFollowedArtists] = useState([]);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();
  const { currentTrack, isPlaying, playTrack, togglePlay } = usePlayerStore();
  const { history, favoriteIds, toggleFavorite } = useLibraryStore();
  const { user, openAuthModal } = useAuthStore();

  useEffect(() => {
    let active = true;
    setLoading(true);
    const reqs = [apiRequest('/api/music/discover')];
    if (user) {
      reqs.push(apiRequest('/api/music/following').catch(() => ({ artists: [] })));
    }
    Promise.all(reqs)
      .then(([discoverData, followingData]) => {
        if (!active) return;
        setFeed(discoverData);
        setFollowedArtists(user ? followingData?.artists || [] : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  if (loading || !feed) {
    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 h-52 rounded-lg bg-[#FBEAE4]/80" />
          <div className="lg:col-span-4 h-52 rounded-lg bg-white/70 border border-stone-900/8" />
        </div>
        <div className="h-32 rounded-lg bg-white/60" />
        <div className="h-64 rounded-lg bg-white/60" />
      </div>
    );
  }

  const spotlight = currentTrack || feed.featured;
  const isSpotlightPlaying =
    spotlight && currentTrack?.trackId === spotlight.trackId && isPlaying;
  const isSpotlightFav = spotlight ? Boolean(favoriteIds[spotlight.trackId]) : false;

  const continueTracks =
    history.length > 0
      ? history.slice(0, 4).map((h) => h.track)
      : (feed.chillMix || []).slice(0, 4);

  const artistsToShow =
    followedArtists.length > 0 ? followedArtists : feed.artists || [];
  const showingFollowed = followedArtists.length > 0;

  return (
    <div className="space-y-9">
      {/* Row 1: Featured Hero + Compact Genre Shelf */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-8 bg-[#FBEAE4] rounded-xl p-6 sm:p-7 border border-stone-900/10 flex flex-col justify-center">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <img
              src={spotlight.coverUrl}
              alt={spotlight.title}
              className="w-32 h-32 sm:w-36 sm:h-36 rounded-lg object-cover border border-stone-900/12 shrink-0 bg-white"
            />

            <div className="min-w-0 flex-1 text-center sm:text-left">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#9A2F16]">
                {currentTrack ? 'Now Playing' : 'Featured Track'}
              </p>
              <h1 className="font-display font-bold text-2xl sm:text-4xl text-stone-900 truncate mt-1.5 leading-tight">
                {spotlight.title}
              </h1>
              <p className="text-sm font-medium text-stone-700 truncate mt-1">
                {spotlight.artistId ? (
                  <Link
                    to={`/artist/${encodeURIComponent(spotlight.artistId)}`}
                    className="hover:underline underline-offset-4"
                  >
                    {spotlight.artist}
                  </Link>
                ) : (
                  spotlight.artist
                )}
                {spotlight.album ? ` · ${spotlight.album}` : ''}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    currentTrack?.trackId === spotlight.trackId
                      ? togglePlay()
                      : playTrack(spotlight, feed.trending)
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D94826] hover:bg-[#BE3B1C] text-white text-sm font-semibold cursor-pointer transition-colors"
                >
                  {isSpotlightPlaying ? (
                    <>
                      <Pause className="w-4 h-4 fill-current" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>Play</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!user) return openAuthModal('login');
                    return toggleFavorite(spotlight);
                  }}
                  aria-label={isSpotlightFav ? 'Remove from favorites' : 'Save to favorites'}
                  aria-pressed={isSpotlightFav}
                  className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold border cursor-pointer transition-colors ${
                    isSpotlightFav
                      ? 'bg-[#18181B] text-white border-[#18181B]'
                      : 'bg-white text-stone-900 border-stone-900/15 hover:bg-stone-50'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isSpotlightFav ? 'fill-current' : ''}`} />
                  <span>{isSpotlightFav ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="lg:col-span-4 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-stone-900/12">
            <h2 className="font-display font-bold text-base text-stone-900">Genres</h2>
            <Link
              to="/search"
              className="text-xs font-semibold text-stone-600 hover:text-stone-900"
            >
              All
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2 flex-1">
            {(feed.genres || []).map((g) => {
              const theme = getBentoTheme(g.color);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() =>
                    navigate(
                      `/search?q=${encodeURIComponent(g.query)}&genre=${encodeURIComponent(g.label)}`
                    )
                  }
                  className={`bento-card-interactive ${theme.bg} rounded-lg px-3.5 py-2.5 text-left border border-stone-900/8 cursor-pointer flex items-center`}
                >
                  <p className="font-display font-bold text-sm text-stone-900 truncate">
                    {g.label}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Row 2: Artists / Following (borderless editorial shelf) */}
      {artistsToShow.length > 0 && (
        <section>
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-stone-900/10">
            <h2 className="font-display font-bold text-xl text-stone-900">
              {showingFollowed ? 'Artists You Follow' : 'Artists'}
            </h2>
            <Link
              to="/search"
              className="inline-flex items-center gap-1 text-xs font-semibold text-stone-600 hover:text-stone-900"
            >
              <span>Browse</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-4">
            {artistsToShow.slice(0, 6).map((artist) => (
              <Link
                key={artist.id}
                to={`/artist/${encodeURIComponent(artist.id)}`}
                className="group flex flex-col items-center text-center py-2 px-1 rounded-lg hover:bg-white/70 transition-colors"
              >
                {artist.image ? (
                  <img
                    src={artist.image}
                    alt={artist.name}
                    loading="lazy"
                    className="w-20 h-20 rounded-full object-cover bg-stone-200 border border-stone-900/10 mb-2.5"
                  />
                ) : (
                  <span className="w-20 h-20 rounded-full bg-stone-200 flex items-center justify-center mb-2.5">
                    <User className="w-6 h-6 text-stone-500" />
                  </span>
                )}
                <p className="text-xs font-semibold text-stone-900 truncate w-full group-hover:underline underline-offset-4">
                  {artist.name}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Row 3: Popular Tracks (flat hairline rows) */}
      <section>
        <div className="flex items-center justify-between pb-3 mb-2 border-b border-stone-900/10">
          <h2 className="font-display font-bold text-xl text-stone-900">Popular Tracks</h2>
          <span className="text-xs font-medium text-stone-600 tabular-nums">
            {(feed.trending || []).length} tracks
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-0.5">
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

      {/* Row 4: Recently Played / Lo-Fi Selection */}
      {continueTracks.length > 0 && (
        <section>
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-stone-900/10">
            <h2 className="font-display font-bold text-xl text-stone-900">
              {history.length > 0 ? 'Recently Played' : 'Lo-Fi Selection'}
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {continueTracks.map((track) => (
              <button
                key={track.trackId}
                type="button"
                onClick={() => playTrack(track, continueTracks)}
                className="group text-left cursor-pointer"
              >
                <div className="relative aspect-square rounded-lg overflow-hidden bg-stone-200 border border-stone-900/10 mb-2.5">
                  <img
                    src={track.coverUrl}
                    alt={track.title}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-2 right-2 w-9 h-9 rounded-md bg-[#18181B] text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </span>
                </div>
                <p className="text-sm font-semibold text-stone-900 truncate group-hover:underline underline-offset-4">
                  {track.title}
                </p>
                <p className="text-xs text-stone-600 truncate">{track.artist}</p>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
