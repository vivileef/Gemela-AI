import { getDefaultRouteForRole } from '@/lib/roles';
import { patientsService } from '@/services/patients.service';
import type { UserRole } from '@/types';

export async function resolvePostAuthRoute(role: UserRole | undefined): Promise<string> {
  if (role !== 'paciente') {
    return getDefaultRouteForRole(role);
  }

  try {
    const profile = await patientsService.getMyProfile();
    return profile.profileCompleted ? '/my-health' : '/onboarding';
  } catch {
    return '/onboarding';
  }
}
