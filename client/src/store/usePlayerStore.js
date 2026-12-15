import { create } from 'zustand';
import { apiRequest } from '../api/client';

const REPEAT_MODES = ['off', 'all', 'one'];

function readBoolPref(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved === null ? fallback : saved === 'true';
  } catch {
    return fallback;
  }
}

export const usePlayerStore = create((set, get) => ({
  currentTrack: null,
  queue: [],
  queueIndex: -1,
  isPlaying: false,
  shuffle: false,
  repeat: 'off',
  volume: 0.85,
  muted: false,
  currentTime: 0,
  duration: 0,
  queueOpen: false,
  videoMode: readBoolPref('bentobeats_video_mode', true),
  aiAutoDj: readBoolPref('bentobeats_ai_dj', true),
  aiStatus: null,
  aiLoading: false,

  setVideoMode: (nextMode) => {
    try {
      localStorage.setItem('bentobeats_video_mode', String(Boolean(nextMode)));
    } catch {
      // ignore storage failure
    }
    const { currentTrack, queue } = get();
    if (!nextMode && currentTrack?.source === 'youtube') {
      const audioQueue = queue.filter((t) => t.source !== 'youtube');
      set({
        videoMode: false,
        currentTrack: null,
        queue: audioQueue,
        queueIndex: -1,
        isPlaying: false,
        currentTime: 0,
      });
      return;
    }
    set({ videoMode: Boolean(nextMode) });
  },

  toggleVideoMode: () => {
    get().setVideoMode(!get().videoMode);
  },

  toggleAiAutoDj: () => {
    const next = !get().aiAutoDj;
    try {
      localStorage.setItem('bentobeats_ai_dj', String(next));
    } catch {
      // ignore
    }
    set({ aiAutoDj: next });
    if (next && get().currentTrack) {
      get().fetchAiUpNext(get().currentTrack, { replaceUpcoming: true });
    }
  },

  fetchAiUpNext: async (track, { replaceUpcoming = false, playFirstNew = false } = {}) => {
    if (!track || get().aiLoading) return [];
    set({ aiLoading: true });
    try {
      const { queue, queueIndex, videoMode } = get();
      const excludeIds = queue.map((t) => t.trackId);
      const res = await apiRequest('/api/ai/next-tracks', {
        method: 'POST',
        body: JSON.stringify({
          currentTrack: track,
          excludeIds,
          source: videoMode ? 'auto' : 'audio',
        }),
      });

      const incoming = Array.isArray(res.tracks) ? res.tracks : [];
      const latest = get();
      // Ignore stale response if user switched to another track mid-request
      if (latest.currentTrack?.trackId !== track.trackId) {
        set({ aiLoading: false });
        return [];
      }

      const baseQueue = replaceUpcoming
        ? latest.queue.slice(0, Math.max(latest.queueIndex + 1, 0))
        : latest.queue;
      const existingSet = new Set(baseQueue.map((t) => t.trackId));
      const uniqueIncoming = incoming.filter((t) => !existingSet.has(t.trackId));
      const nextQueue = [...baseQueue, ...uniqueIncoming];

      const aiStatus = {
        moodLabel: res.mood?.label || 'Vibe Match',
        color: res.mood?.color || 'lilac',
        reason: res.reason || '',
        aiEngine: res.aiEngine || 'built-in',
      };

      if (playFirstNew && uniqueIncoming.length > 0) {
        const nextIdx = baseQueue.length;
        set({
          queue: nextQueue,
          queueIndex: nextIdx,
          currentTrack: nextQueue[nextIdx],
          isPlaying: true,
          currentTime: 0,
          aiStatus,
          aiLoading: false,
        });
      } else {
        set({
          queue: nextQueue,
          aiStatus,
          aiLoading: false,
        });
      }

      return uniqueIncoming;
    } catch {
      set({ aiLoading: false });
      return [];
    }
  },

  playTrack: (track, list = null) => {
    if (!track) return;
    const { aiAutoDj } = get();

    if (Array.isArray(list) && list.length > 1) {
      const idx = list.findIndex((item) => item.trackId === track.trackId);
      set({
        queue: list,
        queueIndex: idx >= 0 ? idx : 0,
        currentTrack: track,
        isPlaying: true,
        currentTime: 0,
      });
      if (aiAutoDj && idx === list.length - 1) {
        get().fetchAiUpNext(track, { replaceUpcoming: false });
      }
      return;
    }

    set({
      queue: [track],
      queueIndex: 0,
      currentTrack: track,
      isPlaying: true,
      currentTime: 0,
    });

    if (aiAutoDj) {
      get().fetchAiUpNext(track, { replaceUpcoming: true });
    }
  },

  togglePlay: () => {
    if (!get().currentTrack) return;
    set((state) => ({ isPlaying: !state.isPlaying }));
  },

  setIsPlaying: (isPlaying) => set({ isPlaying }),

  playNextInQueue: (track) => {
    const { queue, queueIndex, currentTrack } = get();
    if (!currentTrack) {
      get().playTrack(track);
      return;
    }
    const filtered = queue.filter((t, idx) => idx <= queueIndex || t.trackId !== track.trackId);
    const insertAt = Math.min(queueIndex + 1, filtered.length);
    const nextQueue = [
      ...filtered.slice(0, insertAt),
      track,
      ...filtered.slice(insertAt),
    ];
    set({ queue: nextQueue });
  },

  addToQueue: (track) => {
    const { queue, currentTrack } = get();
    if (!currentTrack) {
      get().playTrack(track);
      return;
    }
    if (!queue.some((t) => t.trackId === track.trackId)) {
      set({ queue: [...queue, track] });
    }
  },

  removeFromQueue: (index) => {
    const { queue, queueIndex } = get();
    if (index < 0 || index >= queue.length) return;
    const nextQueue = queue.filter((_, idx) => idx !== index);
    if (nextQueue.length === 0) {
      set({ queue: [], queueIndex: -1, currentTrack: null, isPlaying: false, currentTime: 0 });
      return;
    }

    let nextIndex = queueIndex;
    let nextTrack = get().currentTrack;
    if (index < queueIndex) {
      nextIndex = queueIndex - 1;
    } else if (index === queueIndex) {
      nextIndex = Math.min(index, nextQueue.length - 1);
      nextTrack = nextQueue[nextIndex];
    }

    set({
      queue: nextQueue,
      queueIndex: nextIndex,
      currentTrack: nextTrack,
    });
  },

  moveQueueItem: (fromIndex, toIndex) => {
    const { queue, queueIndex, currentTrack } = get();
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= queue.length ||
      toIndex >= queue.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    const nextQueue = [...queue];
    const [moved] = nextQueue.splice(fromIndex, 1);
    nextQueue.splice(toIndex, 0, moved);

    const nextIndex = currentTrack
      ? nextQueue.findIndex((t) => t.trackId === currentTrack.trackId)
      : queueIndex;

    set({ queue: nextQueue, queueIndex: nextIndex });
  },

  clearQueue: () => {
    const { currentTrack } = get();
    if (!currentTrack) {
      set({ queue: [], queueIndex: -1 });
      return;
    }
    set({ queue: [currentTrack], queueIndex: 0 });
  },

  nextTrack: (fromEnded = false) => {
    const { queue, queueIndex, shuffle, repeat, aiAutoDj, currentTrack } = get();
    if (queue.length === 0) return;

    if (fromEnded && repeat === 'one') {
      set({ currentTime: 0, isPlaying: true });
      return;
    }

    if (shuffle && queue.length > 1) {
      let randomIdx = queueIndex;
      while (randomIdx === queueIndex) {
        randomIdx = Math.floor(Math.random() * queue.length);
      }
      set({
        queueIndex: randomIdx,
        currentTrack: queue[randomIdx],
        isPlaying: true,
        currentTime: 0,
      });
      return;
    }

    const nextIdx = queueIndex + 1;
    if (nextIdx < queue.length) {
      const upcoming = queue[nextIdx];
      set({
        queueIndex: nextIdx,
        currentTrack: upcoming,
        isPlaying: true,
        currentTime: 0,
      });
      if (aiAutoDj && nextIdx >= queue.length - 1) {
        get().fetchAiUpNext(upcoming, { replaceUpcoming: false });
      }
    } else if (repeat === 'all') {
      set({
        queueIndex: 0,
        currentTrack: queue[0],
        isPlaying: true,
        currentTime: 0,
      });
    } else if (aiAutoDj && currentTrack) {
      get().fetchAiUpNext(currentTrack, { replaceUpcoming: false, playFirstNew: true });
    } else if (fromEnded) {
      set({ isPlaying: false, currentTime: 0 });
    }
  },

  prevTrack: () => {
    const { queue, queueIndex, currentTime } = get();
    if (queue.length === 0) return;
    if (currentTime > 3) {
      set({ currentTime: 0 });
      return;
    }
    const prevIdx = queueIndex > 0 ? queueIndex - 1 : queue.length - 1;
    set({
      queueIndex: prevIdx,
      currentTrack: queue[prevIdx],
      isPlaying: true,
      currentTime: 0,
    });
  },

  toggleShuffle: () => set((state) => ({ shuffle: !state.shuffle })),

  cycleRepeat: () =>
    set((state) => {
      const next = REPEAT_MODES[(REPEAT_MODES.indexOf(state.repeat) + 1) % REPEAT_MODES.length];
      return { repeat: next };
    }),

  setVolume: (volume) => set({ volume: Math.min(1, Math.max(0, volume)), muted: false }),
  toggleMute: () => set((state) => ({ muted: !state.muted })),
  setProgress: (currentTime, duration) => set({ currentTime, duration }),
  setQueueOpen: (queueOpen) => set({ queueOpen }),
}));
