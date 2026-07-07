import { type ReactNode } from 'react';
import { create } from 'zustand';

interface PageHeaderState {
  title?: string;
  actions?: ReactNode;
  setHeader: (header: { title?: string; actions?: ReactNode }) => void;
  clearHeader: () => void;
}

export const usePageHeaderStore = create<PageHeaderState>((set) => ({
  title: undefined,
  actions: undefined,
  setHeader: (header) => set(header),
  clearHeader: () => set({ title: undefined, actions: undefined }),
}));
