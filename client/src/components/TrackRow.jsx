import { useState } from 'react';
import {
  Play,
  Pause,
  Heart,
  ListPlus,
  Plus,
  Check,
  Forward,
  Music2,
} from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { useLibraryStore } from '../store/useLibraryStore';
import { useAuthStore } from '../store/useAuthStore';
import { formatTime, formatSourceLabel } from '../utils/bentoColors';

export default function TrackRow({ track, list = null, index = null, rightAction = null }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(null);

  const { currentTrack, isPlaying, playTrack, togglePlay, playNextInQueue, addToQueue } =
    usePlayerStore();
  const { favoriteIds, toggleFavorite, playlists, addTrackToPlaylist } = useLibraryStore();
  const { user, openAuthModal } = useAuthStore();

  const isCurrent = currentTrack?.trackId === track.trackId;
  const isFav = Boolean(favoriteIds[track.trackId]);

  const handlePlay = () => {
    if (isCurrent) {
      togglePlay();
    } else {
      playTrack(track, list);
    }
  };

  const handleFav = async () => {
    if (!user) {
      openAuthModal('login');
      return;
    }
    await toggleFavorite(track);
  };

  const handleAddToPlaylist = async (playlistId) => {
    await addTrackToPlaylist(playlistId, track);
    setAddedFeedback(playlistId);
    setTimeout(() => {
      setAddedFeedback(null);
      setMenuOpen(false);
    }, 600);
  };

  return (
    <div
      className={`group relative flex items-center gap-3 p-2.5 rounded-2xl border transition-all ${
        isCurrent
          ? 'bg-[#FFE4DC]/70 border-[#FF6B4A]/35 shadow-xs'
          : 'bg-white border-stone-900/8 hover:border-stone-900/20 hover:bg-[#FAF9F5]'
      }`}
    >
      {index !== null && (
        <span className="w-5 text-center text-xs font-semibold text-stone-400 tabular-nums hidden sm:inline">
          {index + 1}
        </span>
      )}

      <button
        type="button"
        onClick={handlePlay}
        className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-stone-100 flex items-center justify-center cursor-pointer group/art"
        title={isCurrent && isPlaying ? 'Pause' : 'Play'}
      >
        {track.coverUrl ? (
          <img
            src={track.coverUrl}
            alt={track.title}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <Music2 className="w-5 h-5 text-stone-400" />
        )}
        <div
          className={`absolute inset-0 bg-stone-900/45 flex items-center justify-center transition-opacity ${
            isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          {isCurrent && isPlaying ? (
            <Pause className="w-5 h-5 text-white fill-white" />
          ) : (
            <Play className="w-5 h-5 text-white fill-white ml-0.5" />
          )}
        </div>
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-bold text-stone-900 truncate">{track.title}</p>
          <span className="hidden md:inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-stone-100 text-stone-600 shrink-0">
            {formatSourceLabel(track.source, track.isPreview)}
          </span>
        </div>
        <p className="text-xs text-stone-500 truncate">
          {track.artist}
          {track.album ? ` · ${track.album}` : ''}
        </p>
      </div>

      <span className="text-xs font-medium text-stone-400 tabular-nums hidden sm:inline">
        {formatTime(track.durationSec)}
      </span>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={handleFav}
          title={isFav ? 'Remove from favorites' : 'Add to favorites'}
          className={`p-2 rounded-xl transition-colors cursor-pointer ${
            isFav
              ? 'text-[#FF5E3A] bg-[#FFE4DC]'
              : 'text-stone-400 hover:text-stone-800 hover:bg-stone-100'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
        </button>

        <button
          type="button"
          onClick={() => playNextInQueue(track)}
          title="Play next in queue"
          className="p-2 rounded-xl text-stone-400 hover:text-[#0EA5E9] hover:bg-[#DFF1FF] transition-colors cursor-pointer hidden sm:inline-flex"
        >
          <Forward className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => addToQueue(track)}
          title="Add to queue"
          className="p-2 rounded-xl text-stone-400 hover:text-[#10B981] hover:bg-[#DCF8EA] transition-colors cursor-pointer"
        >
          <ListPlus className="w-4 h-4" />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              if (!user) {
                openAuthModal('login');
                return;
              }
              setMenuOpen((v) => !v);
            }}
            title="Add to playlist"
            className="p-2 rounded-xl text-stone-400 hover:text-[#8B5CF6] hover:bg-[#F1E6FF] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 bottom-full mb-2 w-52 bg-white rounded-2xl border border-stone-900/15 shadow-xl p-2 z-40">
              <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider px-2 py-1">
                Add to Playlist
              </p>
              {playlists.length === 0 ? (
                <p className="text-xs text-stone-500 px-2 py-2">
                  Create a playlist first in Playlists tab.
                </p>
              ) : (
                <div className="max-h-44 overflow-y-auto space-y-1">
                  {playlists.map((pl) => (
                    <button
                      key={pl._id}
                      type="button"
                      onClick={() => handleAddToPlaylist(pl._id)}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-semibold text-stone-700 hover:bg-[#F1E6FF] hover:text-[#6D28D9] transition-colors cursor-pointer text-left"
                    >
                      <span className="truncate">{pl.name}</span>
                      {addedFeedback === pl._id && <Check className="w-3.5 h-3.5 text-[#10B981]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {rightAction}
      </div>
    </div>
  );
}
