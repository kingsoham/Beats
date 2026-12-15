import { create } from 'zustand';
import { apiRequest } from '../api/client';

export const useLibraryStore = create((set, get) => ({
  favorites: [],
  favoriteIds: {},
  playlists: [],
  history: [],
  stats: { weeklyPlays: 0, topArtists: [], topGenres: [] },
  loading: false,

  resetLibrary: () =>
    set({
      favorites: [],
      favoriteIds: {},
      playlists: [],
      history: [],
      stats: { weeklyPlays: 0, topArtists: [], topGenres: [] },
    }),

  fetchLibrary: async () => {
    set({ loading: true });
    try {
      const [favRes, plRes, histRes, statsRes] = await Promise.all([
        apiRequest('/api/favorites'),
        apiRequest('/api/playlists'),
        apiRequest('/api/history'),
        apiRequest('/api/history/stats'),
      ]);
      const favoriteIds = {};
      for (const fav of favRes.favorites || []) {
        favoriteIds[fav.trackId] = true;
      }
      set({
        favorites: favRes.favorites || [],
        favoriteIds,
        playlists: plRes.playlists || [],
        history: histRes.history || [],
        stats: statsRes || { weeklyPlays: 0, topArtists: [], topGenres: [] },
        loading: false,
      });
    } catch {
      set({ loading: false });
    }
  },

  toggleFavorite: async (track) => {
    const res = await apiRequest('/api/favorites/toggle', {
      method: 'POST',
      body: JSON.stringify({ track }),
    });
    const currentFavs = get().favorites;
    const nextIds = { ...get().favoriteIds };

    if (res.favorited) {
      nextIds[track.trackId] = true;
      set({
        favorites: [res.favorite, ...currentFavs.filter((f) => f.trackId !== track.trackId)],
        favoriteIds: nextIds,
      });
    } else {
      delete nextIds[track.trackId];
      set({
        favorites: currentFavs.filter((f) => f.trackId !== track.trackId),
        favoriteIds: nextIds,
      });
    }
    return res.favorited;
  },

  createPlaylist: async ({ name, description, accentColor }) => {
    const res = await apiRequest('/api/playlists', {
      method: 'POST',
      body: JSON.stringify({ name, description, accentColor }),
    });
    set({ playlists: [res.playlist, ...get().playlists] });
    return res.playlist;
  },

  updatePlaylist: async (id, patch) => {
    const res = await apiRequest(`/api/playlists/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    set({
      playlists: get().playlists.map((p) => (p._id === id ? res.playlist : p)),
    });
    return res.playlist;
  },

  deletePlaylist: async (id) => {
    await apiRequest(`/api/playlists/${id}`, { method: 'DELETE' });
    set({ playlists: get().playlists.filter((p) => p._id !== id) });
  },

  addTrackToPlaylist: async (playlistId, track) => {
    const res = await apiRequest(`/api/playlists/${playlistId}/tracks`, {
      method: 'POST',
      body: JSON.stringify({ track }),
    });
    set({
      playlists: get().playlists.map((p) => (p._id === playlistId ? res.playlist : p)),
    });
    return res.playlist;
  },

  removeTrackFromPlaylist: async (playlistId, trackId) => {
    const res = await apiRequest(`/api/playlists/${playlistId}/tracks/${encodeURIComponent(trackId)}`, {
      method: 'DELETE',
    });
    set({
      playlists: get().playlists.map((p) => (p._id === playlistId ? res.playlist : p)),
    });
    return res.playlist;
  },

  reorderPlaylist: async (playlistId, trackIds) => {
    const res = await apiRequest(`/api/playlists/${playlistId}/reorder`, {
      method: 'PUT',
      body: JSON.stringify({ trackIds }),
    });
    set({
      playlists: get().playlists.map((p) => (p._id === playlistId ? res.playlist : p)),
    });
    return res.playlist;
  },

  recordPlay: async (track) => {
    try {
      const res = await apiRequest('/api/history', {
        method: 'POST',
        body: JSON.stringify({ track }),
      });
      const statsRes = await apiRequest('/api/history/stats').catch(() => null);
      set({
        history: [res.entry, ...get().history].slice(0, 24),
        ...(statsRes ? { stats: statsRes } : {}),
      });
    } catch {
      // ignore if guest or transient error
    }
  },
}));
