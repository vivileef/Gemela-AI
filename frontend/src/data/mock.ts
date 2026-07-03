import type {
  DashboardStats,
  PatientEvolutionPoint,
  RecentActivity,
  RiskSummaryItem,
  User,
} from '@/types';

export const MOCK_USERS: User[] = [
  {
    id: '1',
    email: 'ana.torres@gemela.ai',
    name: 'Dra. Ana Torres',
    role: 'medico',
    roles: ['medico'],
  },
  {
    id: '2',
    email: 'maria.garcia@gemela.ai',
    name: 'María José García',
    role: 'paciente',
    roles: ['paciente'],
  },
  {
    id: '3',
    email: 'admin@gemela.ai',
    name: 'Administrador',
    role: 'admin',
    roles: ['admin'],
  },
];

export const MOCK_PASSWORDS: Record<string, string> = {
  'ana.torres@gemela.ai': 'demo1234',
  'maria.garcia@gemela.ai': 'paciente1234',
  'admin@gemela.ai': 'admin1234',
};

export const DASHBOARD_STATS: DashboardStats = {
  patients: { total: 128, change: 12 },
  risks: { total: 36, change: 8 },
  consultations: { total: 248, change: 34 },
  reports: { total: 156, change: 20 },
};

export const RISK_SUMMARY: RiskSummaryItem[] = [
  { name: 'Bajo', value: 52, color: '#22C55E' },
  { name: 'Moderado', value: 28, color: '#F59E0B' },
  { name: 'Alto', value: 20, color: '#EF4444' },
];

export const PATIENT_EVOLUTION: PatientEvolutionPoint[] = [
  { month: 'Ene', patients: 85 },
  { month: 'Feb', patients: 92 },
  { month: 'Mar', patients: 98 },
  { month: 'Abr', patients: 105 },
  { month: 'May', patients: 115 },
  { month: 'Jun', patients: 128 },
];

export const RECENT_ACTIVITIES: RecentActivity[] = [
  {
    id: '1',
    patientName: 'María José García',
    activity: 'Análisis IA completado',
    date: '2026-06-28',
    status: 'completed',
  },
  {
    id: '2',
    patientName: 'Laura Martínez',
    activity: 'Nueva consulta registrada',
    date: '2026-06-27',
    status: 'completed',
  },
  {
    id: '3',
    patientName: 'Carmen Ruiz',
    activity: 'Reporte generado',
    date: '2026-06-27',
    status: 'completed',
  },
  {
    id: '4',
    patientName: 'Elena Vargas',
    activity: 'Gemela digital actualizada',
    date: '2026-06-26',
    status: 'in_progress',
  },
  {
    id: '5',
    patientName: 'Sofía Herrera',
    activity: 'Análisis IA en proceso',
    date: '2026-06-26',
    status: 'pending',
  },
];
