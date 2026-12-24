import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Play, Pencil, Trash2, ArrowLeft, ArrowUp, ArrowDown } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useLibraryStore } from '../store/useLibraryStore';
import { usePlayerStore } from '../store/usePlayerStore';
import { getBentoTheme } from '../utils/bentoColors';
import TrackRow from '../components/TrackRow';
import PlaylistModal from '../components/PlaylistModal';

export default function PlaylistDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [playlist, setPlaylist] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);

  const { updatePlaylist, deletePlaylist, removeTrackFromPlaylist, reorderPlaylist } =
    useLibraryStore();
  const playTrack = usePlayerStore((s) => s.playTrack);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest(`/api/playlists/${id}`)
      .then((res) => {
        if (active) setPlaylist(res.playlist);
      })
      .catch(() => {
        if (active) setPlaylist(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <div className="h-64 rounded-xl bg-white border border-stone-900/10" />;
  }

  if (!playlist) {
    return (
      <div className="bento-card bg-white p-8 text-center">
        <p className="font-display font-bold text-lg">Playlist not found</p>
        <Link to="/playlists" className="text-xs font-bold text-[#FF6B4A] hover:underline mt-2 inline-block">
          ← Back to Playlists
        </Link>
      </div>
    );
  }

  const theme = getBentoTheme(playlist.accentColor);
  const tracks = playlist.tracks || [];

  const handleRename = async (patch) => {
    const updated = await updatePlaylist(playlist._id, patch);
    setPlaylist(updated);
  };

  const handleDelete = async () => {
    await deletePlaylist(playlist._id);
    navigate('/playlists');
  };

  const handleRemoveTrack = async (trackId) => {
    const updated = await removeTrackFromPlaylist(playlist._id, trackId);
    setPlaylist(updated);
  };

  const handleMove = async (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= tracks.length) return;
    const ids = tracks.map((t) => t.trackId);
    [ids[idx], ids[target]] = [ids[target], ids[idx]];
    const updated = await reorderPlaylist(playlist._id, ids);
    setPlaylist(updated);
  };

  return (
    <div className="space-y-5">
      <div className={`bento-card ${theme.bg} p-6`}>
        <Link
          to="/playlists"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-700 hover:text-stone-900 mb-4"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Playlists</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className={`inline-block px-2.5 py-1 rounded-md text-xs font-semibold ${theme.pill}`}>
              {tracks.length} tracks
            </span>
            <h1 className="font-display font-bold text-3xl text-stone-900 mt-2">{playlist.name}</h1>
            {playlist.description && (
              <p className="text-sm text-stone-600 mt-1">{playlist.description}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {tracks.length > 0 && (
              <button
                type="button"
                onClick={() => playTrack(tracks[0], tracks)}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg ${theme.accent} text-sm font-semibold cursor-pointer`}
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play All</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="p-2.5 rounded-lg bg-white hover:bg-stone-50 text-stone-800 border border-stone-900/10 cursor-pointer"
              title="Rename / customize"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="p-2.5 rounded-lg bg-white hover:bg-red-50 text-red-600 border border-stone-900/10 cursor-pointer"
              title="Delete playlist"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="bento-card bg-white p-6">
        {tracks.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-sm font-semibold text-stone-700">This playlist is empty.</p>
            <Link
              to="/search"
              className="inline-block mt-2 text-xs font-bold text-[#FF6B4A] hover:underline"
            >
              Explore tracks to add →
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {tracks.map((track, idx) => (
              <TrackRow
                key={track.trackId}
                track={track}
                list={tracks}
                index={idx}
                rightAction={
                  <div className="flex items-center gap-0.5 ml-1 pl-1 border-l border-stone-900/10">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMove(idx, -1)}
                      title="Move up"
                      className="p-1.5 rounded-lg text-stone-400 hover:text-stone-900 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === tracks.length - 1}
                      onClick={() => handleMove(idx, 1)}
                      title="Move down"
                      className="p-1.5 rounded-lg text-stone-400 hover:text-stone-900 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveTrack(track.trackId)}
                      title="Remove from playlist"
                      className="p-1.5 rounded-lg text-stone-400 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                }
              />
            ))}
          </div>
        )}
      </div>

      <PlaylistModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleRename}
        initial={playlist}
      />
    </div>
  );
}
