import type { AiReport, Patient, PatientRiskLevel, PatientStatus, TwinEvolutionPoint } from '@/types';

export interface PatientRecentActivity {
  id: string;
  activity: string;
  date: string;
  status: 'completed' | 'pending' | 'in_progress';
}

function parseDashboardDate(dateValue: string): Date {
  const [datePart] = dateValue.split('T');
  const [year, month, day] = datePart.split('-').map(Number);

  if (year && month && day) {
    return new Date(year, month - 1, day);
  }

  return new Date(dateValue);
}

function isSameMonth(dateValue: string, comparisonDate: Date): boolean {
  const parsedDate = parseDashboardDate(dateValue);
  return (
    parsedDate.getMonth() === comparisonDate.getMonth() &&
    parsedDate.getFullYear() === comparisonDate.getFullYear()
  );
}

function formatMonthLabel(dateValue: string): string {
  const label = parseDashboardDate(dateValue).toLocaleDateString('es-ES', { month: 'short' });
  return label.charAt(0).toUpperCase() + label.slice(1, 3);
}

function historyActivityLabel(category: Patient['history'][number]['category']): string {
  return {
    consulta: 'Consulta registrada',
    laboratorio: 'Resultado de laboratorio',
    tratamiento: 'Tratamiento registrado',
    observacion: 'Observación en tu historial',
  }[category];
}

export function riskLabel(level: PatientRiskLevel): string {
  return { low: 'Bajo', medium: 'Moderado', high: 'Alto' }[level];
}

export function statusLabel(status: PatientStatus): string {
  return { stable: 'Estable', monitoring: 'En monitoreo', attention: 'Requiere atención' }[status];
}

export function buildPatientHealthEvolution(
  reports: AiReport[],
  twinEvolution: TwinEvolutionPoint[],
): TwinEvolutionPoint[] {
  if (reports.length > 0) {
    return [...reports]
      .sort((left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime())
      .slice(-6)
      .map((report) => ({
        month: formatMonthLabel(report.createdAt),
        score: report.healthScore,
      }));
  }

  return twinEvolution;
}

export function buildPatientRecentActivity(profile: Patient, reports: AiReport[]): PatientRecentActivity[] {
  const historyEvents: PatientRecentActivity[] = profile.history.map((entry) => ({
    id: `history-${entry.id}`,
    activity: historyActivityLabel(entry.category),
    date: entry.date,
    status: 'completed',
  }));

  const reportEvents: PatientRecentActivity[] = reports.map((report) => ({
    id: `report-${report.id}`,
    activity: 'Nuevo reporte IA disponible',
    date: report.createdAt,
    status: 'completed',
  }));

  const profileEvents: PatientRecentActivity[] = [];

  if (profile.updatedAt !== profile.createdAt) {
    profileEvents.push({
      id: `profile-updated-${profile.id}`,
      activity: 'Actualizaste tu perfil clínico',
      date: profile.updatedAt,
      status: 'in_progress',
    });
  }

  return [...historyEvents, ...reportEvents, ...profileEvents]
    .sort((left, right) => new Date(right.date).getTime() - new Date(left.date).getTime())
    .slice(0, 8);
}

function parseEventDateTime(date: string, time: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  const [hours, minutes] = time.split(':').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1, hours ?? 0, minutes ?? 0);
}

export function filterUpcomingAppointments<T extends { date: string; time: string; status: string }>(
  events: T[],
): T[] {
  const now = new Date();

  return events
    .filter((event) => event.status !== 'realizada')
    .filter((event) => parseEventDateTime(event.date, event.time) >= now)
    .sort(
      (left, right) =>
        parseEventDateTime(left.date, left.time).getTime() -
        parseEventDateTime(right.date, right.time).getTime(),
    );
}

export function buildPatientDashboardStats(profile: Patient, reports: AiReport[], unreadMessages: number) {
  const now = new Date();
  const sortedReports = [...reports].sort(
    (left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
  );
  const latestReport = sortedReports[0] ?? null;
  const previousReport = sortedReports[1] ?? null;
  const healthScore = latestReport?.healthScore ?? null;
  const scoreDelta =
    latestReport && previousReport ? latestReport.healthScore - previousReport.healthScore : 0;
  const reportsThisMonth = reports.filter((report) => isSameMonth(report.createdAt, now)).length;
  const historyThisMonth = profile.history.filter((entry) => isSameMonth(entry.date, now)).length;

  return {
    healthScore,
    scoreDelta,
    reportsTotal: reports.length,
    reportsThisMonth,
    unreadMessages,
    historyTotal: profile.history.length,
    historyThisMonth,
    latestReport,
  };
}
