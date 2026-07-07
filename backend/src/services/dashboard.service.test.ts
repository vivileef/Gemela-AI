import { describe, expect, it } from 'vitest';
import { DEFAULT_WELLNESS_PROFILE } from '../dto/patient.dto';
import { DashboardService } from './dashboard.service';
import type { PatientRecord } from '../repositories/db.types';

function createPatient(overrides: Partial<PatientRecord> = {}): PatientRecord {
  const now = new Date('2026-07-01T12:00:00.000Z');

  return {
    id: 'patient-1',
    ownerUserProfileId: 'doctor-1',
    linkedUserProfileId: 'patient-user-1',
    contactEmail: 'paciente@email.com',
    fullName: 'Ana Pérez',
    age: 32,
    weightKg: 65,
    heightCm: 165,
    bmi: 23.9,
    bloodPressure: '118/76 mmHg',
    medicalHistorySummary: '',
    medications: [],
    allergies: [],
    menstrualCycle: { regular: true, lastPeriod: '2026-06-01', cycleLength: 28 },
    pregnancies: 0,
    observations: '',
    riskLevel: 'low',
    status: 'stable',
    profileCompleted: true,
    healthDataConsent: true,
    healthDataConsentAt: now,
    healthDataConsentVersion: '1',
    wellnessProfile: DEFAULT_WELLNESS_PROFILE,
    history: [],
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe('DashboardService', () => {
  it('agrega estadísticas y actividad reciente para el dashboard clínico', async () => {
    const patients = [
      createPatient({ id: 'p1', riskLevel: 'low' }),
      createPatient({ id: 'p2', riskLevel: 'high', fullName: 'María López' }),
    ];

    const service = new DashboardService(
      {
        findManyByOwner: async () => patients,
        findManyPendingCareRequests: async () => [],
        findHistoryByPatientIds: async () => [
          {
            id: 'h1',
            patientId: 'p1',
            date: '2026-07-02',
            category: 'consulta',
            title: 'Control',
            notes: 'Sin novedades',
            createdAt: new Date('2026-07-02T12:00:00.000Z'),
          },
        ],
      } as never,
      {
        findManyByUserProfileId: async () => [
          {
            id: 'r1',
            patientName: 'Ana Pérez',
            createdAt: new Date('2026-07-03T12:00:00.000Z'),
          },
        ],
      } as never,
      {
        findPatientIdsByDoctor: async () => [],
      } as never,
    );

    const summary = await service.getClinicalSummary({
      userProfileId: 'doctor-1',
      roles: ['medico'],
    });

    expect(summary.stats.patients.total).toBe(2);
    expect(summary.stats.consultations.total).toBe(1);
    expect(summary.stats.reports.total).toBe(1);
    expect(summary.riskSummary).toHaveLength(3);
    expect(summary.recentActivity.length).toBeGreaterThan(0);
    expect(summary.patientEvolution).toHaveLength(6);
  });
});
