import { create } from 'zustand';
import { apiRequest, getToken, setToken } from '../api/client';

export const useAuthStore = create((set) => ({
  user: null,
  loading: true,
  authModalOpen: false,
  authMode: 'login',

  openAuthModal: (mode = 'login') => set({ authModalOpen: true, authMode: mode }),
  closeAuthModal: () => set({ authModalOpen: false }),
  setAuthMode: (authMode) => set({ authMode }),

  hydrate: async () => {
    const token = getToken();
    if (!token) {
      set({ user: null, loading: false });
      return;
    }
    try {
      const data = await apiRequest('/api/auth/me');
      set({ user: data.user, loading: false });
    } catch {
      setToken(null);
      set({ user: null, loading: false });
    }
  },

  signup: async ({ name, email, password }) => {
    const data = await apiRequest('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    setToken(data.token);
    set({ user: data.user, authModalOpen: false });
    return data.user;
  },

  login: async ({ email, password }) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(data.token);
    set({ user: data.user, authModalOpen: false });
    return data.user;
  },

  loginWithGoogle: async (credential) => {
    const data = await apiRequest('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    });
    setToken(data.token);
    set({ user: data.user, authModalOpen: false });
    return data.user;
  },

  logout: async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore network failure on stateless logout
    }
    setToken(null);
    set({ user: null });
  },
}));
