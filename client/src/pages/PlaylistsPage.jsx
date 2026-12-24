import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Play, ListMusic } from 'lucide-react';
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
      <div className="bento-card bg-[#FAF0D7] p-10 text-center max-w-2xl mx-auto mt-8">
        <div className="w-12 h-12 rounded-xl bg-white mx-auto flex items-center justify-center border border-stone-900/10 mb-4">
          <ListMusic className="w-6 h-6 text-[#B45309]" />
        </div>
        <h1 className="font-display font-bold text-2xl text-stone-900">Playlists</h1>
        <p className="text-sm text-stone-600 mt-2 max-w-md mx-auto">
          Sign in to create custom playlists, reorder tracks, and organize your library.
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('login')}
          className="mt-6 px-6 py-2.5 rounded-lg bg-[#18181B] text-white text-sm font-semibold cursor-pointer hover:bg-stone-800 transition-colors"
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
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#18181B] hover:bg-stone-800 text-white text-sm font-semibold cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>New Playlist</span>
        </button>
      </div>

      {playlists.length === 0 ? (
        <div className="bento-card bg-[#E3F2EA] p-10 text-center">
          <ListMusic className="w-8 h-8 text-[#0F766E] mx-auto mb-3" />
          <h2 className="font-display font-bold text-lg text-stone-900">No playlists yet</h2>
          <p className="text-xs text-stone-600 mt-1">
            Create your first playlist and add tracks from Discover or Search.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="mt-4 px-5 py-2 rounded-lg bg-[#0F766E] text-white text-xs font-semibold cursor-pointer hover:bg-[#0D625B] transition-colors"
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
                    <span className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold ${theme.pill}`}>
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
                    className="text-xs font-semibold text-stone-800 hover:underline"
                  >
                    Open and Edit
                  </Link>

                  {pl.tracks?.length > 0 && (
                    <button
                      type="button"
                      onClick={() => playTrack(pl.tracks[0], pl.tracks)}
                      className={`w-9 h-9 rounded-lg ${theme.accent} flex items-center justify-center cursor-pointer`}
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
