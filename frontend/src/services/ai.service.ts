import { useAuthStore } from '@/stores/auth.store';
import type { AiReport, Patient } from '@/types';

const STORAGE_KEY = 'gemela-ai-reports-v1';
const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';

function loadLocalReports(): AiReport[] {
  if (typeof window === 'undefined') {
    return [];
  }

  const serialized = window.localStorage.getItem(STORAGE_KEY);

  if (!serialized) {
    return [];
  }

  try {
    return JSON.parse(serialized) as AiReport[];
  } catch {
    return [];
  }
}

function saveLocalReports(reports: AiReport[]): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
}

function calculateBmi(patient: Patient): number {
  return patient.bmi || Number((patient.weightKg / ((patient.heightCm / 100) ** 2)).toFixed(1));
}

function calculateHealthScore(patient: Patient): number {
  let score = 90;
  const bmi = calculateBmi(patient);

  if (bmi >= 30) score -= 18;
  else if (bmi >= 25) score -= 10;

  if (!patient.menstrualCycle.regular) score -= 6;
  if (patient.age >= 40) score -= 4;
  if (patient.medications.length >= 3) score -= 4;
  if (patient.allergies.length >= 2) score -= 3;

  return Math.max(50, Math.min(96, score));
}

function buildAnalysis(patient: Patient, provider: 'openai' | 'gemini'): AiReport {
  const bmi = calculateBmi(patient);
  const healthScore = calculateHealthScore(patient);
  const riskFactors = [
    bmi >= 30
      ? 'IMC elevado con foco en seguimiento preventivo.'
      : bmi >= 25
        ? 'IMC ligeramente por encima del rango ideal.'
        : 'IMC estable dentro de un rango saludable.',
    patient.menstrualCycle.regular
      ? 'Ciclo menstrual regular según el registro.'
      : 'Ciclo menstrual irregular para observación.',
    patient.age >= 40 ? 'Mayor de 40 años, priorizar controles preventivos.' : 'Sin factor etario crítico.',
  ];

  const recommendations = [
    'Mantener seguimiento preventivo y registrar cambios relevantes.',
    'Priorizar hidratación, descanso y actividad física moderada.',
    'Revisar IMC, presión arterial y ciclo menstrual en cada control.',
  ];

  if (bmi >= 25) {
    recommendations.push('Sostener alimentación balanceada y control del peso.');
  }

  if (!patient.menstrualCycle.regular) {
    recommendations.push('Registrar cambios del ciclo para revisión clínica.');
  }

  return {
    id: crypto.randomUUID(),
    patientId: patient.id,
    patientName: patient.fullName,
    summary:
      healthScore >= 85
        ? 'El análisis muestra una condición general favorable con énfasis preventivo.'
        : healthScore >= 70
          ? 'El análisis sugiere observación preventiva y ajustes de hábitos.'
          : 'El análisis identifica factores que ameritan seguimiento cercano.',
    riskFactors,
    recommendations,
    healthScore,
    disclaimer:
      'La IA solo brinda orientación informativa y preventiva. No sustituye la evaluación médica profesional.',
    provider,
    createdAt: new Date().toISOString(),
  };
}

export class AiService {
  async analyzePatient(patient: Patient): Promise<AiReport> {
    const token = useAuthStore.getState().token;

    if (token) {
      try {
        const response = await fetch(`${API_BASE_URL}/api/ai/analyze`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ patient }),
        });

        if (response.ok) {
          const payload = (await response.json()) as { data: AiReport };
          return payload.data;
        }
      } catch {
        // Fallback local when backend is unavailable.
      }
    }

    const report = buildAnalysis(patient, 'openai');
    const reports = await this.listLocalReports();
    const nextReports = [report, ...reports.filter((currentReport) => currentReport.patientId !== patient.id)];
    saveLocalReports(nextReports);
    return report;
  }

  async listReports(): Promise<AiReport[]> {
    const token = useAuthStore.getState().token;

    if (token) {
      try {
        const response = await fetch(`${API_BASE_URL}/api/reports`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const payload = (await response.json()) as { data: AiReport[] };
          return payload.data;
        }
      } catch {
        // Fallback local when backend is unavailable.
      }
    }

    return this.listLocalReports();
  }

  async getReport(reportId: string): Promise<AiReport | null> {
    const token = useAuthStore.getState().token;

    if (token) {
      try {
        const response = await fetch(`${API_BASE_URL}/api/reports/${reportId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const payload = (await response.json()) as { data: AiReport };
          return payload.data;
        }
      } catch {
        // Fallback local when backend is unavailable.
      }
    }

    return this.listLocalReports().then((reports) => reports.find((report) => report.id === reportId) ?? null);
  }

  private async listLocalReports(): Promise<AiReport[]> {
    return loadLocalReports().sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  }
}

export const aiService = new AiService();