import type { PatientAiInput } from '../dto/ai.dto';
import { normalizeWellnessProfile, formatWellnessForPrompt, formatWellnessLogsForPrompt, mapWellnessLogsToTrendPoints } from '../lib/wellness-insights';

const DISCLAIMER =
  'La IA ofrece una lectura informativa y preventiva. No sustituye la evaluación ni el criterio de un profesional de salud.';

export function buildPatientPrompt(patient: PatientAiInput): string {
  const wellness = normalizeWellnessProfile(patient.wellnessProfile);

  return [
    'Eres un asistente clínico preventivo para salud femenina.',
    'Analiza los datos del paciente y responde SOLO con JSON válido, sin markdown.',
    'Formato exacto:',
    '{"summary":"string","riskFactors":["string"],"recommendations":["string"],"healthScore":number}',
    'healthScore debe ser un entero entre 50 y 96.',
    'Usa español claro, tono profesional y enfoque preventivo. No diagnostiques.',
    'Incorpora sueño, bienestar emocional, salud hormonal, biomarcadores y tendencias del historial diario en tu análisis.',
    '',
    `Paciente: ${patient.fullName}`,
    `Edad: ${patient.age}`,
    `Peso: ${patient.weightKg} kg`,
    `Altura: ${patient.heightCm} cm`,
    `IMC: ${patient.bmi ?? 'no indicado'}`,
    `Presión arterial: ${patient.bloodPressure}`,
    `Resumen clínico: ${patient.medicalHistorySummary}`,
    `Medicamentos: ${patient.medications.join(', ') || 'Ninguno'}`,
    `Alergias: ${patient.allergies.join(', ') || 'Ninguna'}`,
    `Ciclo regular: ${patient.menstrualCycle.regular ? 'Sí' : 'No'}`,
    `Último periodo: ${patient.menstrualCycle.lastPeriod}`,
    `Duración ciclo: ${patient.menstrualCycle.cycleLength} días`,
    `Embarazos: ${patient.pregnancies}`,
    `Observaciones: ${patient.observations || 'Sin observaciones'}`,
    '',
    'Bienestar integral:',
    ...formatWellnessForPrompt(wellness).map((line) => `- ${line}`),
    '',
    ...formatWellnessLogsForPrompt(mapWellnessLogsToTrendPoints(patient.wellnessLogs ?? [])).map((line) => (line.startsWith('-') ? line : `- ${line}`)),
  ].join('\n');
}

export { DISCLAIMER };
