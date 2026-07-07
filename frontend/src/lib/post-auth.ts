import { getDefaultRouteForRole } from '@/lib/roles';
import { patientNeedsOnboarding } from '@/lib/patient-onboarding';
import { patientsService } from '@/services/patients.service';
import type { UserRole } from '@/types';

export async function resolvePostAuthRoute(role: UserRole | undefined): Promise<string> {
  if (role !== 'paciente') {
    return getDefaultRouteForRole(role);
  }

  try {
    const profile = await patientsService.getMyProfile();
    return patientNeedsOnboarding(profile) ? '/onboarding' : '/my-health';
  } catch {
    return '/onboarding';
  }
}
