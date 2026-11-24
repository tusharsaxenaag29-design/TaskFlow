import { create } from 'zustand';
import { aiService } from '../services/ai.js';
import { toast } from './toastStore.js';

export const useAiStore = create((set) => ({
  draft: null,
  warnings: [],
  breakdownItems: [],
  suggestions: null,
  summary: null,
  isLoading: false,
  error: null,

  resetDraft: () => set({ draft: null, warnings: [] }),
  resetBreakdown: () => set({ breakdownItems: [] }),
  resetSuggestions: () => set({ suggestions: null }),

  parseTask: async (projectId, text) => {
    set({ isLoading: true, error: null });
    try {
      const res = await aiService.parseTask(projectId, text, Intl.DateTimeFormat().resolvedOptions().timeZone);
      set({
        draft: res.data.draft,
        warnings: res.data.warnings || [],
        isLoading: false
      });
      return res.data;
    } catch (err) {
      const msg = err.response?.data?.details?.[0] || 'AI is unavailable right now';
      set({ error: msg, isLoading: false });
      toast.error('AI is unavailable right now - you can still add the task by hand');
      throw err;
    }
  },

  breakdown: async (projectId, goal) => {
    set({ isLoading: true, error: null });
    try {
      const res = await aiService.breakdown(projectId, goal);
      set({
        breakdownItems: res.data.draft.subtasks,
        isLoading: false
      });
      return res.data.draft.subtasks;
    } catch (err) {
      const msg = err.response?.data?.details?.[0] || 'AI breakdown unavailable';
      set({ error: msg, isLoading: false });
      toast.error('AI is unavailable right now - you can still add tasks manually');
      throw err;
    }
  },

  suggest: async (projectId, title, description) => {
    try {
      const res = await aiService.suggest(projectId, title, description);
      set({ suggestions: res.data });
      return res.data;
    } catch (err) {
      // Suggestions fail silently without blocking form typing
      console.warn('Smart suggestions unavailable:', err);
    }
  },

  getSummary: async (projectId) => {
    set({ isLoading: true, error: null });
    try {
      const res = await aiService.summary(projectId);
      set({ summary: res.data, isLoading: false });
      return res.data;
    } catch (err) {
      const msg = err.response?.data?.details?.[0] || 'Failed to generate weekly summary';
      set({ error: msg, isLoading: false });
      toast.error('AI summary unavailable right now');
      throw err;
    }
  }
}));
