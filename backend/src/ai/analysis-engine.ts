import type { AiAnalysisResultDto, PatientAiInput } from '../dto/ai.dto';
import {
  buildWellnessRecommendations,
  buildWellnessRiskFactors,
  buildWellnessLogRecommendations,
  buildWellnessLogRiskFactors,
  calculateWellnessScoreAdjustment,
  calculateWellnessLogScoreAdjustment,
  mapWellnessLogsToTrendPoints,
  normalizeWellnessProfile,
} from '../lib/wellness-insights';

function calculateBmi(patient: PatientAiInput): number {
  const providedBmi = patient.bmi;

  if (typeof providedBmi === 'number') {
    return providedBmi;
  }

  const heightMeters = patient.heightCm / 100;
  return Number((patient.weightKg / (heightMeters * heightMeters)).toFixed(1));
}

function calculateHealthScore(patient: PatientAiInput, bmi: number): number {
  let score = 90;
  const wellness = normalizeWellnessProfile(patient.wellnessProfile);
  const logTrends = mapWellnessLogsToTrendPoints(patient.wellnessLogs ?? []);

  if (bmi >= 30) score -= 18;
  else if (bmi >= 25) score -= 10;

  if (!patient.menstrualCycle.regular) score -= 6;
  if (patient.age >= 40) score -= 4;
  if (patient.medications.length >= 3) score -= 4;
  if (patient.allergies.length >= 2) score -= 3;
  if (patient.pregnancies >= 2) score -= 2;

  score += calculateWellnessScoreAdjustment(wellness);
  score += calculateWellnessLogScoreAdjustment(logTrends);

  return Math.max(50, Math.min(96, score));
}

export function buildAnalysis(
  patient: PatientAiInput,
  provider: AiAnalysisResultDto['provider'],
): AiAnalysisResultDto {
  const bmi = calculateBmi(patient);
  const wellness = normalizeWellnessProfile(patient.wellnessProfile);
  const logTrends = mapWellnessLogsToTrendPoints(patient.wellnessLogs ?? []);
  const healthScore = calculateHealthScore(patient, bmi);
  const riskFactors = [
    bmi >= 30
      ? 'IMC en rango de obesidad, conveniente reforzar seguimiento preventivo.'
      : bmi >= 25
        ? 'IMC por encima del rango ideal, recomendable monitoreo.'
        : 'IMC dentro de un rango estable.',
    patient.menstrualCycle.regular
      ? 'Ciclo menstrual regular según los datos aportados.'
      : 'Ciclo menstrual irregular, amerita observación clínica.',
    patient.age >= 40
      ? 'Edad mayor de 40 años, reforzar controles preventivos.'
      : 'Sin factor de edad relevante en este análisis.',
    ...buildWellnessRiskFactors(wellness),
    ...buildWellnessLogRiskFactors(logTrends),
  ];

  const recommendations = [
    'Mantener controles periódicos y registrar cambios relevantes de síntomas.',
    'Sostener hábitos de descanso, hidratación y actividad física moderada.',
    'Revisar presión arterial, IMC y ciclo menstrual en cada control preventivo.',
    ...buildWellnessRecommendations(wellness),
    ...buildWellnessLogRecommendations(logTrends),
  ];

  if (bmi >= 25) {
    recommendations.push('Priorizar alimentación balanceada y seguimiento del peso corporal.');
  }

  if (!patient.menstrualCycle.regular) {
    recommendations.push('Documentar variaciones del ciclo para su revisión profesional.');
  }

  if (patient.medications.length > 0) {
    recommendations.push('Verificar adherencia y efectos de los medicamentos actuales.');
  }

  return {
    summary:
      healthScore >= 85
        ? 'El panorama general luce favorable con foco en prevención y seguimiento periódico.'
        : healthScore >= 70
          ? 'Se observan factores que justifican seguimiento preventivo y ajustes de hábitos.'
          : 'Se identifican factores de atención preventiva que requieren observación cercana.',
    riskFactors,
    recommendations,
    healthScore,
    disclaimer:
      'La IA ofrece una lectura informativa y preventiva. No sustituye la evaluación ni el criterio de un profesional de salud.',
    provider,
  };
}