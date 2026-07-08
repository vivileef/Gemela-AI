import { useEffect } from 'react';
import { AppRoutes } from '@/routes';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { LiveAnnouncer } from '@/components/accessibility/LiveAnnouncer';
import { readStoredLanguage } from '@/lib/i18n';
import { initAccessibilityPreferences } from '@/stores/accessibility.store';
import { useAuthStore } from '@/stores/auth.store';
import { useSettingsStore } from '@/stores/settings.store';
import type { AppTheme } from '@/types';

const THEME_STORAGE_KEY = 'gemela-theme';

function readStoredTheme(): AppTheme | null {
  const stored = localStorage.getItem(THEME_STORAGE_KEY);
  return stored === 'light' || stored === 'dark' ? stored : null;
}

export default function App() {
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const hydrateSession = useAuthStore((state) => state.hydrateSession);
  const token = useAuthStore((state) => state.token);
  const loadSettings = useSettingsStore((state) => state.loadSettings);
  const applyTheme = useSettingsStore((state) => state.applyTheme);
  const applyLanguage = useSettingsStore((state) => state.applyLanguage);

  useEffect(() => {
    applyTheme(readStoredTheme() ?? 'dark');
    applyLanguage(readStoredLanguage());
    initAccessibilityPreferences();
  }, [applyTheme, applyLanguage]);

  useEffect(() => {
    if (hasHydrated) {
      void hydrateSession();
    }
  }, [hasHydrated, hydrateSession]);

  useEffect(() => {
    if (token) {
      void loadSettings();
    }
  }, [token, loadSettings]);

  return (
    <>
      <LiveAnnouncer />
      <AppRoutes />
      <ToastContainer />
    </>
  );
}
