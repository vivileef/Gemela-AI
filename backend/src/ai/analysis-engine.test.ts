import { describe, expect, it } from 'vitest';
import { buildAnalysis } from './analysis-engine';
import type { PatientAiInput } from '../dto/ai.dto';

const samplePatient: PatientAiInput = {
  id: '11111111-1111-1111-1111-111111111111',
  fullName: 'María Test',
  age: 35,
  weightKg: 68,
  heightCm: 164,
  bmi: 25.3,
  bloodPressure: '118/76 mmHg',
  medicalHistorySummary: 'Seguimiento preventivo anual.',
  medications: ['Vitamina D'],
  allergies: [],
  menstrualCycle: {
    regular: true,
    lastPeriod: '2026-06-01',
    cycleLength: 28,
  },
  pregnancies: 1,
  observations: 'Sin alertas.',
  wellnessProfile: {
    sleepHours: 7.5,
    sleepQuality: 'good',
    wellbeingScore: 8,
    emotionalState: 'balanced',
    hormonalHealth: 'Ciclo regular',
    preventionPlan: 'Control anual',
    biomarkers: [],
  },
};

describe('buildAnalysis', () => {
  it('genera un análisis con score acotado y disclaimer', () => {
    const result = buildAnalysis(samplePatient, 'openai');

    expect(result.provider).toBe('openai');
    expect(result.healthScore).toBeGreaterThanOrEqual(50);
    expect(result.healthScore).toBeLessThanOrEqual(96);
    expect(result.riskFactors.length).toBeGreaterThan(0);
    expect(result.recommendations.length).toBeGreaterThan(0);
    expect(result.disclaimer).toContain('No sustituye');
  });

  it('penaliza IMC elevado en el score', () => {
    const highBmiPatient: PatientAiInput = {
      ...samplePatient,
      weightKg: 95,
      heightCm: 160,
      bmi: 37.1,
    };

    const baseline = buildAnalysis(samplePatient, 'openai');
    const highBmi = buildAnalysis(highBmiPatient, 'openai');

    expect(highBmi.healthScore).toBeLessThan(baseline.healthScore);
  });

  it('incorpora bienestar en factores de riesgo y penaliza sueño deficiente', () => {
    const baseline = buildAnalysis(samplePatient, 'openai');
    const poorWellness: PatientAiInput = {
      ...samplePatient,
      wellnessProfile: {
        sleepHours: 5,
        sleepQuality: 'poor',
        wellbeingScore: 4,
        emotionalState: 'low',
        hormonalHealth: '',
        preventionPlan: '',
        biomarkers: [],
      },
    };

    const result = buildAnalysis(poorWellness, 'gemini');

    expect(result.riskFactors.some((factor) => factor.includes('Sueño'))).toBe(true);
    expect(result.recommendations.some((item) => item.includes('sueño'))).toBe(true);
    expect(result.healthScore).toBeLessThan(baseline.healthScore);
  });

  it('incorpora tendencia del historial diario de bienestar', () => {
    const baseline = buildAnalysis(samplePatient, 'openai');
    const withDecliningLogs: PatientAiInput = {
      ...samplePatient,
      wellnessLogs: [
        { recordedAt: '2026-06-20', sleepHours: 7, sleepQuality: 'good', wellbeingScore: 8, emotionalState: 'balanced', stressLevel: 4, cycleDay: 3, cycleSymptoms: '' },
        { recordedAt: '2026-06-21', sleepHours: 6, sleepQuality: 'fair', wellbeingScore: 6, emotionalState: 'low', stressLevel: 6, cycleDay: 4, cycleSymptoms: 'fatiga' },
        { recordedAt: '2026-06-22', sleepHours: 5, sleepQuality: 'poor', wellbeingScore: 5, emotionalState: 'low', stressLevel: 7, cycleDay: 5, cycleSymptoms: 'cólicos' },
        { recordedAt: '2026-06-23', sleepHours: 5.5, sleepQuality: 'poor', wellbeingScore: 5, emotionalState: 'low', stressLevel: 7, cycleDay: 6, cycleSymptoms: '' },
        { recordedAt: '2026-06-24', sleepHours: 6, sleepQuality: 'fair', wellbeingScore: 6, emotionalState: 'low', stressLevel: 6, cycleDay: 7, cycleSymptoms: '' },
        { recordedAt: '2026-06-25', sleepHours: 5, sleepQuality: 'poor', wellbeingScore: 4, emotionalState: 'low', stressLevel: 8, cycleDay: 8, cycleSymptoms: 'hinchazón' },
        { recordedAt: '2026-06-26', sleepHours: 5.5, sleepQuality: 'poor', wellbeingScore: 5, emotionalState: 'low', stressLevel: 7, cycleDay: 9, cycleSymptoms: '' },
      ],
    };

    const result = buildAnalysis(withDecliningLogs, 'openai');

    expect(result.riskFactors.some((factor) => factor.includes('Tendencia reciente'))).toBe(true);
    expect(result.healthScore).toBeLessThan(baseline.healthScore);
  });
});
