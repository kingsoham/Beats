import { useEffect, useRef, useState } from 'react';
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
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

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
      className={`group relative flex items-center gap-3 px-2.5 py-2.5 rounded-md border-b transition-colors ${
        isCurrent
          ? 'bg-[#FBEAE4]/65 border-[#D94826]/25 border-l-3 border-l-[#D94826]'
          : 'bg-transparent border-stone-900/8 hover:bg-white/90'
      }`}
    >
      {index !== null && (
        <span className="w-5 text-center text-xs font-semibold text-stone-500 tabular-nums hidden sm:inline">
          {index + 1}
        </span>
      )}

      <button
        type="button"
        onClick={handlePlay}
        aria-label={isCurrent && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
        className="relative w-12 h-12 rounded-md overflow-hidden shrink-0 bg-stone-100 flex items-center justify-center cursor-pointer border border-stone-900/10"
        title={isCurrent && isPlaying ? 'Pause' : 'Play'}
      >
        {track.coverUrl ? (
          <img
            src={track.coverUrl}
            alt={track.title}
            className="w-full h-full object-cover"
            loading="lazy"
            decoding="async"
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
          <p className="text-sm font-semibold text-stone-900 truncate">{track.title}</p>
          <span className="hidden md:inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold bg-stone-100 text-stone-700 shrink-0 border border-stone-900/8">
            {formatSourceLabel(track.source, track.isPreview)}
          </span>
        </div>
        <p className="text-xs text-stone-600 truncate">
          {track.artist}
          {track.album ? ` · ${track.album}` : ''}
        </p>
      </div>

      <span className="text-xs font-medium text-stone-600 tabular-nums hidden sm:inline">
        {formatTime(track.durationSec)}
      </span>

      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={handleFav}
          aria-label={isFav ? `Remove ${track.title} from favorites` : `Add ${track.title} to favorites`}
          aria-pressed={isFav}
          title={isFav ? 'Remove from favorites' : 'Add to favorites'}
          className={`p-2 rounded-lg transition-colors cursor-pointer ${
            isFav
              ? 'text-[#D94826] bg-[#FBEAE4]'
              : 'text-stone-500 hover:text-stone-900 hover:bg-stone-100'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
        </button>

        <button
          type="button"
          onClick={() => playNextInQueue(track)}
          aria-label={`Play ${track.title} next`}
          title="Play next in queue"
          className="p-2 rounded-lg text-stone-500 hover:text-[#0369A1] hover:bg-[#E4EEF5] transition-colors cursor-pointer hidden sm:inline-flex"
        >
          <Forward className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => addToQueue(track)}
          aria-label={`Add ${track.title} to queue`}
          title="Add to queue"
          className="p-2 rounded-lg text-stone-500 hover:text-[#0F766E] hover:bg-[#E3F2EA] transition-colors cursor-pointer"
        >
          <ListPlus className="w-4 h-4" />
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => {
              if (!user) {
                openAuthModal('login');
                return;
              }
              setMenuOpen((v) => !v);
            }}
            aria-label={`Add ${track.title} to playlist`}
            aria-expanded={menuOpen}
            title="Add to playlist"
            className="p-2 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 bottom-full mb-2 w-52 bg-white rounded-lg border border-stone-900/18 shadow-md p-2 z-40">
              <p className="text-[11px] font-bold text-stone-500 uppercase tracking-wider px-2 py-1">
                Add to Playlist
              </p>
              {playlists.length === 0 ? (
                <p className="text-xs text-stone-500 px-2 py-2">
                  Create a playlist first in Playlists tab.
                </p>
              ) : (
                <div data-lenis-prevent className="max-h-44 overflow-y-auto overscroll-contain space-y-1">
                  {playlists.map((pl) => (
                    <button
                      key={pl._id}
                      type="button"
                      onClick={() => handleAddToPlaylist(pl._id)}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-stone-700 hover:bg-stone-100 hover:text-stone-900 transition-colors cursor-pointer text-left"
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
