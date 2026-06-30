import { useEffect, useMemo, useState } from 'react';
import { HeartPulse, ShieldAlert, Sparkles, TrendingUp } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { EvolutionChart } from '@/components/charts/EvolutionChart';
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

  useEffect(() => {
    void loadPatients();
  }, []);

  useEffect(() => {
    if (!selectedPatientId) {
      setSummary(null);
      return;
    }

    void loadSummary(selectedPatientId);
  }, [selectedPatientId]);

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
    const data = await patientsService.listPatients();
    setPatients(data);

    if (!selectedPatientId && data[0]) {
      setSelectedPatientId(data[0].id);
    }
  }

  async function loadSummary(patientId: string) {
    const patientSummary = await patientsService.getTwinSummary(patientId);
    setSummary(patientSummary);
  }

  return (
    <AppLayout title="Gemelas Digitales">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
        <Card padding="lg" className="h-fit">
          <CardHeader
            title="Pacientes"
            subtitle="Selecciona una paciente para ver su gemela digital."
          />

          <div className="space-y-3">
            {patients.map((patient) => (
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
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          {summary ? (
            <>
              <Card padding="lg">
                <CardHeader
                  title={summary.patientName}
                  subtitle="Resumen visual simple del estado general, indicadores y evolución."
                />

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
                  <div className="rounded-3xl bg-gradient-to-br from-primary-600 via-primary-500 to-fuchsia-500 p-6 text-white">
                    <p className="text-sm text-primary-100">Estado general</p>
                    <p className="mt-2 text-3xl font-semibold">{summary.healthScore}/100</p>
                    <p className="mt-3 text-sm text-primary-50">{summary.state}</p>
                    <Badge variant="neutral" className="mt-4 bg-white/15 text-white ring-white/25">
                      Riesgo {summary.riskLevel}
                    </Badge>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Indicadores</p>
                      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                        {summary.indicators.map((indicator) => (
                          <div key={indicator.label} className="rounded-2xl border border-slate-100 p-4">
                            <p className="text-xs uppercase tracking-wide text-slate-500">{indicator.label}</p>
                            <p className="mt-1 text-lg font-semibold text-slate-900">{indicator.value}</p>
                            <p className="mt-2 text-sm text-slate-500">{indicator.note}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-slate-900">Evolución</p>
                      <div className="mt-3 rounded-3xl border border-slate-100 p-4">
                        <EvolutionChart data={summary.evolution.map((point) => ({ month: point.month, patients: point.score }))} />
                      </div>
                    </div>
                  </div>
                </div>
              </Card>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Card padding="lg">
                  <CardHeader title="Riesgos detectados" subtitle="Hallazgos informativos para seguimiento preventivo." />
                  <ul className="space-y-3 text-sm text-slate-600">
                    {summary.risks.map((risk) => (
                      <li key={risk} className="rounded-2xl bg-slate-50 px-4 py-3">
                        {risk}
                      </li>
                    ))}
                  </ul>
                </Card>

                <Card padding="lg">
                  <CardHeader title="Recomendaciones preventivas" subtitle="Sugerencias de acompañamiento y autocuidado." />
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