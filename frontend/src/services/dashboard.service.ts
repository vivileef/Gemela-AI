import { apiFetch } from '@/lib/api';
import { readCache, writeCache } from '@/lib/request-cache';
import { getAuthToken, mapServiceError } from '@/services/service.utils';
import type {
  DashboardStats,
  PatientEvolutionPoint,
  RecentActivity,
  RiskSummaryItem,
} from '@/types';

export class DashboardServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DashboardServiceError';
  }
}

export interface ClinicalDashboardSummary {
  stats: DashboardStats;
  patientEvolution: PatientEvolutionPoint[];
  riskSummary: RiskSummaryItem[];
  recentActivity: RecentActivity[];
}

class DashboardService {
  async getClinicalSummary(): Promise<ClinicalDashboardSummary> {
    const token = getAuthToken();

    if (!token) {
      throw new DashboardServiceError('Debes iniciar sesión para ver el dashboard.');
    }

    const cacheKey = 'dashboard:clinical-summary';
    const cached = readCache<ClinicalDashboardSummary>(cacheKey);

    if (cached) {
      return cached;
    }

    try {
      const summary = await apiFetch<ClinicalDashboardSummary>('/api/dashboard/summary', { token });
      writeCache(cacheKey, summary, 30_000);
      return summary;
    } catch (error) {
      mapServiceError(error, 'No fue posible cargar el dashboard.', DashboardServiceError);
    }
  }
}

export const dashboardService = new DashboardService();
