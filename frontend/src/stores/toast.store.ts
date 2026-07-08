import { create } from 'zustand';
import { announce } from '@/stores/live-announcer.store';

export type ToastTone = 'success' | 'info' | 'warm' | 'error';

export interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}

interface ToastState {
  toasts: ToastItem[];
  push: (message: string, tone?: ToastTone) => void;
  dismiss: (id: string) => void;
}

const timeouts = new Map<string, number>();

function scheduleDismiss(id: string, dismiss: (id: string) => void) {
  const existing = timeouts.get(id);
  if (existing) {
    window.clearTimeout(existing);
  }

  const timeoutId = window.setTimeout(() => {
    dismiss(id);
    timeouts.delete(id);
  }, 4200);

  timeouts.set(id, timeoutId);
}

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],

  push(message, tone = 'warm') {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set({ toasts: [...get().toasts, { id, message, tone }] });
    announce(message, tone === 'error' ? 'assertive' : 'polite');
    scheduleDismiss(id, get().dismiss);
  },

  dismiss(id) {
    set({ toasts: get().toasts.filter((toast) => toast.id !== id) });
    const existing = timeouts.get(id);
    if (existing) {
      window.clearTimeout(existing);
      timeouts.delete(id);
    }
  },
}));

export function showToast(message: string, tone: ToastTone = 'warm') {
  useToastStore.getState().push(message, tone);
}
