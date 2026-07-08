import { describe, expect, it, vi } from 'vitest';
import { PatientService } from './patient.service';

function createPendingPatient() {
  const now = new Date('2026-07-01T12:00:00.000Z');

  return {
    id: 'patient-pending',
    ownerUserProfileId: 'patient-user-1',
    linkedUserProfileId: 'patient-user-1',
    contactEmail: 'paciente@email.com',
    fullName: 'María García',
    age: 32,
    weightKg: 65,
    heightCm: 165,
    bmi: 23.9,
    bloodPressure: '118/76 mmHg',
    medicalHistorySummary: 'Ficha inicial',
    medications: [],
    allergies: [],
    menstrualCycle: { regular: true, lastPeriod: '2026-06-01', cycleLength: 28 },
    pregnancies: 0,
    observations: '',
    profileCompleted: true,
    healthDataConsent: true,
    healthDataConsentAt: now,
    healthDataConsentVersion: '1',
    wellnessProfile: {
      sleepHours: 7,
      sleepQuality: 'good' as const,
      wellbeingScore: 7,
      emotionalState: 'balanced' as const,
      hormonalHealth: '',
      preventionPlan: '',
      biomarkers: [],
    },
    riskLevel: 'low' as const,
    status: 'stable' as const,
    history: [],
    createdAt: now,
    updatedAt: now,
  };
}

describe('PatientService accept flow', () => {
  it('acepta una solicitud pendiente y transfiere la ficha al médico', async () => {
    const pendingPatient = createPendingPatient();
    const transferred = { ...pendingPatient, ownerUserProfileId: 'doctor-1', profileCompleted: true };

    const patientRepository = {
      findById: vi.fn().mockResolvedValue(pendingPatient),
      transferOwnership: vi.fn().mockResolvedValue(transferred),
    };

    const userRepository = {
      findById: vi.fn().mockResolvedValue({ id: 'doctor-1', fullName: 'Dra. Ana', email: 'ana@email.com' }),
    };

    const messagesRepository = {
      findConversationByOwnerAndPeer: vi.fn().mockResolvedValue(null),
      findConversationByOwnerAndName: vi.fn().mockResolvedValue(null),
      updateConversationLink: vi.fn(),
      createLinkedConversation: vi.fn().mockResolvedValue({ threadId: 'thread-1' }),
    };

    const service = new PatientService(
      patientRepository as never,
      userRepository as never,
      {} as never,
      messagesRepository as never,
      {
        findPatientIdsByDoctor: vi.fn().mockResolvedValue([]),
      } as never,
    );

    const accepted = await service.acceptPatient(
      { userProfileId: 'doctor-1', roles: ['medico'] },
      pendingPatient.id,
    );

    expect(patientRepository.transferOwnership).toHaveBeenCalledWith(pendingPatient.id, 'doctor-1');
    expect(accepted.careLinkStatus).toBe('active');
    expect(accepted.profileCompleted).toBe(true);
  });
});
