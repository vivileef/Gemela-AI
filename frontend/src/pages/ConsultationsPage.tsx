import { useEffect, useMemo, useState } from 'react';
import { Brain, Sparkles } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { patientsService } from '@/services/patients.service';
import { aiService } from '@/services/ai.service';
import type { AiReport, Patient } from '@/types';

function scoreVariant(score: number) {
  if (score >= 85) return 'success' as const;
  if (score >= 70) return 'warning' as const;
  return 'danger' as const;
}

export function ConsultationsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [reports, setReports] = useState<AiReport[]>([]);
  const [currentReport, setCurrentReport] = useState<AiReport | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadData();
  }, []);

  const selectedPatient = useMemo(
    () => patients.find((patient) => patient.id === selectedPatientId) ?? null,
    [patients, selectedPatientId],
  );

  async function loadData() {
    setError(null);

    try {
      const [nextPatients, nextReports] = await Promise.all([
        patientsService.listPatients(),
        aiService.listReports(),
      ]);

      setPatients(nextPatients);
      setReports(nextReports);
      if (!selectedPatientId && nextPatients[0]) {
        setSelectedPatientId(nextPatients[0].id);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'No fue posible cargar las consultas IA.');
    }
  }

  async function handleAnalyze() {
    if (!selectedPatient) {
      return;
    }

    setIsGenerating(true);
    setError(null);
    try {
      const report = await aiService.analyzePatient(selectedPatient);
      setCurrentReport(report);
      const nextReports = await aiService.listReports();
      setReports(nextReports);
    } catch (analyzeError) {
      setError(analyzeError instanceof Error ? analyzeError.message : 'No fue posible generar el análisis IA.');
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <AppLayout title="Consultas IA">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Pacientes</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{patients.length}</p>
            </div>
            <Brain className="h-5 w-5 text-primary-600" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Consultas</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{reports.length}</p>
            </div>
            <Sparkles className="h-5 w-5 text-emerald-600" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Promedio score</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">
                {reports.length ? Math.round(reports.reduce((sum, report) => sum + report.healthScore, 0) / reports.length) : 0}
              </p>
            </div>
            <Sparkles className="h-5 w-5 text-blue-600" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Último estado</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">
                {currentReport ? currentReport.patientName : 'N/D'}
              </p>
            </div>
            <Sparkles className="h-5 w-5 text-fuchsia-600" />
          </div>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
        <Card padding="lg" className="h-fit">
          <CardHeader title="Seleccionar paciente" subtitle="Genera una consulta informativa y preventiva." />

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
                <p className="font-medium text-slate-900">{patient.fullName}</p>
                <p className="mt-0.5 text-sm text-slate-500">
                  {patient.age} años · IMC {patient.bmi.toFixed(1)}
                </p>
              </button>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <Card padding="lg">
            <CardHeader
              title="Generar consulta IA"
              subtitle="La IA devuelve un resumen, factores de riesgo y recomendaciones preventivas."
            />

            {selectedPatient ? (
              <div className="space-y-4">
                {error && (
                  <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>
                )}

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs uppercase tracking-wide text-slate-500">Paciente</p>
                    <p className="mt-1 font-semibold text-slate-900">{selectedPatient.fullName}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs uppercase tracking-wide text-slate-500">Presión arterial</p>
                    <p className="mt-1 font-semibold text-slate-900">{selectedPatient.bloodPressure}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs uppercase tracking-wide text-slate-500">Ciclo</p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {selectedPatient.menstrualCycle.regular ? 'Regular' : 'Irregular'}
                    </p>
                  </div>
                </div>

                <Button onClick={handleAnalyze} isLoading={isGenerating}>
                  Generar análisis preventivo
                </Button>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Selecciona una paciente para generar una consulta.</p>
            )}
          </Card>

          {currentReport && (
            <Card padding="lg">
              <CardHeader title="Última consulta generada" subtitle="Resultado listo para revisión." />

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
                <div className="rounded-3xl bg-gradient-to-br from-primary-600 via-primary-500 to-fuchsia-500 p-5 text-white">
                  <p className="text-sm text-primary-100">Score preventivo</p>
                  <p className="mt-2 text-3xl font-semibold">{currentReport.healthScore}/100</p>
                  <Badge variant="neutral" className="mt-4 bg-white/15 text-white ring-white/25">
                    {currentReport.provider.toUpperCase()}
                  </Badge>
                </div>

                <div className="space-y-4">
                  <p className="text-sm text-slate-600">{currentReport.summary}</p>

                  <div>
                    <p className="text-sm font-semibold text-slate-900">Factores de riesgo</p>
                    <div className="mt-3 space-y-2">
                      {currentReport.riskFactors.map((risk) => (
                        <div key={risk} className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                          {risk}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-slate-900">Recomendaciones</p>
                    <div className="mt-3 space-y-2">
                      {currentReport.recommendations.map((recommendation) => (
                        <div key={recommendation} className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                          {recommendation}
                        </div>
                      ))}
                    </div>
                  </div>

                  <p className="rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    {currentReport.disclaimer}
                  </p>
                </div>
              </div>
            </Card>
          )}

          <Card padding="lg">
            <CardHeader title="Historial de consultas" subtitle="Últimos análisis informativos generados." />

            <div className="space-y-3">
              {reports.map((report) => (
                <button
                  key={report.id}
                  type="button"
                  onClick={() => setCurrentReport(report)}
                  className="w-full rounded-2xl border border-slate-100 bg-white px-4 py-3 text-left hover:bg-slate-50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium text-slate-900">{report.patientName}</p>
                    <Badge variant={scoreVariant(report.healthScore)}>{report.healthScore}/100</Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{report.summary}</p>
                </button>
              ))}

              {!reports.length && (
                <p className="text-sm text-slate-500">Aún no se han generado consultas IA.</p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}