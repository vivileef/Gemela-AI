import { describe, expect, it } from 'vitest';
import {
  buildPatientDashboardStats,
  buildPatientHealthEvolution,
  buildPatientRecentActivity,
  filterUpcomingAppointments,
} from './patient-dashboard';
import type { AiReport, Patient } from '@/types';
import { DEFAULT_WELLNESS_PROFILE } from '@/types';

const basePatient: Patient = {
  id: 'patient-1',
  fullName: 'María García',
  age: 32,
  weightKg: 65,
  heightCm: 165,
  bmi: 23.9,
  bloodPressure: '118/76 mmHg',
  medicalHistorySummary: 'Sin antecedentes relevantes.',
  medications: [],
  allergies: [],
  menstrualCycle: { regular: true, lastPeriod: '2026-06-01', cycleLength: 28 },
  pregnancies: 0,
  observations: '',
  profileCompleted: true,
  riskLevel: 'low',
  status: 'stable',
  history: [
    {
      id: 'history-1',
      date: '2026-06-15',
      category: 'consulta',
      title: 'Control',
      notes: 'Control rutinario',
    },
  ],
  wellnessProfile: DEFAULT_WELLNESS_PROFILE,
  createdAt: '2026-01-10T10:00:00.000Z',
  updatedAt: '2026-06-20T10:00:00.000Z',
};

const reports: AiReport[] = [
  {
    id: 'report-1',
    patientId: 'patient-1',
    patientName: 'María García',
    summary: 'Primer análisis',
    riskFactors: [],
    recommendations: [],
    disclaimer: 'Informativo',
    healthScore: 72,
    provider: 'openai',
    createdAt: '2026-05-01T10:00:00.000Z',
  },
  {
    id: 'report-2',
    patientId: 'patient-1',
    patientName: 'María García',
    summary: 'Segundo análisis',
    riskFactors: [],
    recommendations: [],
    disclaimer: 'Informativo',
    healthScore: 78,
    provider: 'openai',
    createdAt: '2026-06-01T10:00:00.000Z',
  },
];

describe('patient dashboard helpers', () => {
  it('construye evolución desde reportes IA', () => {
    const evolution = buildPatientHealthEvolution(reports, [
      { month: 'Ene', score: 80 },
      { month: 'Feb', score: 82 },
    ]);

    expect(evolution).toHaveLength(2);
    expect(evolution[1].score).toBe(78);
  });

  it('resume métricas del paciente', () => {
    const stats = buildPatientDashboardStats(basePatient, reports, 3);

    expect(stats.healthScore).toBe(78);
    expect(stats.scoreDelta).toBe(6);
    expect(stats.reportsTotal).toBe(2);
    expect(stats.unreadMessages).toBe(3);
    expect(stats.historyTotal).toBe(1);
  });

  it('arma actividad reciente personal', () => {
    const activities = buildPatientRecentActivity(basePatient, reports);

    expect(activities.length).toBeGreaterThan(0);
    expect(activities.some((activity) => activity.activity.includes('reporte'))).toBe(true);
    expect(activities.every((activity) => !('patientName' in activity))).toBe(true);
  });

  it('devuelve solo citas futuras no realizadas', () => {
    const events = filterUpcomingAppointments([
      { date: '2026-07-10', time: '10:00', status: 'programada' },
      { date: '2026-06-01', time: '09:00', status: 'realizada' },
      { date: '2026-07-15', time: '11:00', status: 'pendiente' },
    ]);

    expect(events).toHaveLength(2);
    expect(events[0].date).toBe('2026-07-10');
    expect(events[1].date).toBe('2026-07-15');
  });
});
