import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Brain, RefreshCw, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
import { useI18n } from '@/hooks/useI18n';
import { usePageHeader } from '@/hooks/usePageHeader';
import { patientsService } from '@/services/patients.service';
import { aiService, type AiJob, type AiJobStage } from '@/services/ai.service';
import { showToast } from '@/stores/toast.store';
import type { AiReport, Patient } from '@/types';

function scoreVariant(score: number) {
  if (score >= 85) return 'success' as const;
  if (score >= 70) return 'warning' as const;
  return 'danger' as const;
}

export function ConsultationsPage() {
  const { t } = useI18n();
  usePageHeader({ title: t('page.consultations') });
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [reports, setReports] = useState<AiReport[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeJob, setActiveJob] = useState<AiJob | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [nextPatients, nextReports] = await Promise.all([
        patientsService.listPatients(),
        aiService.listReports(),
      ]);
      setPatients(nextPatients);
      setReports(nextReports);
      setSelectedPatientId((current) => current || nextPatients[0]?.id || '');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t('consultations.loadError'));
    }
  }, [t]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const selectedPatient = useMemo(
    () => patients.find((patient) => patient.id === selectedPatientId) ?? null,
    [patients, selectedPatientId],
  );

  const existingReport = useMemo(
    () => reports.find((report) => report.patientId === selectedPatientId) ?? null,
    [reports, selectedPatientId],
  );


  async function waitForJob(jobId: string): Promise<AiJob> {
    while (true) {
      const job = await aiService.getAnalysisJob(jobId);
      setActiveJob(job);

      if (job.status === 'completed' || job.status === 'failed') {
        return job;
      }

      await new Promise((resolve) => window.setTimeout(resolve, 1000));
    }
  }

  async function runAnalysisJob(mode: 'analyze' | 'regenerate') {
    if (!selectedPatient) return;

    setIsGenerating(true);
    setError(null);
    setActiveJob(null);

    try {
      const job = await aiService.createAnalysisJob(selectedPatient.id, mode);
      setActiveJob(job);
      const finishedJob = await waitForJob(job.id);

      if (finishedJob.status === 'failed') {
        throw new Error(finishedJob.errorMessage ?? t('consultations.analyzeError'));
      }

      const nextReports = await aiService.listReports();
      setReports(nextReports);
      showToast(
        mode === 'analyze' ? t('consultations.jobCompleted') : t('consultations.jobRegenerated'),
        'success',
      );
    } catch (analyzeError) {
      setError(
        analyzeError instanceof Error
          ? analyzeError.message
          : mode === 'analyze'
            ? t('consultations.analyzeError')
            : t('consultations.regenerateError'),
      );
    } finally {
      setIsGenerating(false);
      setActiveJob(null);
    }
  }

  async function handleAnalyze() {
    if (!selectedPatient || existingReport) return;
    await runAnalysisJob('analyze');
  }

  async function handleRegenerate() {
    if (!selectedPatient || !existingReport) return;
    await runAnalysisJob('regenerate');
  }

  function getJobStageLabel(stage: AiJobStage): string {
    return t(`consultations.jobStage.${stage}` as Parameters<typeof t>[0]);
  }

  const activeReport = existingReport;

  return (
    <>
      <PageErrorBanner error={error} onRetry={() => void loadData()} />

      <div className="grid h-[calc(100vh-7rem)] grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <Card padding="sm" className="flex flex-col overflow-hidden">
          <CardHeader title={t('consultations.patients')} className="mb-2" />
          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {patients.map((patient) => {
              const hasReport = reports.some((report) => report.patientId === patient.id);
              return (
                <button
                  key={patient.id}
                  type="button"
                  onClick={() => setSelectedPatientId(patient.id)}
                  className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    selectedPatientId === patient.id
                      ? 'border-primary-500/50 bg-primary-500/10'
                      : 'border-[var(--border)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <p className="text-sm font-medium text-[var(--text)]">{patient.fullName}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {patient.age} {t('patients.years')} · {t('patients.bmiLabel')} {patient.bmi.toFixed(1)}
                    {hasReport ? ` · ${t('consultations.reportReady')}` : ''}
                  </p>
                </button>
              );
            })}
          </div>
        </Card>

        <Card padding="lg" className="flex flex-col overflow-hidden">
          {selectedPatient ? (
            <>
              <CardHeader
                title={selectedPatient.fullName}
                action={
                  activeReport ? (
                    <Badge variant={scoreVariant(activeReport.healthScore)}>
                      {activeReport.healthScore}/100
                    </Badge>
                  ) : undefined
                }
              />

              <div className="mb-4 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl border border-[var(--border)] p-2">
                  <p className="text-[var(--text-muted)]">{t('consultations.pressure')}</p>
                  <p className="mt-1 font-medium text-[var(--text)]">{selectedPatient.bloodPressure}</p>
                </div>
                <div className="rounded-xl border border-[var(--border)] p-2">
                  <p className="text-[var(--text-muted)]">{t('consultations.cycle')}</p>
                  <p className="mt-1 font-medium text-[var(--text)]">
                    {selectedPatient.menstrualCycle.regular ? t('wellness.menstrualRegular') : t('wellness.menstrualIrregular')}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border)] p-2">
                  <p className="text-[var(--text-muted)]">{t('patients.bmiLabel')}</p>
                  <p className="mt-1 font-medium text-[var(--text)]">{selectedPatient.bmi.toFixed(1)}</p>
                </div>
              </div>

              {!activeReport ? (
                <div className="space-y-3">
                  <Button onClick={() => void handleAnalyze()} isLoading={isGenerating} className="w-fit">
                    <Sparkles className="h-4 w-4" />
                    {t('consultations.generate')}
                  </Button>
                  {activeJob ? (
                    <div className="max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-4">
                      <div className="mb-2 flex items-center justify-between text-xs text-[var(--text-muted)]">
                        <span>{getJobStageLabel(activeJob.stage)}</span>
                        <span>{activeJob.progress}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[var(--border)]">
                        <div
                          className="h-full rounded-full bg-primary-500 transition-all duration-500"
                          style={{ width: `${activeJob.progress}%` }}
                        />
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="mb-4 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button onClick={() => void handleRegenerate()} isLoading={isGenerating} variant="secondary">
                      <RefreshCw className="h-4 w-4" />
                      {t('consultations.regenerate')}
                    </Button>
                  <Link to="/reports" className="text-sm font-medium text-primary-400 hover:text-primary-300">
                    {t('consultations.viewReports')}
                  </Link>
                  {activeReport.versionCount ? (
                    <span className="text-xs text-[var(--text-muted)]">
                      {activeReport.versionCount} {t('consultations.archivedVersions')}
                    </span>
                  ) : null}
                  </div>
                  {activeJob ? (
                    <div className="max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-4">
                      <div className="mb-2 flex items-center justify-between text-xs text-[var(--text-muted)]">
                        <span>{getJobStageLabel(activeJob.stage)}</span>
                        <span>{activeJob.progress}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[var(--border)]">
                        <div
                          className="h-full rounded-full bg-primary-500 transition-all duration-500"
                          style={{ width: `${activeJob.progress}%` }}
                        />
                      </div>
                    </div>
                  ) : null}
                </div>
              )}

              {activeReport && (
                <div className="mt-2 flex-1 space-y-3 overflow-y-auto pr-1">
                  <p className="text-sm text-[var(--text-muted)]">{activeReport.summary}</p>
                  <div>
                    <p className="mb-2 text-sm font-medium text-[var(--text)]">{t('consultations.riskFactors')}</p>
                    <div className="space-y-1.5">
                      {activeReport.riskFactors.map((risk) => (
                        <div key={risk} className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm text-[var(--text-muted)]">
                          {risk}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="mb-2 text-sm font-medium text-[var(--text)]">{t('reports.recommendations')}</p>
                    <div className="space-y-1.5">
                      {activeReport.recommendations.map((item) => (
                        <div key={item} className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm text-[var(--text-muted)]">
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-amber-600">{t('reports.legalNotice')}</p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">{activeReport.disclaimer}</p>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-sm text-[var(--text-muted)]">
              <Brain className="mr-2 h-4 w-4" />
              {t('consultations.selectPatient')}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
