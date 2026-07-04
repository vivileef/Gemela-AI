import type { PatientAiInput } from '../dto/ai.dto';

const DISCLAIMER =
  'La IA ofrece una lectura informativa y preventiva. No sustituye la evaluación ni el criterio de un profesional de salud.';

export function buildPatientPrompt(patient: PatientAiInput): string {
  return [
    'Eres un asistente clínico preventivo para salud femenina.',
    'Analiza los datos del paciente y responde SOLO con JSON válido, sin markdown.',
    'Formato exacto:',
    '{"summary":"string","riskFactors":["string"],"recommendations":["string"],"healthScore":number}',
    'healthScore debe ser un entero entre 50 y 96.',
    'Usa español claro, tono profesional y enfoque preventivo. No diagnostiques.',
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
  ].join('\n');
}

export { DISCLAIMER };
