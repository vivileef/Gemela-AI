import type { UserRole } from '@/types';

export const ROUTE_ACCESS: Record<string, UserRole[]> = {
  '/dashboard': ['admin', 'medico', 'paciente'],
  '/patients': ['admin', 'medico'],
  '/my-health': ['paciente'],
  '/onboarding': ['paciente'],
  '/digital-twins': ['admin', 'medico', 'paciente'],
  '/consultations': ['admin', 'medico'],
  '/reports': ['admin', 'medico', 'paciente'],
  '/calendar': ['admin', 'medico', 'paciente'],
  '/messages': ['admin', 'medico', 'paciente'],
  '/settings': ['admin', 'medico', 'paciente'],
};

export const NAV_ITEMS = [
  { label: 'Dashboard', path: '/dashboard', icon: 'LayoutDashboard' as const, roles: ['admin', 'medico', 'paciente'] as UserRole[] },
  { label: 'Pacientes', path: '/patients', icon: 'Users' as const, roles: ['admin', 'medico'] as UserRole[] },
  { label: 'Mi salud', path: '/my-health', icon: 'HeartPulse' as const, roles: ['paciente'] as UserRole[] },
  { label: 'Gemelas Digitales', path: '/digital-twins', icon: 'UserCircle' as const, roles: ['admin', 'medico', 'paciente'] as UserRole[] },
  { label: 'Consultas IA', path: '/consultations', icon: 'Brain' as const, roles: ['admin', 'medico'] as UserRole[] },
  { label: 'Reportes', path: '/reports', icon: 'FileText' as const, roles: ['admin', 'medico', 'paciente'] as UserRole[] },
  { label: 'Calendario', path: '/calendar', icon: 'Calendar' as const, roles: ['admin', 'medico', 'paciente'] as UserRole[] },
  { label: 'Mensajes', path: '/messages', icon: 'MessageSquare' as const, roles: ['admin', 'medico', 'paciente'] as UserRole[] },
  { label: 'Configuración', path: '/settings', icon: 'Settings' as const, roles: ['admin', 'medico', 'paciente'] as UserRole[] },
];

export function getDefaultRouteForRole(role: UserRole | undefined): string {
  if (role === 'paciente') {
    return '/my-health';
  }

  return '/dashboard';
}

export function canAccessRoute(path: string, role: UserRole | undefined): boolean {
  if (!role) {
    return false;
  }

  const allowedRoles = ROUTE_ACCESS[path];
  return allowedRoles ? allowedRoles.includes(role) : false;
}

export function getNavItemsForRole(role: UserRole | undefined) {
  if (!role) {
    return [];
  }

  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}
