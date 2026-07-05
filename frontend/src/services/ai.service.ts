import { apiFetch, ApiError } from '@/lib/api';
import { getAuthToken, mapServiceError } from '@/services/service.utils';
import type { AiReport, Patient } from '@/types';

export class AiServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiServiceError';
  }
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
      mapServiceError(error, 'No fue posible generar el análisis IA.', AiServiceError);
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

      mapServiceError(error, 'No fue posible cargar los reportes IA.', AiServiceError);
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

      mapServiceError(error, 'No fue posible cargar el reporte IA.', AiServiceError);
    }
  }

  async deleteReport(reportId: string): Promise<void> {
    const token = getAuthToken();

    if (!token) {
      throw new AiServiceError('Debes iniciar sesión para eliminar reportes.');
    }

    try {
      await apiFetch<void>(`/api/reports/${reportId}`, {
        method: 'DELETE',
        token,
      });
    } catch (error) {
      mapServiceError(error, 'No fue posible eliminar el reporte.', AiServiceError);
    }
  }
}

export const aiService = new AiService();
