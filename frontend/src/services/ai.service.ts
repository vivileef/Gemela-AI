import { apiFetch, ApiError } from '@/lib/api';
import { getAuthToken, mapServiceError } from '@/services/service.utils';
import type { AiReport, AiReportVersion, Patient } from '@/types';

export type AiJobMode = 'analyze' | 'regenerate';
export type AiJobStatus = 'queued' | 'running' | 'completed' | 'failed';
export type AiJobStage =
  | 'queued'
  | 'loading_patient'
  | 'analyzing'
  | 'saving_report'
  | 'completed'
  | 'failed';

export interface AiJob {
  id: string;
  patientId: string;
  mode: AiJobMode;
  status: AiJobStatus;
  progress: number;
  stage: AiJobStage;
  reportId: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

const API_BASE_URL = import.meta.env.VITE_API_URL ?? '';

export type ServerExportFormat = 'pdf' | 'xlsx' | 'docx';

export class AiServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiServiceError';
  }
}

function parseFilename(contentDisposition: string | null, fallback: string): string {
  if (!contentDisposition) {
    return fallback;
  }

  const match = /filename="([^"]+)"/i.exec(contentDisposition);
  return match?.[1] ?? fallback;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

async function downloadBinary(
  path: string,
  fallbackFilename: string,
  errorMessage: string,
): Promise<void> {
  const token = getAuthToken();

  if (!token) {
    throw new AiServiceError('Debes iniciar sesión para descargar reportes.');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { message?: string } | null;
    const message = payload?.message ?? errorMessage;
    throw new ApiError(message, response.status, payload);
  }

  const blob = await response.blob();
  const filename = parseFilename(response.headers.get('Content-Disposition'), fallbackFilename);
  triggerBlobDownload(blob, filename);
}

export class AiService {
  async createAnalysisJob(patientId: string, mode: AiJobMode = 'analyze'): Promise<AiJob> {
    const token = getAuthToken();

    if (!token) {
      throw new AiServiceError('Debes iniciar sesión para generar un análisis IA.');
    }

    try {
      return await apiFetch<AiJob>('/api/ai/jobs', {
        method: 'POST',
        token,
        body: { patientId, mode },
      });
    } catch (error) {
      mapServiceError(error, 'No fue posible iniciar el análisis IA.', AiServiceError);
    }
  }

  async getAnalysisJob(jobId: string): Promise<AiJob> {
    const token = getAuthToken();

    if (!token) {
      throw new AiServiceError('Debes iniciar sesión para consultar el progreso del análisis.');
    }

    try {
      return await apiFetch<AiJob>(`/api/ai/jobs/${jobId}`, { token });
    } catch (error) {
      mapServiceError(error, 'No fue posible consultar el progreso del análisis IA.', AiServiceError);
    }
  }

  async regeneratePatient(patient: Patient): Promise<AiReport> {
    const token = getAuthToken();

    if (!token) {
      throw new AiServiceError('Debes iniciar sesión para regenerar un análisis IA.');
    }

    try {
      return await apiFetch<AiReport>('/api/ai/regenerate', {
        method: 'POST',
        token,
        body: { patientId: patient.id },
      });
    } catch (error) {
      mapServiceError(error, 'No fue posible regenerar el análisis IA.', AiServiceError);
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

  async listReportVersions(reportId: string): Promise<AiReportVersion[]> {
    const token = getAuthToken();

    if (!token) {
      return [];
    }

    try {
      return await apiFetch<AiReportVersion[]>(`/api/reports/${reportId}/versions`, { token });
    } catch (error) {
      mapServiceError(error, 'No fue posible cargar el historial de versiones.', AiServiceError);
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

  async downloadReportExport(
    reportId: string,
    format: ServerExportFormat,
    versionId?: string,
  ): Promise<void> {
    const params = new URLSearchParams({ format });
    if (versionId) {
      params.set('versionId', versionId);
    }

    try {
      await downloadBinary(
        `/api/reports/${reportId}/export?${params.toString()}`,
        `reporte.${format}`,
        'No fue posible exportar el reporte.',
      );
    } catch (error) {
      mapServiceError(error, 'No fue posible exportar el reporte.', AiServiceError);
    }
  }

  async downloadAllReportsExport(): Promise<void> {
    try {
      await downloadBinary(
        '/api/reports/export?format=xlsx',
        'reportes-gemelaai.xlsx',
        'No fue posible exportar los reportes.',
      );
    } catch (error) {
      mapServiceError(error, 'No fue posible exportar los reportes.', AiServiceError);
    }
  }
}

export const aiService = new AiService();
