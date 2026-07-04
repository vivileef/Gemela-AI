import { apiFetch, ApiError } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
import type { AiReport, Patient } from '@/types';

export class AiServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiServiceError';
  }
}

function getAuthToken(): string | null {
  return useAuthStore.getState().token;
}

function mapApiError(error: unknown, fallback: string): never {
  if (error instanceof ApiError) {
    throw new AiServiceError(error.message);
  }

  if (error instanceof Error) {
    throw new AiServiceError(error.message);
  }

  throw new AiServiceError(fallback);
}

export class AiService {
  async analyzePatient(patient: Patient): Promise<AiReport> {
    const token = getAuthToken();

    if (!token) {
      throw new AiServiceError('Debes iniciar sesión para generar un análisis IA.');
    }

    try {
      return await apiFetch<AiReport>('/api/ai/analyze', {
        method: 'POST',
        token,
        body: { patientId: patient.id },
      });
    } catch (error) {
      mapApiError(error, 'No fue posible generar el análisis IA.');
    }
  }

  async listReports(): Promise<AiReport[]> {
    const token = getAuthToken();

    if (!token) {
      return [];
    }

    try {
      return await apiFetch<AiReport[]>('/api/reports', { token });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        throw new AiServiceError('Tu sesión expiró. Vuelve a iniciar sesión.');
      }

      mapApiError(error, 'No fue posible cargar los reportes IA.');
    }
  }

  async getReport(reportId: string): Promise<AiReport | null> {
    const token = getAuthToken();

    if (!token) {
      return null;
    }

    try {
      return await apiFetch<AiReport>(`/api/reports/${reportId}`, { token });
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        return null;
      }

      mapApiError(error, 'No fue posible cargar el reporte IA.');
    }
  }
}

export const aiService = new AiService();
