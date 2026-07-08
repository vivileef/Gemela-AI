import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type FontScale = 'normal' | 'large' | 'xlarge';

export interface AccessibilityPreferences {
  fontScale: FontScale;
  highContrast: boolean;
  reducedMotion: boolean;
  enhancedFocus: boolean;
  dyslexiaFont: boolean;
}

interface AccessibilityState extends AccessibilityPreferences {
  menuOpen: boolean;
  shortcutsOpen: boolean;
  setFontScale: (scale: FontScale) => void;
  setHighContrast: (enabled: boolean) => void;
  setReducedMotion: (enabled: boolean) => void;
  setEnhancedFocus: (enabled: boolean) => void;
  setDyslexiaFont: (enabled: boolean) => void;
  toggleMenu: () => void;
  setMenuOpen: (open: boolean) => void;
  setShortcutsOpen: (open: boolean) => void;
  resetPreferences: () => void;
}

const defaultPreferences: AccessibilityPreferences = {
  fontScale: 'normal',
  highContrast: false,
  reducedMotion: false,
  enhancedFocus: false,
  dyslexiaFont: false,
};

function applyAccessibilityPreferences(preferences: AccessibilityPreferences) {
  const root = document.documentElement;

  root.dataset.fontScale = preferences.fontScale;
  root.dataset.highContrast = preferences.highContrast ? 'true' : 'false';
  root.dataset.reducedMotion = preferences.reducedMotion ? 'true' : 'false';
  root.dataset.enhancedFocus = preferences.enhancedFocus ? 'true' : 'false';
  root.dataset.dyslexiaFont = preferences.dyslexiaFont ? 'true' : 'false';
}

export const useAccessibilityStore = create<AccessibilityState>()(
  persist(
    (set, get) => ({
      ...defaultPreferences,
      menuOpen: false,
      shortcutsOpen: false,

      setFontScale(fontScale) {
        const next = { ...get(), fontScale };
        applyAccessibilityPreferences(next);
        set({ fontScale });
      },

      setHighContrast(highContrast) {
        const next = { ...get(), highContrast };
        applyAccessibilityPreferences(next);
        set({ highContrast });
      },

      setReducedMotion(reducedMotion) {
        const next = { ...get(), reducedMotion };
        applyAccessibilityPreferences(next);
        set({ reducedMotion });
      },

      setEnhancedFocus(enhancedFocus) {
        const next = { ...get(), enhancedFocus };
        applyAccessibilityPreferences(next);
        set({ enhancedFocus });
      },

      setDyslexiaFont(dyslexiaFont) {
        const next = { ...get(), dyslexiaFont };
        applyAccessibilityPreferences(next);
        set({ dyslexiaFont });
      },

      toggleMenu() {
        set((state) => ({ menuOpen: !state.menuOpen }));
      },

      setMenuOpen(menuOpen) {
        set({ menuOpen });
      },

      setShortcutsOpen(shortcutsOpen) {
        set({ shortcutsOpen });
      },

      resetPreferences() {
        applyAccessibilityPreferences(defaultPreferences);
        set({ ...defaultPreferences });
      },
    }),
    {
      name: 'gemela-accessibility',
      partialize: (state) => ({
        fontScale: state.fontScale,
        highContrast: state.highContrast,
        reducedMotion: state.reducedMotion,
        enhancedFocus: state.enhancedFocus,
        dyslexiaFont: state.dyslexiaFont,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          applyAccessibilityPreferences(state);
        }
      },
    },
  ),
);

export function initAccessibilityPreferences() {
  const state = useAccessibilityStore.getState();
  applyAccessibilityPreferences(state);
}
