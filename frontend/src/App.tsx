import { useEffect } from 'react';
import { AppRoutes } from '@/routes';
import { useAuthStore } from '@/stores/auth.store';

export default function App() {
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const hydrateSession = useAuthStore((state) => state.hydrateSession);

  useEffect(() => {
    if (hasHydrated) {
      void hydrateSession();
    }
  }, [hasHydrated, hydrateSession]);

  return <AppRoutes />;
}
