import { useCallback, useEffect, useMemo, useState } from 'react';
import { Heart, HeartPulse, ShieldAlert, Sparkles, TrendingUp, UserCircle } from 'lucide-react';
import { useI18n } from '@/hooks/useI18n';
import { usePageHeader } from '@/hooks/usePageHeader';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { EvolutionChart } from '@/components/charts/EvolutionChart';
import { DigitalTwinView } from '@/components/digital-twin';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
import { PatientCareCard } from '@/components/patient/PatientCareCard';
import { PatientCareLayout } from '@/components/patient/PatientCareLayout';
import { PatientEmptyState } from '@/components/patient/PatientEmptyState';
import { SegmentTabs } from '@/components/ui/SegmentTabs';
import { Skeleton, StatCardSkeleton } from '@/components/ui/Skeleton';
import { patientsService } from '@/services/patients.service';
import { useAuthStore } from '@/stores/auth.store';
import type { DigitalTwinSummary, Patient } from '@/types';

const riskVariantMap = {
  low: 'success' as const,
  medium: 'warning' as const,
  high: 'danger' as const,
};

export function DigitalTwinsPage() {
  const { t } = useI18n();
  const user = useAuthStore((state) => state.user);
  const isPatient = user?.role === 'paciente';
  usePageHeader({ title: t('page.digitalTwins') });
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [summary, setSummary] = useState<DigitalTwinSummary | null>(null);
  const [isLoadingPatients, setIsLoadingPatients] = useState(true);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<'twin' | 'evolution' | 'insights'>('twin');

  const loadPatients = useCallback(async () => {
    setIsLoadingPatients(true);
    setError(null);

    try {
      const data = await patientsService.listPatients();
      setPatients(data);
      setSelectedPatientId((current) => current || data[0]?.id || '');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'No fue posible cargar las pacientes.');
    } finally {
      setIsLoadingPatients(false);
    }
  }, []);

  const loadSummary = useCallback(async (patientId: string) => {
    setIsLoadingSummary(true);
    setSummaryError(null);

    try {
      const patientSummary = await patientsService.getTwinSummary(patientId);
      setSummary(patientSummary);
    } catch (loadError) {
      setSummary(null);
      setSummaryError(
        loadError instanceof Error ? loadError.message : t('twins.loadSummaryError'),
      );
    } finally {
      setIsLoadingSummary(false);
    }
  }, [t]);

  useEffect(() => {
    void loadPatients();
  }, [loadPatients]);

  useEffect(() => {
    if (!selectedPatientId) {
      setSummary(null);
      setSummaryError(null);
      return;
    }

    void loadSummary(selectedPatientId);
  }, [selectedPatientId, loadSummary]);

  const selectedPatient = useMemo(
    () => patients.find((patient) => patient.id === selectedPatientId) ?? null,
    [patients, selectedPatientId],
  );

  const overview = useMemo(() => {
    const total = patients.length;
    const monitored = patients.filter((patient) => patient.status !== 'stable').length;
    const alertCount = patients.filter((patient) => patient.riskLevel === 'high').length;
    const averageScore =
      total === 0
        ? 0
        : Math.round(
            patients.reduce((sum, patient) => sum + (patient.riskLevel === 'high' ? 60 : patient.riskLevel === 'medium' ? 76 : 88), 0) /
              total,
          );

    return { total, monitored, alertCount, averageScore };
  }, [patients]);

  if (isPatient) {
    return (
      <PatientCareLayout
        hero={{
          subtitle: t('patientCare.twinSubtitle'),
          careMessage: t('patientCare.twinCare'),
        }}
      >
        <PageErrorBanner error={error} onRetry={() => void loadPatients()} />
        {summaryError && (
          <PageErrorBanner error={summaryError} onRetry={() => void loadSummary(selectedPatientId)} />
        )}

        <PatientCareCard
          title={t('patientCare.twinSupportTitle')}
          description={t('patientCare.twinSupportDesc')}
          icon={Heart}
          tone="warm"
        />

        {isLoadingPatients ? (
          <Card padding="lg">
            <Skeleton className="mb-4 h-6 w-48" />
            <Skeleton className="h-[520px] w-full rounded-3xl" />
          </Card>
        ) : selectedPatient ? (
          <div className="patient-care-fade-in space-y-4">
            <SegmentTabs
              tabs={[
                { id: 'twin', label: t('tabs.twin') },
                { id: 'evolution', label: t('tabs.evolution') },
                { id: 'insights', label: t('tabs.insights') },
              ]}
              activeId={detailTab}
              onChange={(id) => setDetailTab(id as typeof detailTab)}
            />

            {detailTab === 'twin' &&
              (isLoadingSummary ? (
                <Card padding="lg">
                  <Skeleton className="mb-4 h-6 w-48" />
                  <Skeleton className="h-[520px] w-full rounded-3xl" />
                </Card>
              ) : (
                <DigitalTwinView patient={selectedPatient} summary={summary} />
              ))}

            {detailTab === 'evolution' && summary && (
              <Card padding="lg" className="patient-metric-card">
                <CardHeader title={t('twins.evolutionTitle')} subtitle={t('twins.evolutionSub')} />
                <div className="rounded-3xl border border-[var(--patient-border)] p-4">
                  <EvolutionChart
                    data={summary.evolution.map((point) => ({
                      month: point.month,
                      patients: point.score,
                    }))}
                  />
                </div>
              </Card>
            )}

            {detailTab === 'insights' && summary && (
              <>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <Card padding="lg" className="patient-metric-card">
                    <CardHeader title={t('twins.risks')} subtitle={t('twins.risksSub')} />
                    <ul className="space-y-3 text-sm text-[var(--text-muted)]">
                      {summary.risks.map((risk) => (
                        <li key={risk} className="rounded-2xl bg-[var(--patient-chip-bg)] px-4 py-3">
                          {risk}
                        </li>
                      ))}
                    </ul>
                  </Card>

                  <Card padding="lg" className="patient-metric-card">
                    <CardHeader title={t('twins.recommendations')} subtitle={t('twins.recommendationsSub')} />
                    <ul className="space-y-3 text-sm text-[var(--text-muted)]">
                      {summary.recommendations.map((recommendation) => (
                        <li key={recommendation} className="rounded-2xl bg-[var(--patient-chip-bg)] px-4 py-3">
                          {recommendation}
                        </li>
                      ))}
                    </ul>
                  </Card>
                </div>

                <p className="rounded-2xl border border-[var(--patient-border)] bg-[var(--patient-chip-bg)] px-4 py-3 text-sm text-[var(--text-muted)]">
                  {summary.warning}
                </p>
              </>
            )}

            {detailTab !== 'twin' && !summary && !isLoadingSummary && (
              <PatientEmptyState
                title={t('patientCare.twinLoadingTitle')}
                description={t('patientCare.twinLoadingDesc')}
                icon={UserCircle}
              />
            )}
          </div>
        ) : (
          <PatientEmptyState
            title={t('patientCare.twinEmptyTitle')}
            description={t('patientCare.twinEmptyDesc')}
            icon={UserCircle}
            actionLabel={t('patientCare.twinEmptyAction')}
            actionTo="/my-health"
          />
        )}
      </PatientCareLayout>
    );
  }

  return (
    <>
      <PageErrorBanner error={error} onRetry={() => void loadPatients()} />
      {summaryError && <PageErrorBanner error={summaryError} onRetry={() => void loadSummary(selectedPatientId)} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isLoadingPatients ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[var(--text-muted)]">{t('twins.active')}</p>
                  <p className="mt-1 text-2xl font-semibold text-[var(--text)]">{overview.total}</p>
                </div>
                <Sparkles className="h-5 w-5 text-primary-600" />
              </div>
            </Card>
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[var(--text-muted)]">{t('twins.monitoring')}</p>
                  <p className="mt-1 text-2xl font-semibold text-[var(--text)]">{overview.monitored}</p>
                </div>
                <HeartPulse className="h-5 w-5 text-emerald-600" />
              </div>
            </Card>
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[var(--text-muted)]">{t('twins.alerts')}</p>
                  <p className="mt-1 text-2xl font-semibold text-[var(--text)]">{overview.alertCount}</p>
                </div>
                <ShieldAlert className="h-5 w-5 text-amber-600" />
              </div>
            </Card>
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[var(--text-muted)]">{t('twins.avgScore')}</p>
                  <p className="mt-1 text-2xl font-semibold text-[var(--text)]">{overview.averageScore}</p>
                </div>
                <TrendingUp className="h-5 w-5 text-blue-600" />
              </div>
            </Card>
          </>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
        <Card padding="lg" className="h-fit">
          <CardHeader title={t('twins.patientsList')} subtitle={t('twins.patientsListSub')} />

          <div className="space-y-3">
            {isLoadingPatients ? (
              Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-20 w-full rounded-2xl" />
              ))
            ) : patients.length ? (
              patients.map((patient) => (
                <button
                  key={patient.id}
                  type="button"
                  onClick={() => setSelectedPatientId(patient.id)}
                  className={`w-full rounded-2xl border px-4 py-3 text-left transition-colors ${
                    selectedPatientId === patient.id
                      ? 'border-primary-500/50 bg-primary-500/10'
                      : 'border-[var(--border)] bg-[var(--card-bg)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-[var(--text)]">{patient.fullName}</p>
                      <p className="mt-0.5 text-sm text-[var(--text-muted)]">
                        IMC {patient.bmi.toFixed(1)} · {patient.age} {t('patients.years')}
                      </p>
                    </div>
                    <Badge variant={riskVariantMap[patient.riskLevel]}>{t(`risk.${patient.riskLevel}`)}</Badge>
                  </div>
                </button>
              ))
            ) : (
              <p className="text-sm text-[var(--text-muted)]">{t('twins.noPatients')}</p>
            )}
          </div>
        </Card>

        <div className="space-y-4">
          {isLoadingPatients ? (
            <Card padding="lg">
              <Skeleton className="mb-4 h-6 w-56" />
              <Skeleton className="h-[420px] w-full rounded-3xl" />
            </Card>
          ) : selectedPatient ? (
            <>
              <SegmentTabs
                tabs={[
                  { id: 'twin', label: t('tabs.twin') },
                  { id: 'evolution', label: t('tabs.evolution') },
                  { id: 'insights', label: t('tabs.insights') },
                ]}
                activeId={detailTab}
                onChange={(id) => setDetailTab(id as typeof detailTab)}
              />

              {detailTab === 'twin' && (
                isLoadingSummary ? (
                  <Card padding="lg">
                    <Skeleton className="mb-4 h-6 w-48" />
                    <Skeleton className="h-[520px] w-full rounded-3xl" />
                  </Card>
                ) : (
                  <DigitalTwinView patient={selectedPatient} summary={summary} />
                )
              )}

              {detailTab === 'evolution' && summary && (
                <Card padding="lg">
                  <CardHeader title={t('twins.evolutionTitle')} subtitle={t('twins.evolutionSub')} />
                  <div className="rounded-3xl border border-[var(--border)] p-4">
                    <EvolutionChart
                      data={summary.evolution.map((point) => ({
                        month: point.month,
                        patients: point.score,
                      }))}
                    />
                  </div>
                </Card>
              )}

              {detailTab === 'insights' && summary && (
                <>
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Card padding="lg">
                      <CardHeader title={t('twins.risks')} subtitle={t('twins.risksSub')} />
                      <ul className="space-y-3 text-sm text-[var(--text-muted)]">
                        {summary.risks.map((risk) => (
                          <li key={risk} className="rounded-2xl bg-[var(--surface-muted)] px-4 py-3">
                            {risk}
                          </li>
                        ))}
                      </ul>
                    </Card>

                    <Card padding="lg">
                      <CardHeader title={t('twins.recommendations')} subtitle={t('twins.recommendationsSub')} />
                      <ul className="space-y-3 text-sm text-[var(--text-muted)]">
                        {summary.recommendations.map((recommendation) => (
                          <li key={recommendation} className="rounded-2xl bg-[var(--surface-muted)] px-4 py-3">
                            {recommendation}
                          </li>
                        ))}
                      </ul>
                    </Card>
                  </div>

                  <p className="rounded-2xl border border-[var(--badge-warning-text)]/30 bg-[var(--badge-warning-bg)] px-4 py-3 text-sm text-[var(--badge-warning-text)]">
                    {summary.warning}
                  </p>
                </>
              )}

              {detailTab !== 'twin' && !summary && !isLoadingSummary && (
                <Card padding="lg">
                  <CardHeader title={t('noData')} subtitle={t('twins.noSelectionSub')} />
                </Card>
              )}
            </>
          ) : (
            <Card padding="lg">
              <CardHeader title={t('noData')} subtitle={t('twins.noSelectionSub')} />
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
