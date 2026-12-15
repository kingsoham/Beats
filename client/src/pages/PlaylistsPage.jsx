import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Play, ListMusic, Sparkles } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useLibraryStore } from '../store/useLibraryStore';
import { usePlayerStore } from '../store/usePlayerStore';
import { getBentoTheme } from '../utils/bentoColors';
import PlaylistModal from '../components/PlaylistModal';

export default function PlaylistsPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const { user, openAuthModal } = useAuthStore();
  const { playlists, createPlaylist } = useLibraryStore();
  const playTrack = usePlayerStore((s) => s.playTrack);

  if (!user) {
    return (
      <div className="bento-card bg-gradient-to-br from-[#FFF2C6] via-[#FFE4DC] to-[#F1E6FF] p-10 text-center max-w-2xl mx-auto mt-8">
        <div className="w-14 h-14 rounded-3xl bg-white mx-auto flex items-center justify-center shadow-sm mb-4">
          <ListMusic className="w-7 h-7 text-[#8B5CF6]" />
        </div>
        <h1 className="font-display font-bold text-2xl text-stone-900">Colorful Bento Playlists</h1>
        <p className="text-sm text-stone-600 mt-2 max-w-md mx-auto">
          Sign in to create custom color-coded playlists, reorder tracks, and build your personal mixes.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('login')}
          className="mt-6 px-6 py-2.5 rounded-full bg-[#18181B] text-white text-sm font-bold cursor-pointer"
        >
          Sign In to Continue
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bento-card bg-white p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-stone-900">Your Playlists</h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Create colorful Bento collections and organize your favorite grooves
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#18181B] hover:bg-stone-800 text-white text-sm font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Playlist</span>
        </button>
      </div>

      {playlists.length === 0 ? (
        <div className="bento-card bg-[#DCF8EA] p-10 text-center">
          <Sparkles className="w-8 h-8 text-[#10B981] mx-auto mb-3" />
          <h2 className="font-display font-bold text-lg text-stone-900">No playlists yet</h2>
          <p className="text-xs text-stone-600 mt-1">
            Create your first colorful Bento playlist and add tracks from Discover or Explore.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="mt-4 px-5 py-2 rounded-full bg-[#10B981] text-white text-xs font-bold cursor-pointer"
          >
            Create First Playlist
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {playlists.map((pl) => {
            const theme = getBentoTheme(pl.accentColor);
            const cover = pl.tracks?.[0]?.coverUrl;
            return (
              <div
                key={pl._id}
                className={`bento-card bento-card-interactive ${theme.bg} p-5 flex flex-col justify-between min-h-[210px]`}
              >
                <div className="flex items-start justify-between gap-3">
                  <Link to={`/playlists/${pl._id}`} className="flex-1 min-w-0">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${theme.pill}`}>
                      {pl.tracks?.length || 0} tracks
                    </span>
                    <h2 className="font-display font-bold text-xl text-stone-900 truncate mt-2 hover:underline">
                      {pl.name}
                    </h2>
                    {pl.description && (
                      <p className="text-xs text-stone-600 line-clamp-2 mt-1">{pl.description}</p>
                    )}
                  </Link>

                  {cover ? (
                    <img
                      src={cover}
                      alt={pl.name}
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-white shadow-sm shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-white/70 flex items-center justify-center shrink-0">
                      <ListMusic className="w-6 h-6 text-stone-400" />
                    </div>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between">
                  <Link
                    to={`/playlists/${pl._id}`}
                    className="text-xs font-bold text-stone-800 hover:underline"
                  >
                    Open & Edit →
                  </Link>

                  {pl.tracks?.length > 0 && (
                    <button
                      type="button"
                      onClick={() => playTrack(pl.tracks[0], pl.tracks)}
                      className={`w-10 h-10 rounded-full ${theme.accent} flex items-center justify-center shadow-sm cursor-pointer hover:scale-105 transition-transform`}
                      title="Play playlist"
                    >
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <PlaylistModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={createPlaylist}
      />
    </div>
  );
}
