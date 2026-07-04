import { useEffect } from 'react';
import { AppRoutes } from '@/routes';
import { useAuthStore } from '@/stores/auth.store';
import { useSettingsStore } from '@/stores/settings.store';

export default function App() {
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const hydrateSession = useAuthStore((state) => state.hydrateSession);
  const token = useAuthStore((state) => state.token);
  const loadSettings = useSettingsStore((state) => state.loadSettings);
  const applyTheme = useSettingsStore((state) => state.applyTheme);

  useEffect(() => {
    applyTheme('dark');
  }, [applyTheme]);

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

  return <AppRoutes />;
}
