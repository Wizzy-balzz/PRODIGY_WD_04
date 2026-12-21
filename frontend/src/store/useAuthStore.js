import { create } from 'zustand';
import { api, setCsrfToken } from '../services/api';
import { wsClient } from '../services/wsClient';

function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  localStorage.setItem('milo_theme', theme || 'light');
}

export const useAuthStore = create((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  theme: localStorage.getItem('milo_theme') || 'light',

  initTheme: () => {
    const saved = localStorage.getItem('milo_theme') || 'light';
    applyTheme(saved);
    set({ theme: saved });
  },

  fetchMe: async () => {
    set({ isLoading: true });
    try {
      const res = await api.get('/auth/me');
      const user = res.data.data.user;
      const theme = user.settings?.theme || 'light';
      applyTheme(theme);
      set({ user, isAuthenticated: true, isLoading: false, theme });
      return user;
    } catch {
      set({ user: null, isAuthenticated: false, isLoading: false });
      return null;
    }
  },

  login: async (identifier, password) => {
    const res = await api.post('/auth/login', { identifier, password });
    const user = res.data.data.user;
    const theme = user.settings?.theme || 'light';
    applyTheme(theme);
    set({ user, isAuthenticated: true, theme });
    return user;
  },

  register: async (payload) => {
    const res = await api.post('/auth/register', payload);
    const user = res.data.data.user;
    applyTheme(user.settings?.theme || 'light');
    set({ user, isAuthenticated: true, theme: user.settings?.theme || 'light' });
    return user;
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      wsClient.disconnect();
      setCsrfToken(null);
      set({ user: null, isAuthenticated: false });
    }
  },

  updateProfile: async (payload) => {
    const res = await api.patch('/users/profile', payload);
    const user = res.data.data.user;
    set({ user });
    return user;
  },

  updateSettings: async (payload) => {
    const res = await api.patch('/users/settings', payload);
    const user = res.data.data.user;
    if (payload.theme) {
      applyTheme(payload.theme);
      set({ theme: payload.theme });
    }
    set({ user });
    return user;
  },

  toggleTheme: async () => {
    const next = get().theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    set({ theme: next });
    if (get().isAuthenticated) {
      try {
        await get().updateSettings({ theme: next });
      } catch {
        // local theme already updated
      }
    }
  },
}));
