import { useEffect } from 'react';
import { AppRoutes } from '@/routes';
import { useAuthStore } from '@/stores/auth.store';

export default function App() {
  const hydrateSession = useAuthStore((state) => state.hydrateSession);

  useEffect(() => {
    void hydrateSession();
  }, [hydrateSession]);

  return <AppRoutes />;
}
