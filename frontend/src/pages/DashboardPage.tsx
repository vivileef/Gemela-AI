import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Brain,
  CalendarClock,
  FileText,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { DonutChart, DonutLegend } from '@/components/charts/DonutChart';
import { EvolutionChart } from '@/components/charts/EvolutionChart';
import { Card } from '@/components/ui/Card';
import { DashboardEmptyState } from '@/components/dashboard/DashboardEmptyState';
import { DashboardSectionHeader } from '@/components/dashboard/DashboardSectionHeader';
import { PatientDashboardView } from '@/components/dashboard/PatientDashboardView';
import { RecentActivityPanel } from '@/components/dashboard/RecentActivityPanel';
import { ChartCardSkeleton, StatCardSkeleton } from '@/components/ui/Skeleton';
import { StatCard } from '@/components/ui/StatCard';
import { invalidateCache } from '@/lib/request-cache';
import { dashboardService } from '@/services/dashboard.service';
import { aiService } from '@/services/ai.service';
import {
  PATIENTS_CHANGED_EVENT,
  isPatientsChangedStorageEvent,
} from '@/services/patients.service';
import { useAuthStore } from '@/stores/auth.store';
import { useI18n } from '@/hooks/useI18n';
import { usePageHeader } from '@/hooks/usePageHeader';
import type { AiReport, Patient, PatientEvolutionPoint, RecentActivity, RiskSummaryItem } from '@/types';

function getMonthKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}`;
}

function buildPatientEvolution(patients: Patient[]): PatientEvolutionPoint[] {
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, index) => {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    return {
      key: getMonthKey(monthDate),
      label: monthDate.toLocaleDateString('es-ES', { month: 'short' }),
      endDate: new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0, 23, 59, 59, 999),
    };
  });

  return months.map((month) => ({
    month: month.label.charAt(0).toUpperCase() + month.label.slice(1, 3),
    patients: patients.filter((patient) => parseDashboardDate(patient.createdAt) <= month.endDate).length,
  }));
}

function buildRiskSummary(patients: Patient[]): RiskSummaryItem[] {
  const low = patients.filter((patient) => patient.riskLevel === 'low').length;
  const medium = patients.filter((patient) => patient.riskLevel === 'medium').length;
  const high = patients.filter((patient) => patient.riskLevel === 'high').length;
  const total = Math.max(patients.length, 1);

  return [
    { name: 'Bajo', value: Math.round((low / total) * 100), color: '#22C55E' },
    { name: 'Moderado', value: Math.round((medium / total) * 100), color: '#F59E0B' },
    { name: 'Alto', value: Math.round((high / total) * 100), color: '#EF4444' },
  ];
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

function historyActivityLabel(category: Patient['history'][number]['category']): string {
  return {
    consulta: 'Consulta registrada',
    laboratorio: 'Laboratorio registrado',
    tratamiento: 'Tratamiento registrado',
    observacion: 'Observacion registrada',
  }[category];
}

function buildRecentActivity(patients: Patient[], reports: AiReport[]): RecentActivity[] {
  const patientEvents: RecentActivity[] = patients.flatMap((patient) => {
    const createdEvent: RecentActivity = {
      id: `patient-created-${patient.id}`,
      patientName: patient.fullName,
      activity: 'Paciente registrado',
      date: patient.createdAt,
      status: 'completed',
    };

    if (patient.updatedAt !== patient.createdAt) {
      return [
        createdEvent,
        {
          id: `patient-updated-${patient.id}`,
          patientName: patient.fullName,
          activity: 'Ficha de paciente actualizada',
          date: patient.updatedAt,
          status: 'in_progress',
        },
      ];
    }

    return [createdEvent];
  });

  const historyEvents: RecentActivity[] = patients.flatMap((patient) =>
    patient.history.map((entry) => ({
      id: `history-${entry.id}`,
      patientName: patient.fullName,
      activity: historyActivityLabel(entry.category),
      date: entry.date,
      status: 'completed',
    })),
  );

  const reportEvents: RecentActivity[] = reports.map((report) => ({
    id: `report-${report.id}`,
    patientName: report.patientName,
    activity: 'Reporte IA generado',
    date: report.createdAt,
    status: 'completed',
  }));

  return [...patientEvents, ...historyEvents, ...reportEvents]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 8);
}

export function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const { t } = useI18n();
  const isClinicalUser = user?.role === 'admin' || user?.role === 'medico';
  const [patients, setPatients] = useState<Patient[]>([]);
  const [reports, setReports] = useState<AiReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [clinicalSummary, setClinicalSummary] = useState<Awaited<ReturnType<typeof dashboardService.getClinicalSummary>> | null>(null);

  usePageHeader({ title: isClinicalUser ? t('page.dashboard') : t('page.mySummary') });

  const loadDashboardData = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setIsLoading(true);
    }
    setError(null);

    try {
      if (isClinicalUser) {
        const summary = await dashboardService.getClinicalSummary();
        setClinicalSummary(summary);
        setPatients([]);
        setReports([]);
      } else {
        const nextReports = await aiService.listReports();
        setPatients([]);
        setReports(nextReports);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'No fue posible cargar el dashboard operativo.');
    } finally {
      if (showLoading) {
        setIsLoading(false);
      }
    }
  }, [isClinicalUser]);

  useEffect(() => {
    const refreshDashboardData = () => {
      invalidateCache('dashboard:');
      void loadDashboardData(false);
    };

    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') {
        refreshDashboardData();
      }
    };

    const refreshFromStorage = (event: StorageEvent) => {
      if (isPatientsChangedStorageEvent(event)) {
        refreshDashboardData();
      }
    };

    void loadDashboardData();

    window.addEventListener(PATIENTS_CHANGED_EVENT, refreshDashboardData);
    window.addEventListener('focus', refreshDashboardData);
    window.addEventListener('storage', refreshFromStorage);
    document.addEventListener('visibilitychange', refreshWhenVisible);

    return () => {
      window.removeEventListener(PATIENTS_CHANGED_EVENT, refreshDashboardData);
      window.removeEventListener('focus', refreshDashboardData);
      window.removeEventListener('storage', refreshFromStorage);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [loadDashboardData]);

  const fallbackStats = useMemo(() => {
    const now = new Date();
    const activePatients = patients.filter((patient) => (patient.careLinkStatus ?? 'active') === 'active');
    const newPatientsThisMonth = activePatients.filter((patient) => isSameMonth(patient.createdAt, now)).length;
    const highOrMediumRisks = activePatients.filter((patient) => patient.riskLevel !== 'low');
    const risksChangedThisMonth = highOrMediumRisks.filter((patient) => isSameMonth(patient.updatedAt, now)).length;
    const consultations = activePatients.flatMap((patient) =>
      patient.history.filter((entry) => entry.category === 'consulta'),
    );
    const consultationsThisMonth = consultations.filter((entry) => isSameMonth(entry.date, now)).length;
    const reportsThisMonth = reports.filter((report) => isSameMonth(report.createdAt, now)).length;

    return {
      patients: { total: activePatients.length, change: newPatientsThisMonth },
      risks: { total: highOrMediumRisks.length, change: risksChangedThisMonth },
      consultations: { total: consultations.length, change: consultationsThisMonth },
      reports: { total: reports.length, change: reportsThisMonth },
    };
  }, [patients, reports]);

  const fallbackPatientEvolution = useMemo(() => buildPatientEvolution(patients), [patients]);
  const fallbackRiskSummary = useMemo(() => buildRiskSummary(patients), [patients]);
  const fallbackRecentActivities = useMemo(() => buildRecentActivity(patients, reports), [patients, reports]);

  const stats = clinicalSummary?.stats ?? fallbackStats;
  const patientEvolution = clinicalSummary?.patientEvolution ?? fallbackPatientEvolution;
  const riskSummary = clinicalSummary?.riskSummary ?? fallbackRiskSummary;
  const recentActivities = clinicalSummary?.recentActivity ?? fallbackRecentActivities;
  const hasClinicalPatients = stats.patients.total > 0;

  if (!isClinicalUser) {
    return <PatientDashboardView />;
  }

  return (
    <>
      <section className="mb-5 flex flex-col gap-3 lg:mb-7 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text)] sm:text-2xl">
            {t('dashboard.operationalTitle')}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{t('dashboard.operationalSubtitle')}</p>
        </div>

        <span className="inline-flex h-fit items-center gap-2 self-start rounded-full border border-[var(--border)] bg-[var(--card-bg)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] sm:text-sm">
          <CalendarClock className="h-4 w-4 text-[var(--text-muted)]" />
          {isLoading ? t('updating') : t('dataUpdated')}
        </span>
      </section>

      {error && (
        <div className="mb-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isLoading ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <StatCard
              title={t('dashboard.patientsRegistered')}
              value={stats.patients.total}
              change={stats.patients.change}
              icon={Users}
            />
            <StatCard
              title={t('dashboard.risksDetected')}
              value={stats.risks.total}
              change={stats.risks.change}
              icon={AlertTriangle}
              iconColor="text-amber-600"
              iconBg="bg-amber-50"
            />
            <StatCard
              title={t('dashboard.consultationsDone')}
              value={stats.consultations.total}
              change={stats.consultations.change}
              icon={Brain}
              iconColor="text-blue-600"
              iconBg="bg-blue-50"
            />
            <StatCard
              title={t('dashboard.reportsGenerated')}
              value={stats.reports.total}
              change={stats.reports.change}
              icon={FileText}
              iconColor="text-emerald-600"
              iconBg="bg-emerald-50"
            />
          </>
        )}
      </section>

      <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        {isLoading ? (
          <>
            <ChartCardSkeleton />
            <ChartCardSkeleton />
          </>
        ) : (
          <>
            <Card padding="lg" className="h-full">
              <DashboardSectionHeader
                title={t('dashboard.risksDetected')}
                subtitle={t('dashboard.riskDistributionSub')}
                icon={ShieldAlert}
                countLabel={`${stats.risks.total}`}
              />
              {hasClinicalPatients ? (
                <>
                  <DonutChart data={riskSummary} />
                  <DonutLegend data={riskSummary} />
                </>
              ) : (
                <DashboardEmptyState
                  title={t('dashboard.noPatientsRegistered')}
                  description={t('dashboard.noPatientsRegisteredDesc')}
                  icon={ShieldAlert}
                />
              )}
            </Card>

            <Card padding="lg" className="h-full">
              <DashboardSectionHeader
                title={t('dashboard.patientsRegistered')}
                subtitle={t('dashboard.patientEvolutionSub')}
                icon={Users}
                countLabel={`${stats.patients.total}`}
              />
              {hasClinicalPatients ? (
                <EvolutionChart data={patientEvolution} />
              ) : (
                <DashboardEmptyState
                  title={t('dashboard.noEvolutionYet')}
                  description={t('dashboard.noEvolutionYetDesc')}
                  icon={Users}
                />
              )}
            </Card>
          </>
        )}
      </section>

      <Card className="mt-6" padding="lg">
        <DashboardSectionHeader
          title={t('dashboard.recentActivityClinical')}
          subtitle={t('dashboard.recentActivitySystemSub')}
          icon={Activity}
          countLabel={`${recentActivities.length} ${t('dashboard.events')}`}
        />
        {isLoading ? (
          <div className="space-y-3">
            <div className="h-18 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />
            <div className="h-18 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />
            <div className="h-18 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />
          </div>
        ) : (
          <RecentActivityPanel activities={recentActivities} />
        )}
      </Card>
    </>
  );
}
