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
});
