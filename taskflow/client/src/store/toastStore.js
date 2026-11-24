import { create } from 'zustand';

export const useToastStore = create((set) => ({
  toasts: [],
  addToast: ({ message, type = 'info', action = null, duration = 4000 }) => {
    const id = Date.now() + Math.random().toString();
    set((state) => ({
      toasts: [...state.toasts, { id, message, type, action }]
    }));

    if (duration > 0) {
      setTimeout(() => {
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id)
        }));
      }, duration);
    }
    return id;
  },
  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id)
    }));
  }
}));

export const toast = {
  success: (msg, opts) => useToastStore.getState().addToast({ message: msg, type: 'success', ...opts }),
  error: (msg, opts) => useToastStore.getState().addToast({ message: msg, type: 'error', ...opts }),
  info: (msg, opts) => useToastStore.getState().addToast({ message: msg, type: 'info', ...opts })
};
