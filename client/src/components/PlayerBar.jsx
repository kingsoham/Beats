import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  Heart,
  ListMusic,
  ArrowUp,
  ArrowDown,
  Trash2,
  X,
  Music2,
  ListPlus,
} from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { useLibraryStore } from '../store/useLibraryStore';
import { useAuthStore } from '../store/useAuthStore';
import { apiRequest } from '../api/client';
import { formatTime, formatSourceLabel } from '../utils/bentoColors';

export default function PlayerBar() {
  const audioRef = useRef(null);
  const lastRecordedRef = useRef(null);
  const refreshedTrackIdRef = useRef(null);
  const [playbackError, setPlaybackError] = useState('');

  const {
    currentTrack,
    queue,
    queueIndex,
    isPlaying,
    shuffle,
    repeat,
    volume,
    muted,
    currentTime,
    duration,
    queueOpen,
    aiAutoDj,
    aiStatus,
    aiLoading,
    toggleAiAutoDj,
    fetchAiUpNext,
    togglePlay,
    setIsPlaying,
    nextTrack,
    prevTrack,
    toggleShuffle,
    cycleRepeat,
    setVolume,
    toggleMute,
    setProgress,
    setQueueOpen,
    playTrack,
    moveQueueItem,
    removeFromQueue,
    clearQueue,
  } = usePlayerStore();

  const { favoriteIds, toggleFavorite, recordPlay } = useLibraryStore();
  const { user, openAuthModal } = useAuthStore();

  // Record play history once per track switch when playing
  useEffect(() => {
    if (isPlaying && user && currentTrack && lastRecordedRef.current !== currentTrack.trackId) {
      lastRecordedRef.current = currentTrack.trackId;
      recordPlay(currentTrack);
    }
  }, [currentTrack, isPlaying, user, recordPlay]);

  // Close queue panel on Escape
  useEffect(() => {
    if (!queueOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setQueueOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [queueOpen, setQueueOpen]);

  // Reset playback error & refresh flag when track changes
  useEffect(() => {
    setPlaybackError('');
    refreshedTrackIdRef.current = null;
  }, [currentTrack?.trackId]);

  // HTML5 <audio> playback
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!currentTrack?.streamUrl) {
      audio.pause();
      return;
    }

    if (audio.src !== currentTrack.streamUrl) {
      audio.src = currentTrack.streamUrl;
      audio.load();
    }

    if (isPlaying) {
      audio.play().catch(() => {
        setIsPlaying(false);
        setPlaybackError('Playback blocked by browser. Click Play to retry.');
      });
    } else {
      audio.pause();
    }
  }, [currentTrack, isPlaying, setIsPlaying]);

  const handleAudioError = async () => {
    if (!currentTrack) return;
    if (
      currentTrack.trackId?.startsWith('jiosaavn-') &&
      refreshedTrackIdRef.current !== currentTrack.trackId
    ) {
      refreshedTrackIdRef.current = currentTrack.trackId;
      try {
        const refreshed = await apiRequest(
          `/api/music/stream/${encodeURIComponent(currentTrack.trackId)}`
        );
        if (refreshed?.streamUrl && audioRef.current) {
          audioRef.current.src = refreshed.streamUrl;
          audioRef.current.load();
          setPlaybackError('');
          await audioRef.current.play();
          setIsPlaying(true);
          return;
        }
      } catch {
        // fall through to user-visible error message
      }
    }
    setIsPlaying(false);
    setPlaybackError('Track unavailable. Click Next to skip.');
  };

  // Sync volume & mute to audio element
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  const handleSeek = (e) => {
    const val = Number(e.target.value);
    if (!Number.isFinite(val)) return;
    if (audioRef.current) {
      audioRef.current.currentTime = val;
      setProgress(val, duration);
    }
  };

  const isFav = currentTrack ? Boolean(favoriteIds[currentTrack.trackId]) : false;

  if (!currentTrack) {
    return (
      <div className="fixed bottom-0 inset-x-0 z-40 bg-[#F6F4EE]/95 backdrop-blur-md border-t border-stone-900/12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-[#FAF0D7] text-[#B45309] flex items-center justify-center border border-stone-900/10">
              <Music2 className="w-4 h-4" />
            </div>
            <p className="text-sm font-medium text-stone-700">Select a track to start playback</p>
          </div>
          <span className="text-xs font-medium text-stone-500">Ready</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <audio
        ref={audioRef}
        onTimeUpdate={() => {
          const el = audioRef.current;
          if (!el) return;
          setProgress(el.currentTime, el.duration || currentTrack.durationSec || 0);
        }}
        onLoadedMetadata={() => {
          const el = audioRef.current;
          if (!el) return;
          setProgress(el.currentTime, el.duration || currentTrack.durationSec || 0);
        }}
        onPlaying={() => setPlaybackError('')}
        onError={handleAudioError}
        onEnded={() => {
          if (repeat === 'one' && audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => {});
          } else {
            nextTrack(true);
          }
        }}
      />

      {queueOpen && (
        <div className="fixed bottom-28 right-4 sm:right-6 z-40 w-[calc(100vw-2rem)] sm:w-96 max-h-[60vh] bg-white rounded-xl border border-stone-900/15 shadow-lg flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-[#E4EEF5] border-b border-stone-900/10 flex items-center justify-between">
            <div>
              <h3 className="font-display font-bold text-sm text-stone-900">Play Queue</h3>
              <p className="text-[11px] text-stone-600">{queue.length} tracks queued</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => fetchAiUpNext(currentTrack, { replaceUpcoming: true })}
                title="Refresh queue with similar tracks"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#ECECE7] text-[11px] font-semibold text-stone-800 hover:bg-stone-200 disabled:opacity-50 cursor-pointer"
              >
                <ListPlus className="w-3 h-3" />
                <span>{aiLoading ? 'Loading...' : 'Find Similar'}</span>
              </button>
              {queue.length > 1 && (
                <button
                  type="button"
                  onClick={clearQueue}
                  className="px-2.5 py-1 rounded-md bg-white text-[11px] font-semibold text-stone-700 hover:bg-stone-100 border border-stone-900/10 cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setQueueOpen(false)}
                className="p-1.5 rounded-md hover:bg-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div data-lenis-prevent className="p-2 overflow-y-auto overscroll-contain space-y-1.5">
            {queue.map((item, idx) => {
              const active = idx === queueIndex;
              return (
                <div
                  key={`${item.trackId}-${idx}`}
                  className={`flex items-center gap-2 p-2 rounded-lg text-xs ${
                    active ? 'bg-[#FBEAE4] font-semibold' : 'hover:bg-stone-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => playTrack(item, queue)}
                    className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <img
                      src={item.coverUrl}
                      alt={item.title}
                      className="w-9 h-9 rounded-xl object-cover bg-stone-100 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-stone-900">{item.title}</p>
                      <p className="truncate text-[11px] text-stone-500">{item.artist}</p>
                    </div>
                  </button>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveQueueItem(idx, idx - 1)}
                      className="p-1 rounded-lg text-stone-400 hover:text-stone-900 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === queue.length - 1}
                      onClick={() => moveQueueItem(idx, idx + 1)}
                      className="p-1 rounded-lg text-stone-400 hover:text-stone-900 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromQueue(idx)}
                      className="p-1 rounded-lg text-stone-400 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-900/14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          {playbackError && (
            <div className="mt-2 px-3.5 py-2 rounded-md bg-[#FBEAE4] border border-[#D94826]/30 text-xs font-medium text-[#9A2F16] flex items-center justify-between gap-2">
              <span>{playbackError}</span>
              <button
                type="button"
                onClick={() => setPlaybackError('')}
                className="p-0.5 hover:bg-white/60 rounded cursor-pointer"
                aria-label="Dismiss playback error"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <div className="py-3 flex flex-col md:flex-row items-center gap-3 md:gap-5">
          {/* Track info */}
          <div className="flex items-center gap-3 w-full md:w-64 shrink-0">
            <img
              src={currentTrack.coverUrl}
              alt={currentTrack.title}
              className="w-12 h-12 rounded-lg object-cover bg-stone-100 border border-stone-900/10"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-stone-900 truncate">{currentTrack.title}</p>
              <p className="text-xs text-stone-500 truncate">{currentTrack.artist}</p>
              <div className="flex flex-wrap items-center gap-1 mt-0.5">
                <span className="inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FAF0D7] text-[#78350F]">
                  {formatSourceLabel(currentTrack.source, currentTrack.isPreview)}
                </span>
                {aiAutoDj && aiStatus?.moodLabel && (
                  <span
                    title={aiStatus.reason}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#ECECE7] text-stone-700"
                  >
                    <span>{aiStatus.moodLabel}</span>
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!user) return openAuthModal('login');
                return toggleFavorite(currentTrack);
              }}
              aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
              aria-pressed={isFav}
              className={`p-2.5 rounded-lg cursor-pointer ${
                isFav ? 'text-[#D94826] bg-[#FBEAE4]' : 'text-stone-500 hover:bg-stone-100 hover:text-stone-900'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setQueueOpen(!queueOpen)}
              aria-label="Toggle play queue"
              aria-pressed={queueOpen}
              className={`md:hidden p-2.5 rounded-lg cursor-pointer ${
                queueOpen ? 'bg-[#E4EEF5] text-[#075985]' : 'text-stone-500 hover:bg-stone-100'
              }`}
            >
              <ListMusic className="w-4 h-4" />
            </button>
          </div>

          {/* Controls & Seek */}
          <div className="flex-1 w-full flex flex-col items-center gap-1.5">
            <div className="flex items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={toggleShuffle}
                aria-label="Toggle shuffle"
                aria-pressed={shuffle}
                title="Shuffle"
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  shuffle ? 'bg-[#ECECE7] text-stone-900' : 'text-stone-500 hover:text-stone-900 hover:bg-stone-100'
                }`}
              >
                <Shuffle className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={prevTrack}
                aria-label="Previous track"
                title="Previous"
                className="p-2 rounded-lg text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <SkipBack className="w-4 h-4 fill-current" />
              </button>

              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                title={isPlaying ? 'Pause' : 'Play'}
                className="w-11 h-11 rounded-lg bg-[#D94826] hover:bg-[#BE3B1C] text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => nextTrack(false)}
                aria-label="Next track"
                title="Next"
                className="p-2 rounded-lg text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </button>

              <button
                type="button"
                onClick={cycleRepeat}
                aria-label={`Repeat mode: ${repeat}`}
                title={`Repeat: ${repeat}`}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  repeat !== 'off'
                    ? 'bg-[#E3F2EA] text-[#0F524C]'
                    : 'text-stone-500 hover:text-stone-900 hover:bg-stone-100'
                }`}
              >
                {repeat === 'one' ? (
                  <Repeat1 className="w-4 h-4" />
                ) : (
                  <Repeat className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={toggleAiAutoDj}
                aria-label="Toggle auto-queue"
                aria-pressed={aiAutoDj}
                title={
                  aiAutoDj
                    ? 'Auto-Queue On: adds similar tracks automatically'
                    : 'Auto-Queue Off: click to queue similar tracks automatically'
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  aiAutoDj
                    ? 'bg-[#18181B] text-white'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100 border border-stone-900/12'
                }`}
              >
                <ListPlus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Auto-Queue</span>
              </button>
            </div>

            <div className="w-full flex items-center gap-2.5 text-[11px] font-medium text-stone-600 tabular-nums">
              <span className="w-9 text-right">{formatTime(currentTime)}</span>
              <input
                type="range"
                aria-label="Seek track position"
                min={0}
                max={duration || currentTrack.durationSec || 30}
                step={0.5}
                value={Math.min(currentTime, duration || currentTrack.durationSec || 30)}
                onChange={handleSeek}
                className="player-slider flex-1 cursor-pointer"
              />
              <span className="w-9">{formatTime(duration || currentTrack.durationSec)}</span>
            </div>
          </div>

          {/* Volume & Queue */}
          <div className="hidden md:flex items-center gap-2 w-44 justify-end shrink-0">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted || volume === 0 ? 'Unmute' : 'Mute'}
              aria-pressed={muted || volume === 0}
              className="p-2 rounded-lg text-stone-600 hover:bg-stone-100 cursor-pointer"
            >
              {muted || volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              aria-label="Volume"
              min={0}
              max={1}
              step={0.02}
              value={muted ? 0 : volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="player-slider volume-slider w-20 cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setQueueOpen(!queueOpen)}
              aria-label="Toggle play queue"
              aria-pressed={queueOpen}
              title="Toggle Queue"
              className={`p-2 rounded-lg cursor-pointer transition-colors ${
                queueOpen
                  ? 'bg-[#E4EEF5] text-[#075985]'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <ListMusic className="w-4 h-4" />
            </button>
          </div>
          </div>
        </div>
      </div>
    </>
  );
}
