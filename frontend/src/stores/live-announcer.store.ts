import { create } from 'zustand';

type Politeness = 'polite' | 'assertive';

interface LiveAnnouncerState {
  politeMessage: string;
  assertiveMessage: string;
  announce: (message: string, politeness?: Politeness) => void;
  clear: (politeness: Politeness) => void;
}

export const useLiveAnnouncerStore = create<LiveAnnouncerState>((set) => ({
  politeMessage: '',
  assertiveMessage: '',

  announce(message, politeness = 'polite') {
    const trimmed = message.trim();
    if (!trimmed) {
      return;
    }

    if (politeness === 'assertive') {
      set({ assertiveMessage: '' });
      requestAnimationFrame(() => set({ assertiveMessage: trimmed }));
      return;
    }

    set({ politeMessage: '' });
    requestAnimationFrame(() => set({ politeMessage: trimmed }));
  },

  clear(politeness) {
    if (politeness === 'assertive') {
      set({ assertiveMessage: '' });
      return;
    }

    set({ politeMessage: '' });
  },
}));

export function announce(message: string, politeness: Politeness = 'polite') {
  useLiveAnnouncerStore.getState().announce(message, politeness);
}
