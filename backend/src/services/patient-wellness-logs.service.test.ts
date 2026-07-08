import { describe, expect, it, vi } from 'vitest';
import { PatientService } from './patient.service';
import type { PatientRecord, WellnessLogRecord } from '../repositories/db.types';

const patientId = '11111111-1111-1111-1111-111111111111';
const pacienteProfileId = '22222222-2222-2222-2222-222222222222';

const samplePatient: PatientRecord = {
  id: patientId,
  ownerUserProfileId: '33333333-3333-3333-3333-333333333333',
  linkedUserProfileId: pacienteProfileId,
  contactEmail: 'maria@example.com',
  fullName: 'María Test',
  age: 29,
  weightKg: 63,
  heightCm: 162,
  bmi: 24,
  bloodPressure: '116/74 mmHg',
  medicalHistorySummary: 'Seguimiento ginecológico.',
  medications: [],
  allergies: [],
  menstrualCycle: { regular: true, lastPeriod: '2026-06-01', cycleLength: 28 },
  pregnancies: 0,
  observations: '',
  profileCompleted: true,
  healthDataConsent: true,
  healthDataConsentAt: new Date('2026-06-01'),
  healthDataConsentVersion: '1.0',
  wellnessProfile: {
    sleepHours: 7,
    sleepQuality: 'good',
    wellbeingScore: 7,
    emotionalState: 'balanced',
    hormonalHealth: '',
    preventionPlan: '',
    biomarkers: [],
  },
  riskLevel: 'low',
  status: 'stable',
  history: [],
  createdAt: new Date('2026-01-01'),
  updatedAt: new Date('2026-06-01'),
};

const sampleLog: WellnessLogRecord = {
  id: '44444444-4444-4444-4444-444444444444',
  patientId,
  recordedAt: '2026-07-04',
  sleepHours: 7.5,
  sleepQuality: 'good',
  wellbeingScore: 8,
  emotionalState: 'balanced',
  cycleDay: 12,
  cycleSymptoms: '',
  stressLevel: 4,
  notes: '',
  createdAt: new Date('2026-07-04'),
};

function createService() {
  const patientRepository = {
    findManyByLinkedUser: vi.fn().mockResolvedValue([samplePatient]),
    findById: vi.fn().mockResolvedValue(samplePatient),
    findWellnessLogsByPatientId: vi.fn().mockResolvedValue([sampleLog]),
    upsertWellnessLog: vi.fn().mockResolvedValue(sampleLog),
    updateWellnessProfile: vi.fn().mockResolvedValue({
      ...samplePatient,
      wellnessProfile: {
        ...samplePatient.wellnessProfile,
        sleepHours: 7.5,
        wellbeingScore: 8,
      },
    }),
  };

  const userRepository = {
    findById: vi.fn(),
  };

  const aiReportRepository = {
    findManyByLinkedPatientUser: vi.fn().mockResolvedValue([]),
  };

  const messagesRepository = {
    findConversationByOwnerAndPeer: vi.fn().mockResolvedValue(null),
    findConversationByOwnerAndName: vi.fn().mockResolvedValue(null),
    updateConversationLink: vi.fn(),
    createLinkedConversation: vi.fn(),
  };

  const service = new PatientService(
    patientRepository as never,
    userRepository as never,
    aiReportRepository as never,
    messagesRepository as never,
    {
      findPatientIdsByDoctor: vi.fn().mockResolvedValue([]),
      archive: vi.fn(),
      restore: vi.fn(),
    } as never,
  );

  return { service, patientRepository };
}

describe('patient wellness logs service', () => {
  it('lista logs del paciente vinculado', async () => {
    const { service, patientRepository } = createService();

    const logs = await service.listMyWellnessLogs(
      { userProfileId: pacienteProfileId, roles: ['paciente'] },
      { days: 30 },
    );

    expect(patientRepository.findWellnessLogsByPatientId).toHaveBeenCalledWith(patientId, 30);
    expect(logs).toHaveLength(1);
    expect(logs[0].sleepHours).toBe(7.5);
  });

  it('registra log diario del paciente', async () => {
    const { service, patientRepository } = createService();

    const log = await service.addMyWellnessLog(
      { userProfileId: pacienteProfileId, roles: ['paciente'] },
      {
        sleepHours: 7.5,
        sleepQuality: 'good',
        wellbeingScore: 8,
        emotionalState: 'balanced',
        cycleSymptoms: '',
        notes: '',
      },
    );

    expect(patientRepository.upsertWellnessLog).toHaveBeenCalled();
    expect(patientRepository.updateWellnessProfile).toHaveBeenCalled();
    expect(log.recordedAt).toBe('2026-07-04');
  });

  it('permite al médico listar logs de su paciente', async () => {
    const { service, patientRepository } = createService();

    const logs = await service.listPatientWellnessLogs(
      { userProfileId: samplePatient.ownerUserProfileId, roles: ['medico'] },
      patientId,
      { days: 14 },
    );

    expect(patientRepository.findWellnessLogsByPatientId).toHaveBeenCalledWith(patientId, 14);
    expect(logs).toHaveLength(1);
  });

  it('rechaza acceso a paciente no vinculado', async () => {
    const { service, patientRepository } = createService();
    const otherPatientId = '99999999-9999-9999-9999-999999999999';

    patientRepository.findById.mockResolvedValue({
      ...samplePatient,
      id: otherPatientId,
      linkedUserProfileId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      ownerUserProfileId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    });

    await expect(
      service.listPatientWellnessLogs(
        { userProfileId: pacienteProfileId, roles: ['paciente'] },
        otherPatientId,
        { days: 30 },
      ),
    ).rejects.toThrow('No tienes permisos');
  });
});
