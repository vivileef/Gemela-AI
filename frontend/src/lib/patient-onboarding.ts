import type { PatientSelfProfile } from '@/types';

export function patientNeedsOnboarding(profile: PatientSelfProfile): boolean {
  if (profile.profileCompleted) {
    return false;
  }

  // Si un médico ya aceptó la ficha, no volver a pedir el onboarding.
  if (profile.careLinkStatus === 'active') {
    return false;
  }

  return true;
}
