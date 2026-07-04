import { describe, expect, it } from 'vitest';
import { parseLlmAnalysis } from './llm-response';
import type { PatientAiInput } from '../dto/ai.dto';

const samplePatient: PatientAiInput = {
  fullName: 'Laura Test',
  age: 40,
  weightKg: 70,
  heightCm: 165,
  bloodPressure: '120/80 mmHg',
  medicalHistorySummary: 'Control metabólico.',
  medications: [],
  allergies: [],
  menstrualCycle: {
    regular: false,
    lastPeriod: '2026-05-10',
    cycleLength: 32,
  },
  pregnancies: 0,
  observations: '',
};

describe('parseLlmAnalysis', () => {
  it('parsea JSON válido del LLM', () => {
    const content = JSON.stringify({
      summary: 'Seguimiento preventivo recomendado.',
      riskFactors: ['Ciclo irregular'],
      recommendations: ['Registrar síntomas'],
      healthScore: 78,
    });

    const result = parseLlmAnalysis(content, samplePatient, 'gemini');

    expect(result.summary).toContain('preventivo');
    expect(result.riskFactors).toEqual(['Ciclo irregular']);
    expect(result.recommendations).toEqual(['Registrar síntomas']);
    expect(result.healthScore).toBe(78);
    expect(result.provider).toBe('gemini');
  });

  it('usa fallback cuando el JSON es inválido', () => {
    const result = parseLlmAnalysis('respuesta no json', samplePatient, 'openai');

    expect(result.provider).toBe('openai');
    expect(result.riskFactors.length).toBeGreaterThan(0);
    expect(result.healthScore).toBeGreaterThanOrEqual(50);
  });
});
