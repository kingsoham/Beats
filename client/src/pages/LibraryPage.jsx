import { Heart, Clock, BarChart3, Sparkles } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useLibraryStore } from '../store/useLibraryStore';
import TrackRow from '../components/TrackRow';

export default function LibraryPage() {
  const { user, openAuthModal } = useAuthStore();
  const { favorites, history, stats } = useLibraryStore();

  if (!user) {
    return (
      <div className="bento-card bg-gradient-to-br from-[#DCF8EA] via-[#DFF1FF] to-[#F1E6FF] p-10 text-center max-w-2xl mx-auto mt-8">
        <div className="w-14 h-14 rounded-3xl bg-white mx-auto flex items-center justify-center shadow-sm mb-4">
          <Sparkles className="w-7 h-7 text-[#FF6B4A]" />
        </div>
        <h1 className="font-display font-bold text-2xl text-stone-900">Your Personal Music Bento</h1>
        <p className="text-sm text-stone-600 mt-2 max-w-md mx-auto">
          Sign in or create an account to save liked songs, track your recently played history, and see weekly listening insights.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => openAuthModal('signup')}
            className="px-6 py-2.5 rounded-full bg-[#18181B] text-white text-sm font-bold cursor-pointer"
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="px-6 py-2.5 rounded-full bg-white text-stone-900 text-sm font-bold border border-stone-900/12 cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  const favoriteTracks = favorites.map((f) => f.track);
  const historyTracks = history.map((h) => h.track);

  return (
    <div className="space-y-5">
      {/* Summary Bento Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bento-card bg-[#FFE4DC] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-[#C83E20]">Liked Songs</span>
            <Heart className="w-4 h-4 text-[#FF5E3A] fill-current" />
          </div>
          <p className="font-display font-bold text-3xl text-stone-900 mt-2">{favorites.length}</p>
          <p className="text-xs text-stone-600 mt-1">Saved across all devices</p>
        </div>

        <div className="bento-card bg-[#DCF8EA] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-[#047857]">7-Day Plays</span>
            <BarChart3 className="w-4 h-4 text-[#10B981]" />
          </div>
          <p className="font-display font-bold text-3xl text-stone-900 mt-2">{stats.weeklyPlays || 0}</p>
          <p className="text-xs text-stone-600 mt-1">
            {stats.topArtists?.[0]
              ? `Top artist: ${stats.topArtists[0].name}`
              : 'Play tracks to build stats'}
          </p>
        </div>

        <div className="bento-card bg-[#F1E6FF] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-[#6D28D9]">Top Genres</span>
            <Clock className="w-4 h-4 text-[#8B5CF6]" />
          </div>
          <div className="flex flex-wrap gap-1.5 mt-3">
            {(stats.topGenres || []).length === 0 ? (
              <p className="text-xs text-stone-600">No genre stats yet</p>
            ) : (
              stats.topGenres.map((g) => (
                <span
                  key={g.name}
                  className="px-2.5 py-1 rounded-full bg-white text-xs font-bold text-stone-800"
                >
                  {g.name} ({g.plays})
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Favorites & Recently Played Bento Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bento-card bg-white p-6">
          <h2 className="font-display font-bold text-xl text-stone-900 mb-4">Liked Songs</h2>
          {favoriteTracks.length === 0 ? (
            <p className="text-sm text-stone-500 py-8 text-center">
              Tap the heart icon on any track to save it here.
            </p>
          ) : (
            <div className="space-y-2">
              {favoriteTracks.map((track, idx) => (
                <TrackRow key={track.trackId} track={track} list={favoriteTracks} index={idx} />
              ))}
            </div>
          )}
        </section>

        <section className="bento-card bg-[#FFF2C6]/60 p-6">
          <h2 className="font-display font-bold text-xl text-stone-900 mb-4">Recently Played</h2>
          {historyTracks.length === 0 ? (
            <p className="text-sm text-stone-600 py-8 text-center">
              Tracks you play will appear here automatically.
            </p>
          ) : (
            <div className="space-y-2">
              {historyTracks.map((track, idx) => (
                <TrackRow
                  key={`${track.trackId}-${idx}`}
                  track={track}
                  list={historyTracks}
                  index={idx}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
