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
  Maximize2,
  Minimize2,
  Youtube,
  Headphones,
  Sparkles,
} from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { useLibraryStore } from '../store/useLibraryStore';
import { useAuthStore } from '../store/useAuthStore';
import { formatTime, formatSourceLabel } from '../utils/bentoColors';

let ytApiPromise = null;
function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === 'function') prevReady();
      resolve(window.YT);
    };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(tag);
  });
  return ytApiPromise;
}

function getYouTubeVideoId(track) {
  if (!track || track.source !== 'youtube') return '';
  if (track.videoId) return track.videoId;
  if (track.trackId?.startsWith('youtube-')) return track.trackId.slice(8);
  return '';
}

export default function PlayerBar() {
  const audioRef = useRef(null);
  const ytContainerRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const lastRecordedRef = useRef(null);
  const activeVideoIdRef = useRef('');

  const [ytExpanded, setYtExpanded] = useState(false);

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
    videoMode,
    aiAutoDj,
    aiStatus,
    aiLoading,
    setVideoMode,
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

  const repeatRef = useRef(repeat);
  const nextTrackRef = useRef(nextTrack);
  const setIsPlayingRef = useRef(setIsPlaying);
  const setProgressRef = useRef(setProgress);
  const volumeRef = useRef(volume);
  const mutedRef = useRef(muted);
  const currentTrackRef = useRef(currentTrack);

  repeatRef.current = repeat;
  nextTrackRef.current = nextTrack;
  setIsPlayingRef.current = setIsPlaying;
  setProgressRef.current = setProgress;
  volumeRef.current = volume;
  mutedRef.current = muted;
  currentTrackRef.current = currentTrack;

  const youtubeVideoId = getYouTubeVideoId(currentTrack);
  const isYouTube = Boolean(youtubeVideoId) && videoMode;

  // Record play history once per track switch when playing
  useEffect(() => {
    if (isPlaying && user && currentTrack && lastRecordedRef.current !== currentTrack.trackId) {
      lastRecordedRef.current = currentTrack.trackId;
      recordPlay(currentTrack);
    }
  }, [currentTrack, isPlaying, user, recordPlay]);

  // HTML5 <audio> playback for non-YouTube tracks
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!currentTrack?.streamUrl || isYouTube) {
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
      });
    } else {
      audio.pause();
    }
  }, [currentTrack, isPlaying, isYouTube, setIsPlaying]);

  // Official YouTube IFrame Player lifecycle
  useEffect(() => {
    if (!isYouTube || !youtubeVideoId) {
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore
        }
        ytPlayerRef.current = null;
        activeVideoIdRef.current = '';
      }
      return undefined;
    }

    let cancelled = false;

    loadYouTubeApi().then((YT) => {
      if (cancelled || !ytContainerRef.current) return;

      if (!ytPlayerRef.current) {
        ytContainerRef.current.innerHTML = '';
        const hostEl = document.createElement('div');
        ytContainerRef.current.appendChild(hostEl);
        activeVideoIdRef.current = youtubeVideoId;

        ytPlayerRef.current = new YT.Player(hostEl, {
          width: '100%',
          height: '100%',
          videoId: youtubeVideoId,
          playerVars: {
            autoplay: 1,
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
          },
          events: {
            onReady: (event) => {
              const p = event.target;
              p.setVolume(Math.round(volumeRef.current * 100));
              if (mutedRef.current) p.mute();
              else p.unMute();
              if (usePlayerStore.getState().isPlaying) {
                p.playVideo();
              }
            },
            onStateChange: (event) => {
              const state = event.data;
              if (state === YT.PlayerState.PLAYING) {
                setIsPlayingRef.current(true);
              } else if (state === YT.PlayerState.PAUSED) {
                setIsPlayingRef.current(false);
              } else if (state === YT.PlayerState.ENDED) {
                if (repeatRef.current === 'one') {
                  event.target.seekTo(0, true);
                  event.target.playVideo();
                } else {
                  nextTrackRef.current(true);
                }
              }
            },
            onError: () => {
              setIsPlayingRef.current(false);
            },
          },
        });
      } else if (activeVideoIdRef.current !== youtubeVideoId) {
        activeVideoIdRef.current = youtubeVideoId;
        if (typeof ytPlayerRef.current.loadVideoById === 'function') {
          ytPlayerRef.current.loadVideoById(youtubeVideoId);
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isYouTube, youtubeVideoId]);

  // Sync play/pause to active YouTube player
  useEffect(() => {
    const player = ytPlayerRef.current;
    if (!isYouTube || !player || typeof player.playVideo !== 'function') return;
    if (isPlaying) {
      player.playVideo();
    } else {
      player.pauseVideo();
    }
  }, [isPlaying, isYouTube]);

  // Poll YouTube player progress for seek bar
  useEffect(() => {
    if (!isYouTube || !isPlaying) return undefined;
    const timer = setInterval(() => {
      const player = ytPlayerRef.current;
      if (!player || typeof player.getCurrentTime !== 'function') return;
      const cur = Number(player.getCurrentTime()) || 0;
      const dur = Number(player.getDuration()) || currentTrackRef.current?.durationSec || 0;
      setProgressRef.current(cur, dur);
    }, 450);
    return () => clearInterval(timer);
  }, [isYouTube, isPlaying]);

  // Sync volume & mute to both audio and YouTube
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
    const player = ytPlayerRef.current;
    if (player && typeof player.setVolume === 'function') {
      player.setVolume(Math.round(volume * 100));
      if (muted) player.mute();
      else player.unMute();
    }
  }, [volume, muted]);

  const handleSeek = (e) => {
    const val = Number(e.target.value);
    if (!Number.isFinite(val)) return;
    if (isYouTube && ytPlayerRef.current && typeof ytPlayerRef.current.seekTo === 'function') {
      ytPlayerRef.current.seekTo(val, true);
      setProgress(val, duration);
      return;
    }
    if (audioRef.current) {
      audioRef.current.currentTime = val;
      setProgress(val, duration);
    }
  };

  const isFav = currentTrack ? Boolean(favoriteIds[currentTrack.trackId]) : false;

  if (!currentTrack) {
    return (
      <div className="fixed bottom-4 inset-x-4 z-40 max-w-5xl mx-auto pointer-events-none">
        <div className="pointer-events-auto bg-white/95 backdrop-blur-md border border-stone-900/12 rounded-3xl px-5 py-3 shadow-lg flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FFF2C6] text-[#B45309] flex items-center justify-center">
              <Music2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-stone-900">Ready to spin</p>
              <p className="text-xs text-stone-500">Pick any track card above to start listening</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#DCF8EA] text-[#047857] text-xs font-bold">
            Bento Player
          </span>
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
          if (!el || isYouTube) return;
          setProgress(el.currentTime, el.duration || currentTrack.durationSec || 0);
        }}
        onLoadedMetadata={() => {
          const el = audioRef.current;
          if (!el || isYouTube) return;
          setProgress(el.currentTime, el.duration || currentTrack.durationSec || 0);
        }}
        onEnded={() => {
          if (isYouTube) return;
          if (repeat === 'one' && audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => {});
          } else {
            nextTrack(true);
          }
        }}
      />

      {/* Visible Official YouTube Mini-Card (ToS-compliant embedded video player) */}
      {isYouTube && (
        <div
          className={`fixed bottom-28 left-4 sm:left-6 z-40 bg-white rounded-3xl border border-stone-900/15 shadow-2xl overflow-hidden transition-all ${
            ytExpanded ? 'w-80 sm:w-96' : 'w-60 sm:w-64'
          }`}
        >
          <div className="px-3.5 py-2 bg-[#FFE4DC] border-b border-stone-900/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Youtube className="w-4 h-4 text-[#FF5E3A] shrink-0" />
              <span className="text-[11px] font-bold text-stone-900 truncate">
                YouTube Player
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setVideoMode(false)}
                title="Switch to Audio Only mode (no video)"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/80 hover:bg-white text-[10px] font-bold text-[#047857] cursor-pointer"
              >
                <Headphones className="w-3 h-3" />
                <span>Audio Only</span>
              </button>
              <button
                type="button"
                onClick={() => setYtExpanded((v) => !v)}
                title={ytExpanded ? 'Shrink video' : 'Expand video'}
                className="p-1 rounded-lg hover:bg-white/70 text-stone-700 cursor-pointer"
              >
                {ytExpanded ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
          <div
            ref={ytContainerRef}
            className="w-full aspect-video bg-stone-900"
          />
        </div>
      )}

      {queueOpen && (
        <div className="fixed bottom-28 right-4 sm:right-6 z-40 w-[calc(100vw-2rem)] sm:w-96 max-h-[60vh] bg-white rounded-3xl border border-stone-900/15 shadow-2xl flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-[#DFF1FF] border-b border-stone-900/10 flex items-center justify-between">
            <div>
              <h3 className="font-display font-bold text-sm text-stone-900">Play Queue</h3>
              <p className="text-[11px] text-stone-600">{queue.length} tracks queued</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => fetchAiUpNext(currentTrack, { replaceUpcoming: true })}
                title="Refresh queue with AI mood-matched tracks"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F1E6FF] text-[11px] font-bold text-[#6D28D9] hover:bg-[#E5D2FF] disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>{aiLoading ? 'Matching...' : 'AI Match'}</span>
              </button>
              {queue.length > 1 && (
                <button
                  type="button"
                  onClick={clearQueue}
                  className="px-2.5 py-1 rounded-full bg-white/80 text-[11px] font-semibold text-stone-700 hover:bg-white cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setQueueOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-2 overflow-y-auto space-y-1.5">
            {queue.map((item, idx) => {
              const active = idx === queueIndex;
              return (
                <div
                  key={`${item.trackId}-${idx}`}
                  className={`flex items-center gap-2 p-2 rounded-2xl text-xs ${
                    active ? 'bg-[#FFE4DC] font-semibold' : 'hover:bg-stone-50'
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

      <div className="fixed bottom-3 inset-x-3 sm:inset-x-6 z-40 max-w-6xl mx-auto">
        <div className="bg-white/95 backdrop-blur-lg border border-stone-900/12 rounded-3xl px-4 py-3 shadow-xl flex flex-col md:flex-row items-center gap-3 md:gap-5">
          {/* Track info */}
          <div className="flex items-center gap-3 w-full md:w-64 shrink-0">
            <img
              src={currentTrack.coverUrl}
              alt={currentTrack.title}
              className={`w-12 h-12 rounded-2xl object-cover bg-stone-100 border border-stone-900/10 ${
                isPlaying ? 'ring-2 ring-[#FF6B4A]/40' : ''
              }`}
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-stone-900 truncate">{currentTrack.title}</p>
              <p className="text-xs text-stone-500 truncate">{currentTrack.artist}</p>
              <div className="flex flex-wrap items-center gap-1 mt-0.5">
                <span className="inline-block text-[10px] font-semibold px-2 py-0.2 rounded-full bg-[#FFF2C6] text-[#B45309]">
                  {formatSourceLabel(currentTrack.source, currentTrack.isPreview)}
                </span>
                {aiAutoDj && aiStatus?.moodLabel && (
                  <span
                    title={aiStatus.reason}
                    className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.2 rounded-full bg-[#F1E6FF] text-[#6D28D9]"
                  >
                    <Sparkles className="w-2.5 h-2.5" />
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
              className={`p-2 rounded-xl cursor-pointer ${
                isFav ? 'text-[#FF5E3A] bg-[#FFE4DC]' : 'text-stone-400 hover:bg-stone-100'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Controls & Seek */}
          <div className="flex-1 w-full flex flex-col items-center gap-1.5">
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={toggleShuffle}
                title="Shuffle"
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  shuffle ? 'bg-[#F1E6FF] text-[#6D28D9]' : 'text-stone-400 hover:text-stone-900'
                }`}
              >
                <Shuffle className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={prevTrack}
                title="Previous"
                className="p-2 rounded-xl text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <SkipBack className="w-4 h-4 fill-current" />
              </button>

              <button
                type="button"
                onClick={togglePlay}
                title={isPlaying ? 'Pause' : 'Play'}
                className="w-10 h-10 rounded-2xl bg-[#FF6B4A] hover:bg-[#F25634] text-white flex items-center justify-center shadow-sm cursor-pointer transition-transform active:scale-95"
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
                title="Next"
                className="p-2 rounded-xl text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </button>

              <button
                type="button"
                onClick={cycleRepeat}
                title={`Repeat: ${repeat}`}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  repeat !== 'off'
                    ? 'bg-[#DCF8EA] text-[#047857]'
                    : 'text-stone-400 hover:text-stone-900'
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
                title={
                  aiAutoDj
                    ? 'AI DJ On — auto-queues songs matching your current vibe'
                    : 'AI DJ Off — click to auto-match next songs by mood & taste'
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                  aiAutoDj
                    ? 'bg-[#F1E6FF] text-[#6D28D9]'
                    : 'text-stone-400 hover:text-stone-900 hover:bg-stone-100'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">AI DJ</span>
              </button>
            </div>

            <div className="w-full flex items-center gap-2.5 text-[11px] font-medium text-stone-500 tabular-nums">
              <span className="w-9 text-right">{formatTime(currentTime)}</span>
              <input
                type="range"
                min={0}
                max={duration || currentTrack.durationSec || 30}
                step={0.5}
                value={Math.min(currentTime, duration || currentTrack.durationSec || 30)}
                onChange={handleSeek}
                className="flex-1 accent-[#FF6B4A] h-1.5 rounded-full cursor-pointer"
              />
              <span className="w-9">{formatTime(duration || currentTrack.durationSec)}</span>
            </div>
          </div>

          {/* Volume & Queue */}
          <div className="hidden md:flex items-center gap-2 w-44 justify-end shrink-0">
            <button
              type="button"
              onClick={toggleMute}
              className="p-2 rounded-xl text-stone-500 hover:bg-stone-100 cursor-pointer"
            >
              {muted || volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={muted ? 0 : volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-20 accent-[#18181B] h-1.5 cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setQueueOpen(!queueOpen)}
              title="Toggle Queue"
              className={`p-2 rounded-xl cursor-pointer transition-colors ${
                queueOpen
                  ? 'bg-[#DFF1FF] text-[#0369A1]'
                  : 'text-stone-500 hover:bg-stone-100'
              }`}
            >
              <ListMusic className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
