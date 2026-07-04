import { describe, expect, it } from 'vitest';
import { canAccessRoute, getDefaultRouteForRole, getNavItemsForRole } from './roles';

describe('roles access matrix', () => {
  it('paciente accede a reportes y mensajes, no a pacientes', () => {
    expect(canAccessRoute('/reports', 'paciente')).toBe(true);
    expect(canAccessRoute('/messages', 'paciente')).toBe(true);
    expect(canAccessRoute('/patients', 'paciente')).toBe(false);
    expect(canAccessRoute('/calendar', 'paciente')).toBe(false);
  });

  it('medico accede a rutas clínicas', () => {
    expect(canAccessRoute('/patients', 'medico')).toBe(true);
    expect(canAccessRoute('/digital-twins', 'medico')).toBe(true);
    expect(canAccessRoute('/calendar', 'medico')).toBe(true);
  });

  it('define ruta por defecto según rol', () => {
    expect(getDefaultRouteForRole('paciente')).toBe('/reports');
    expect(getDefaultRouteForRole('medico')).toBe('/dashboard');
  });

  it('filtra navegación por rol', () => {
    const pacienteNav = getNavItemsForRole('paciente');
    const medicoNav = getNavItemsForRole('medico');

    expect(pacienteNav.some((item) => item.path === '/patients')).toBe(false);
    expect(medicoNav.some((item) => item.path === '/patients')).toBe(true);
  });
});
