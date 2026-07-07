export interface DashboardStatBlock {
  total: number;
  change: number;
}

export interface ClinicalDashboardSummaryDto {
  stats: {
    patients: DashboardStatBlock;
    risks: DashboardStatBlock;
    consultations: DashboardStatBlock;
    reports: DashboardStatBlock;
  };
  patientEvolution: Array<{
    month: string;
    patients: number;
  }>;
  riskSummary: Array<{
    name: string;
    value: number;
    color: string;
  }>;
  recentActivity: Array<{
    id: string;
    patientName: string;
    activity: string;
    date: string;
    status: 'completed' | 'pending' | 'in_progress';
  }>;
}
