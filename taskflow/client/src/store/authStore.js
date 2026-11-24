import { create } from 'zustand';
import api from '../services/api.js';

export const useAuthStore = create((set, get) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: true,

  setAccessToken: (token) => {
    set({ accessToken: token, isAuthenticated: !!token });
  },

  setUser: (user) => {
    set({ user });
  },

  clearAuth: () => {
    set({ user: null, accessToken: null, isAuthenticated: false });
  },

  signup: async ({ name, email, password }) => {
    const res = await api.post('/auth/signup', { name, email, password });
    set({
      user: res.data.user,
      accessToken: res.data.token,
      isAuthenticated: true,
      isLoading: false
    });
    return res.data;
  },

  login: async ({ email, password }) => {
    const res = await api.post('/auth/login', { email, password });
    set({
      user: res.data.user,
      accessToken: res.data.token,
      isAuthenticated: true,
      isLoading: false
    });
    return res.data;
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      // Ignore network errors on logout
    }
    set({ user: null, accessToken: null, isAuthenticated: false, isLoading: false });
  },

  checkAuth: async () => {
    try {
      const res = await api.post('/auth/refresh');
      set({
        user: res.data.user,
        accessToken: res.data.token,
        isAuthenticated: true,
        isLoading: false
      });
    } catch (e) {
      set({ user: null, accessToken: null, isAuthenticated: false, isLoading: false });
    }
  },

  updateProfile: async (payload) => {
    const res = await api.patch('/auth/me', payload);
    set({ user: res.data.user });
    return res.data.user;
  }
}));
