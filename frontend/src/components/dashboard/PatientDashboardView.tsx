import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/hooks/useI18n';
import {
  Activity,
  ArrowRight,
  Brain,
  CalendarClock,
  FileText,
  HeartPulse,
  MessageSquare,
  Sparkles,
  UserCircle,
} from 'lucide-react';
import { HealthScoreChart } from '@/components/charts/HealthScoreChart';
import { DashboardEmptyState } from '@/components/dashboard/DashboardEmptyState';
import { DashboardSectionHeader } from '@/components/dashboard/DashboardSectionHeader';
import { PatientActivityPanel } from '@/components/dashboard/PatientActivityPanel';
import { PatientMetricCard } from '@/components/dashboard/PatientMetricCard';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { ChartCardSkeleton, StatCardSkeleton } from '@/components/ui/Skeleton';
import {
  buildPatientDashboardStats,
  buildPatientHealthEvolution,
  buildPatientRecentActivity,
  filterUpcomingAppointments,
} from '@/lib/patient-dashboard';
import { getGreeting } from '@/lib/utils';
import { aiService } from '@/services/ai.service';
import {
  PATIENTS_CHANGED_EVENT,
  isPatientsChangedStorageEvent,
  patientsService,
} from '@/services/patients.service';
import { productivityService } from '@/services/productivity.service';
import { useAuthStore } from '@/stores/auth.store';
import type { AiReport, CalendarEvent, DigitalTwinSummary, Patient } from '@/types';

function riskVariant(level: Patient['riskLevel']) {
  return { low: 'success' as const, medium: 'warning' as const, high: 'danger' as const }[level];
}

function statusVariant(status: Patient['status']) {
  return { stable: 'success' as const, monitoring: 'info' as const, attention: 'warning' as const }[status];
}

function scoreVariant(score: number) {
  if (score >= 85) return 'success' as const;
  if (score >= 70) return 'warning' as const;
  return 'danger' as const;
}

const quickActionKeys = [
  { labelKey: 'dashboard.quickMyHealth' as const, path: '/my-health', icon: HeartPulse, descKey: 'dashboard.quickMyHealthDesc' as const },
  { labelKey: 'dashboard.quickTwin' as const, path: '/digital-twins', icon: UserCircle, descKey: 'dashboard.quickTwinDesc' as const },
  { labelKey: 'dashboard.quickReports' as const, path: '/reports', icon: FileText, descKey: 'dashboard.quickReportsDesc' as const },
  { labelKey: 'dashboard.quickMessages' as const, path: '/messages', icon: MessageSquare, descKey: 'dashboard.quickMessagesDesc' as const },
];

export function PatientDashboardView() {
  const user = useAuthStore((state) => state.user);
  const { t } = useI18n();
  const [profile, setProfile] = useState<Patient | null>(null);
  const [twinSummary, setTwinSummary] = useState<DigitalTwinSummary | null>(null);
  const [reports, setReports] = useState<AiReport[]>([]);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [appointments, setAppointments] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboardData = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setIsLoading(true);
    }
    setError(null);

    try {
      const [nextProfile, nextReports, conversations, calendarEvents] = await Promise.all([
        patientsService.getMyProfile(),
        aiService.listReports(),
        productivityService.listConversations(),
        productivityService.listEvents(),
      ]);

      const nextTwinSummary = await patientsService.getTwinSummary(nextProfile.id);

      setProfile(nextProfile);
      setTwinSummary(nextTwinSummary);
      setReports(nextReports);
      setUnreadMessages(conversations.reduce((sum, conversation) => sum + conversation.unread, 0));
      setAppointments(filterUpcomingAppointments(calendarEvents));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'No fue posible cargar tu resumen de salud.');
    } finally {
      if (showLoading) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const refreshDashboardData = () => {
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

  const stats = useMemo(() => {
    if (!profile) {
      return null;
    }

    return buildPatientDashboardStats(profile, reports, unreadMessages);
  }, [profile, reports, unreadMessages]);

  const healthEvolution = useMemo(() => {
    if (!twinSummary) {
      return [];
    }

    return buildPatientHealthEvolution(reports, twinSummary.evolution);
  }, [reports, twinSummary]);

  const recentActivities = useMemo(() => {
    if (!profile) {
      return [];
    }

    return buildPatientRecentActivity(profile, reports);
  }, [profile, reports]);

  const displayHealthScore = stats?.healthScore ?? twinSummary?.healthScore ?? null;
  const upcomingAppointment = appointments[0] ?? null;

  return (
    <>
      <section className="mb-5 flex flex-col gap-3 lg:mb-7 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text)] sm:text-2xl">
            {getGreeting()}, {user?.name?.split(' ')[0] ?? 'paciente'}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{t('dashboard.patientGreeting')}</p>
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
            <PatientMetricCard
              title="Puntuación de salud"
              value={displayHealthScore !== null ? `${displayHealthScore}/100` : '—'}
              subtitle={
                stats?.scoreDelta
                  ? `${stats.scoreDelta > 0 ? '+' : ''}${stats.scoreDelta} vs reporte anterior`
                  : stats?.latestReport
                    ? 'Según tu último reporte IA'
                    : 'Basada en tu gemela digital'
              }
              icon={Sparkles}
              iconColor="text-emerald-600"
              iconBg="bg-emerald-50"
            />
            <PatientMetricCard
              title="Reportes IA"
              value={stats?.reportsTotal ?? 0}
              subtitle={
                stats?.reportsThisMonth
                  ? `${stats.reportsThisMonth} nuevo${stats.reportsThisMonth === 1 ? '' : 's'} este mes`
                  : 'Sin reportes nuevos este mes'
              }
              icon={FileText}
              iconColor="text-blue-600"
              iconBg="bg-blue-50"
            />
            <PatientMetricCard
              title="Mensajes sin leer"
              value={stats?.unreadMessages ?? 0}
              subtitle={stats?.unreadMessages ? 'Revisa tu conversación médica' : 'Bandeja al día'}
              icon={MessageSquare}
              iconColor="text-violet-600"
              iconBg="bg-violet-50"
            />
            <PatientMetricCard
              title="Historial clínico"
              value={stats?.historyTotal ?? 0}
              subtitle={
                stats?.historyThisMonth
                  ? `${stats.historyThisMonth} entrada${stats.historyThisMonth === 1 ? '' : 's'} este mes`
                  : 'Registros en tu expediente'
              }
              icon={Brain}
              iconColor="text-amber-600"
              iconBg="bg-amber-50"
            />
          </>
        )}
      </section>

      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {quickActionKeys.map((action) => (
          <Link
            key={action.path}
            to={action.path}
            className="group rounded-[24px] border border-[var(--border)] bg-[var(--card-bg)] p-5 shadow-[var(--shadow-lg)] transition hover:border-primary-200 hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="rounded-2xl bg-primary-500/10 p-3 text-primary-600">
                <action.icon className="h-5 w-5" />
              </span>
              <ArrowRight className="h-4 w-4 text-[var(--text-muted)] transition group-hover:text-primary-500" />
            </div>
            <p className="mt-4 text-sm font-semibold text-[var(--text)]">{t(action.labelKey)}</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">{t(action.descKey)}</p>
          </Link>
        ))}
      </section>

      <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {isLoading ? (
          <>
            <ChartCardSkeleton />
            <ChartCardSkeleton />
          </>
        ) : (
          <>
            <Card padding="lg" className="h-full">
              <DashboardSectionHeader
                title={t('dashboard.healthEvolution')}
                subtitle={t('dashboard.healthEvolutionSub')}
                icon={Sparkles}
                countLabel={displayHealthScore !== null ? `${displayHealthScore}/100` : t('noData')}
              />
              {healthEvolution.length ? (
                <HealthScoreChart data={healthEvolution} />
              ) : (
                <DashboardEmptyState
                  title={t('dashboard.noEvolution')}
                  description={t('dashboard.noEvolutionDesc')}
                  icon={Sparkles}
                />
              )}
            </Card>

            <Card padding="lg" className="h-full">
              <DashboardSectionHeader
                title={t('dashboard.twinState')}
                subtitle={t('dashboard.twinStateSub')}
                icon={UserCircle}
                countLabel={twinSummary ? twinSummary.state : t('noData')}
              />
              {profile && twinSummary ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={riskVariant(profile.riskLevel)}>
                      {t('dashboard.risk')} {t(`risk.${profile.riskLevel}`)}
                    </Badge>
                    <Badge variant={statusVariant(profile.status)}>
                      {t(`patientStatus.${profile.status}`)}
                    </Badge>
                    {displayHealthScore !== null ? (
                      <Badge variant={scoreVariant(displayHealthScore)}>{displayHealthScore}/100</Badge>
                    ) : null}
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--text-muted)]">{twinSummary.state}</p>
                  {twinSummary.recommendations[0] ? (
                    <p className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-sm text-[var(--text-muted)]">
                      <span className="font-medium text-[var(--text)]">{t('dashboard.recommendation')} </span>
                      {twinSummary.recommendations[0]}
                    </p>
                  ) : null}
                  <Link
                    to="/digital-twins"
                    className="inline-flex items-center justify-center rounded-[var(--radius-button)] bg-primary-50 px-3 py-1.5 text-sm font-medium text-primary-700 transition hover:bg-primary-100"
                  >
                    {t('dashboard.viewTwin')}
                  </Link>
                </div>
              ) : (
                <DashboardEmptyState
                  title={t('dashboard.twinUnavailable')}
                  description={t('dashboard.twinUnavailableDesc')}
                  icon={UserCircle}
                />
              )}
            </Card>
          </>
        )}
      </section>

      <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <Card padding="lg" className="h-full">
          <DashboardSectionHeader
            title={t('dashboard.latestReport')}
            subtitle={t('dashboard.latestReportSub')}
            icon={FileText}
            countLabel={stats?.latestReport ? t('dashboard.available') : t('dashboard.pending')}
          />
          {isLoading ? (
            <div className="h-28 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />
          ) : stats?.latestReport ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={scoreVariant(stats.latestReport.healthScore)}>
                  {stats.latestReport.healthScore}/100
                </Badge>
                <span className="text-xs text-[var(--text-muted)]">
                  {new Date(stats.latestReport.createdAt).toLocaleDateString('es-ES')}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-[var(--text-muted)]">{stats.latestReport.summary}</p>
              <Link
                to="/reports"
                className="inline-flex items-center justify-center rounded-[var(--radius-button)] bg-primary-50 px-3 py-1.5 text-sm font-medium text-primary-700 transition hover:bg-primary-100"
              >
                {t('dashboard.viewReports')}
              </Link>
            </div>
          ) : (
            <DashboardEmptyState
              title={t('dashboard.noReports')}
              description={t('dashboard.noReportsDesc')}
              icon={FileText}
            />
          )}
        </Card>

        <Card padding="lg" className="h-full">
          <DashboardSectionHeader
            title={t('dashboard.upcomingAppointments')}
            subtitle={t('dashboard.upcomingAppointmentsSub')}
            icon={CalendarClock}
            countLabel={upcomingAppointment ? t('dashboard.scheduled') : t('dashboard.noAppointments')}
          />
          {isLoading ? (
            <div className="h-28 animate-pulse rounded-2xl bg-[var(--surface-muted)]" />
          ) : upcomingAppointment ? (
            <div className="space-y-4">
              <div>
                <p className="text-sm font-semibold text-[var(--text)]">{upcomingAppointment.title}</p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  {upcomingAppointment.date} · {upcomingAppointment.time}
                </p>
              </div>
              <p className="text-sm text-[var(--text-muted)]">{upcomingAppointment.location}</p>
              {upcomingAppointment.notes ? (
                <p className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-sm text-[var(--text-muted)]">
                  {upcomingAppointment.notes}
                </p>
              ) : null}
              <Link
                to="/calendar"
                className="inline-flex items-center justify-center rounded-[var(--radius-button)] bg-primary-50 px-3 py-1.5 text-sm font-medium text-primary-700 transition hover:bg-primary-100"
              >
                {t('dashboard.viewCalendar')}
              </Link>
            </div>
          ) : (
            <>
              <DashboardEmptyState
                title={t('dashboard.noAppointmentsTitle')}
                description={t('dashboard.noAppointmentsDesc')}
                icon={CalendarClock}
              />
              <Link
                to="/messages"
                className="mt-4 inline-flex items-center justify-center rounded-[var(--radius-button)] bg-primary-500/10 px-3 py-1.5 text-sm font-medium text-primary-600 transition hover:bg-primary-500/20 dark:text-primary-300"
              >
                {t('dashboard.goMessages')}
              </Link>
            </>
          )}
        </Card>
      </section>

      <Card className="mt-6" padding="lg">
        <DashboardSectionHeader
          title={t('dashboard.recentActivity')}
          subtitle={t('dashboard.recentActivitySub')}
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
          <PatientActivityPanel activities={recentActivities} />
        )}
      </Card>
    </>
  );
}
