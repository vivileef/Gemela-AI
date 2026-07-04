import { Navigate, Outlet } from 'react-router-dom';
import { AuthLoadingScreen } from '@/components/AuthLoadingScreen';
import { useAuthStore } from '@/stores/auth.store';

function useAuthGate() {
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const isHydrating = useAuthStore((s) => s.isHydrating);
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);

  const isCheckingSession = !hasHydrated || isHydrating;
  const isAuthenticated = Boolean(token && user);

  return { isCheckingSession, isAuthenticated };
}

export function ProtectedRoute() {
  const { isCheckingSession, isAuthenticated } = useAuthGate();

  if (isCheckingSession) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export function PublicRoute() {
  const { isCheckingSession, isAuthenticated } = useAuthGate();

  if (isCheckingSession) {
    return <AuthLoadingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
