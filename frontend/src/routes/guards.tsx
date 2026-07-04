import { Navigate, Outlet } from 'react-router-dom';
import { AuthLoadingScreen } from '@/components/AuthLoadingScreen';
import { getDefaultRouteForRole, canAccessRoute } from '@/lib/roles';
import { useAuthStore } from '@/stores/auth.store';
import type { UserRole } from '@/types';

function useAuthGate() {
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const isHydrating = useAuthStore((s) => s.isHydrating);
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);

  const isCheckingSession = !hasHydrated || isHydrating;
  const isAuthenticated = Boolean(token && user);

  return { isCheckingSession, isAuthenticated, user };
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
  const { isCheckingSession, isAuthenticated, user } = useAuthGate();

  if (isCheckingSession) {
    return <AuthLoadingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to={getDefaultRouteForRole(user?.role)} replace />;
  }

  return <Outlet />;
}

interface RoleGuardProps {
  allowedRoles: UserRole[];
}

export function RoleGuard({ allowedRoles }: RoleGuardProps) {
  const user = useAuthStore((s) => s.user);

  if (!user || !allowedRoles.includes(user.role)) {
    return <Navigate to={getDefaultRouteForRole(user?.role)} replace />;
  }

  return <Outlet />;
}

interface RouteRoleGuardProps {
  path: string;
}

export function RouteRoleGuard({ path }: RouteRoleGuardProps) {
  const user = useAuthStore((s) => s.user);

  if (!canAccessRoute(path, user?.role)) {
    return <Navigate to={getDefaultRouteForRole(user?.role)} replace />;
  }

  return <Outlet />;
}
