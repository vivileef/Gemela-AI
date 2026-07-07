import { describe, expect, it } from 'vitest';
import { patientNeedsOnboarding } from './patient-onboarding';
import type { PatientSelfProfile } from '@/types';

function createProfile(overrides: Partial<PatientSelfProfile> = {}): PatientSelfProfile {
  return {
    id: 'patient-1',
    fullName: 'Evelyn Faubla',
    age: 28,
    weightKg: 62,
    heightCm: 165,
    bmi: 22.8,
    bloodPressure: '118/76 mmHg',
    medicalHistorySummary: 'Historial registrado',
    medications: [],
    allergies: [],
    menstrualCycle: { regular: true, lastPeriod: '2026-06-01', cycleLength: 28 },
    pregnancies: 0,
    observations: '',
    profileCompleted: false,
    riskLevel: 'low',
    status: 'stable',
    history: [],
    wellnessProfile: {
      sleepHours: 7,
      sleepQuality: 'good',
      wellbeingScore: 7,
      emotionalState: 'balanced',
      hormonalHealth: '',
      preventionPlan: '',
      biomarkers: [],
    },
    careTeam: null,
    healthDataConsent: true,
    healthDataConsentAt: '2026-07-01T12:00:00.000Z',
    healthDataConsentVersion: '1',
    createdAt: '2026-07-01T12:00:00.000Z',
    updatedAt: '2026-07-01T12:00:00.000Z',
    ...overrides,
  };
}

describe('patientNeedsOnboarding', () => {
  it('no pide onboarding si el perfil ya fue completado', () => {
    expect(patientNeedsOnboarding(createProfile({ profileCompleted: true }))).toBe(false);
  });

  it('no pide onboarding si un medico ya acepto la ficha', () => {
    expect(
      patientNeedsOnboarding(
        createProfile({
          profileCompleted: false,
          careLinkStatus: 'active',
        }),
      ),
    ).toBe(false);
  });

  it('pide onboarding si la ficha sigue pendiente y sin completar', () => {
    expect(
      patientNeedsOnboarding(
        createProfile({
          profileCompleted: false,
          careLinkStatus: 'pending',
        }),
      ),
    ).toBe(true);
  });
});
