import { create } from 'zustand';
import { productivityService } from '@/services/productivity.service';
import { persistLanguage } from '@/lib/i18n';
import type { AppLanguage, AppTheme, UserSettings } from '@/types';

interface SettingsState {
  settings: UserSettings | null;
  isLoaded: boolean;
  loadSettings: () => Promise<void>;
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  applyTheme: (theme: AppTheme) => void;
  applyLanguage: (language: AppLanguage) => void;
  setLanguageLocally: (language: AppLanguage) => void;
}

const defaultSettings: UserSettings = {
  displayName: '',
  roleLabel: 'Usuario',
  email: '',
  notifications: true,
  emailUpdates: true,
  compactMode: false,
  accent: 'purple',
  theme: 'dark',
  language: 'es',
};

function applyThemeToDocument(theme: AppTheme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.style.colorScheme = theme;
  localStorage.setItem('gemela-theme', theme);
}

function normalizeSettings(settings: UserSettings): UserSettings {
  return {
    ...settings,
    theme: settings.theme ?? 'dark',
    language: settings.language ?? 'es',
    accent: settings.accent ?? 'purple',
  };
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: null,
  isLoaded: false,

  applyTheme(theme) {
    applyThemeToDocument(theme);
  },

  applyLanguage(language: AppLanguage) {
    document.documentElement.lang = language;
    persistLanguage(language);
  },

  setLanguageLocally(language: AppLanguage) {
    const current = normalizeSettings(get().settings ?? defaultSettings);
    set({ settings: { ...current, language } });
    get().applyLanguage(language);
  },

  async loadSettings() {
    try {
      const settings = normalizeSettings(await productivityService.getSettings());
      set({ settings, isLoaded: true });
      get().applyTheme(settings.theme);
      get().applyLanguage(settings.language);
    } catch {
      set({ settings: defaultSettings, isLoaded: true });
      get().applyTheme(defaultSettings.theme);
      get().applyLanguage(defaultSettings.language);
    }
  },

  async updateSettings(patch: Partial<UserSettings>) {
    const current = normalizeSettings(get().settings ?? defaultSettings);
    const next = normalizeSettings({ ...current, ...patch });
    const saved = await productivityService.saveSettings(next);
    set({ settings: saved });
    get().applyTheme(saved.theme);
    get().applyLanguage(saved.language);
  },
}));
