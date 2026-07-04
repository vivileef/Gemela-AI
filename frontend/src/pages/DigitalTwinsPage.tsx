import { useEffect, useMemo, useState } from 'react';
import { HeartPulse, ShieldAlert, Sparkles, TrendingUp } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { EvolutionChart } from '@/components/charts/EvolutionChart';
import { DigitalTwinView } from '@/components/digital-twin';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
import { Skeleton, StatCardSkeleton } from '@/components/ui/Skeleton';
import { patientsService } from '@/services/patients.service';
import type { DigitalTwinSummary, Patient } from '@/types';

const riskVariantMap = {
  low: 'success' as const,
  medium: 'warning' as const,
  high: 'danger' as const,
};

export function DigitalTwinsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [summary, setSummary] = useState<DigitalTwinSummary | null>(null);
  const [isLoadingPatients, setIsLoadingPatients] = useState(true);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  useEffect(() => {
    void loadPatients();
  }, []);

  useEffect(() => {
    if (!selectedPatientId) {
      setSummary(null);
      setSummaryError(null);
      return;
    }

    void loadSummary(selectedPatientId);
  }, [selectedPatientId]);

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

  async function loadPatients() {
    setIsLoadingPatients(true);
    setError(null);

    try {
      const data = await patientsService.listPatients();
      setPatients(data);

      if (!selectedPatientId && data[0]) {
        setSelectedPatientId(data[0].id);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'No fue posible cargar las pacientes.');
    } finally {
      setIsLoadingPatients(false);
    }
  }

  async function loadSummary(patientId: string) {
    setIsLoadingSummary(true);
    setSummaryError(null);

    try {
      const patientSummary = await patientsService.getTwinSummary(patientId);
      setSummary(patientSummary);
    } catch (loadError) {
      setSummary(null);
      setSummaryError(loadError instanceof Error ? loadError.message : 'No fue posible cargar la gemela digital.');
    } finally {
      setIsLoadingSummary(false);
    }
  }

  return (
    <AppLayout title="Gemelas Digitales">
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
                  <p className="text-sm text-slate-500">Gemelas activas</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-900">{overview.total}</p>
                </div>
                <Sparkles className="h-5 w-5 text-primary-600" />
              </div>
            </Card>
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Monitoreo</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-900">{overview.monitored}</p>
                </div>
                <HeartPulse className="h-5 w-5 text-emerald-600" />
              </div>
            </Card>
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Alertas</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-900">{overview.alertCount}</p>
                </div>
                <ShieldAlert className="h-5 w-5 text-amber-600" />
              </div>
            </Card>
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Score promedio</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-900">{overview.averageScore}</p>
                </div>
                <TrendingUp className="h-5 w-5 text-blue-600" />
              </div>
            </Card>
          </>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
        <Card padding="lg" className="h-fit">
          <CardHeader
            title="Pacientes"
            subtitle="Selecciona una paciente para ver su gemela digital."
          />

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
                      ? 'border-primary-200 bg-primary-50/70'
                      : 'border-slate-100 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-slate-900">{patient.fullName}</p>
                      <p className="mt-0.5 text-sm text-slate-500">
                        IMC {patient.bmi.toFixed(1)} · {patient.age} años
                      </p>
                    </div>
                    <Badge variant={riskVariantMap[patient.riskLevel]}>{patient.riskLevel}</Badge>
                  </div>
                </button>
              ))
            ) : (
              <p className="text-sm text-slate-500">No hay pacientes registrados.</p>
            )}
          </div>
        </Card>

        <div className="space-y-6">
          {isLoadingPatients ? (
            <Card padding="lg">
              <Skeleton className="mb-4 h-6 w-56" />
              <Skeleton className="h-[420px] w-full rounded-3xl" />
            </Card>
          ) : selectedPatient ? (
            <>
              {isLoadingSummary ? (
                <Card padding="lg">
                  <Skeleton className="mb-4 h-6 w-48" />
                  <Skeleton className="h-[520px] w-full rounded-3xl" />
                </Card>
              ) : (
                <DigitalTwinView patient={selectedPatient} summary={summary} />
              )}

              {summary && (
                <>
                  <Card padding="lg">
                    <CardHeader
                      title="Evolución del estado"
                      subtitle="Tendencia del score de salud en los últimos meses."
                    />
                    <div className="rounded-3xl border border-slate-100 p-4">
                      <EvolutionChart
                        data={summary.evolution.map((point) => ({
                          month: point.month,
                          patients: point.score,
                        }))}
                      />
                    </div>
                  </Card>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <Card padding="lg">
                      <CardHeader
                        title="Riesgos detectados"
                        subtitle="Hallazgos informativos para seguimiento preventivo."
                      />
                      <ul className="space-y-3 text-sm text-slate-600">
                        {summary.risks.map((risk) => (
                          <li key={risk} className="rounded-2xl bg-slate-50 px-4 py-3">
                            {risk}
                          </li>
                        ))}
                      </ul>
                    </Card>

                    <Card padding="lg">
                      <CardHeader
                        title="Recomendaciones preventivas"
                        subtitle="Sugerencias de acompañamiento y autocuidado."
                      />
                      <ul className="space-y-3 text-sm text-slate-600">
                        {summary.recommendations.map((recommendation) => (
                          <li key={recommendation} className="rounded-2xl bg-slate-50 px-4 py-3">
                            {recommendation}
                          </li>
                        ))}
                      </ul>
                    </Card>
                  </div>

                  <p className="rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    {summary.warning}
                  </p>
                </>
              )}
            </>
          ) : (
            <Card padding="lg">
              <CardHeader title="Sin datos" subtitle="Selecciona un paciente para ver su gemela digital." />
            </Card>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
