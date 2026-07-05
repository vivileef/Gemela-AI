import { describe, expect, it } from 'vitest';
import {
  buildWellnessLogRecommendations,
  buildWellnessLogRiskFactors,
  buildWellnessLogTrendSummary,
  calculateWellnessLogScoreAdjustment,
  mapWellnessLogsToTrendPoints,
} from '../lib/wellness-insights';

const sampleLogs = mapWellnessLogsToTrendPoints([
  { recordedAt: '2026-06-20', sleepHours: 7.5, sleepQuality: 'good', wellbeingScore: 8, emotionalState: 'balanced', stressLevel: 4, cycleDay: 3, cycleSymptoms: '' },
  { recordedAt: '2026-06-21', sleepHours: 6.5, sleepQuality: 'fair', wellbeingScore: 6, emotionalState: 'low', stressLevel: 6, cycleDay: 4, cycleSymptoms: 'fatiga' },
  { recordedAt: '2026-06-22', sleepHours: 5.5, sleepQuality: 'poor', wellbeingScore: 5, emotionalState: 'low', stressLevel: 7, cycleDay: 5, cycleSymptoms: 'cólicos' },
  { recordedAt: '2026-06-23', sleepHours: 7, sleepQuality: 'good', wellbeingScore: 7, emotionalState: 'balanced', stressLevel: 5, cycleDay: 6, cycleSymptoms: '' },
  { recordedAt: '2026-06-24', sleepHours: 7.8, sleepQuality: 'good', wellbeingScore: 8, emotionalState: 'balanced', stressLevel: 4, cycleDay: 7, cycleSymptoms: '' },
  { recordedAt: '2026-06-25', sleepHours: 7.2, sleepQuality: 'good', wellbeingScore: 7, emotionalState: 'balanced', stressLevel: 5, cycleDay: 8, cycleSymptoms: '' },
  { recordedAt: '2026-06-26', sleepHours: 6.8, sleepQuality: 'fair', wellbeingScore: 6, emotionalState: 'low', stressLevel: 6, cycleDay: 9, cycleSymptoms: 'hinchazón' },
  { recordedAt: '2026-06-27', sleepHours: 7.6, sleepQuality: 'good', wellbeingScore: 8, emotionalState: 'balanced', stressLevel: 4, cycleDay: 10, cycleSymptoms: '' },
]);

describe('wellness log trends', () => {
  it('resume promedios y tendencias', () => {
    const summary = buildWellnessLogTrendSummary(sampleLogs);

    expect(summary[0]).toContain('8 días');
    expect(summary.some((line) => line.includes('Promedio de sueño'))).toBe(true);
    expect(summary.some((line) => line.includes('Promedio de bienestar'))).toBe(true);
  });

  it('penaliza sueño y bienestar bajos recientes', () => {
    const adjustment = calculateWellnessLogScoreAdjustment(sampleLogs);
    expect(adjustment).toBeLessThan(0);
  });

  it('genera factores y recomendaciones de tendencia', () => {
    const risks = buildWellnessLogRiskFactors(sampleLogs);
    const recommendations = buildWellnessLogRecommendations(sampleLogs);

    expect(risks.length).toBeGreaterThan(0);
    expect(recommendations.length).toBeGreaterThan(0);
  });
});
