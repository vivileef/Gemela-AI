import { describe, expect, it } from 'vitest';
import { buildRecordFilename, buildRecordJson } from '../services/record-export.service';
import type { ExportableMedicalRecord } from '../services/record-export.service';

const sampleRecord: ExportableMedicalRecord = {
  patient: {
    id: 'patient-1',
    fullName: 'María García',
    age: 29,
    weightKg: 63,
    heightCm: 162,
    bmi: 24,
    bloodPressure: '116/74 mmHg',
    medicalHistorySummary: 'Seguimiento ginecológico.',
    medications: ['Ácido fólico'],
    allergies: [],
    menstrualCycle: { regular: true, lastPeriod: '2026-06-01', cycleLength: 28 },
    pregnancies: 0,
    observations: '',
    profileCompleted: true,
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
    careLinkStatus: 'active',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-06-01T00:00:00.000Z',
  },
  careTeam: {
    id: 'doctor-1',
    name: 'Dra. Ana Torres',
    email: 'ana.torres@gemela.ai',
    roleLabel: 'Médico responsable',
  },
  healthDataConsent: true,
  healthDataConsentAt: '2026-06-01T00:00:00.000Z',
  healthDataConsentVersion: '1.0',
  wellnessLogs: [
    {
      id: 'log-1',
      recordedAt: '2026-07-01',
      sleepHours: 7,
      sleepQuality: 'good',
      wellbeingScore: 8,
      emotionalState: 'balanced',
      cycleDay: 10,
      cycleSymptoms: '',
      stressLevel: 4,
      notes: '',
      createdAt: '2026-07-01T00:00:00.000Z',
    },
  ],
  reports: [
    {
      id: 'report-1',
      summary: 'Análisis favorable.',
      healthScore: 82,
      createdAt: '2026-06-15T00:00:00.000Z',
    },
  ],
  exportedAt: '2026-07-04T12:00:00.000Z',
};

describe('record export service', () => {
  it('genera nombre de archivo sanitizado', () => {
    expect(buildRecordFilename(sampleRecord, 'pdf')).toContain('expediente-maria-garcia');
    expect(buildRecordFilename(sampleRecord, 'pdf')).toMatch(/\.pdf$/);
  });

  it('exporta json con perfil y reportes', () => {
    const buffer = buildRecordJson(sampleRecord);
    const parsed = JSON.parse(buffer.toString('utf8')) as ExportableMedicalRecord;

    expect(parsed.patient.fullName).toBe('María García');
    expect(parsed.patient.wellnessProfile.sleepHours).toBe(7);
    expect(parsed.wellnessLogs).toHaveLength(1);
    expect(parsed.reports).toHaveLength(1);
    expect(parsed.careTeam?.name).toBe('Dra. Ana Torres');
  });
});
