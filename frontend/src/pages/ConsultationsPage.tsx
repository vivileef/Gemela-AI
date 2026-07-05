import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Brain, RefreshCw, Sparkles } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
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
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadData();
  }, []);

  const selectedPatient = useMemo(
    () => patients.find((patient) => patient.id === selectedPatientId) ?? null,
    [patients, selectedPatientId],
  );

  const existingReport = useMemo(
    () => reports.find((report) => report.patientId === selectedPatientId) ?? null,
    [reports, selectedPatientId],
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
    if (!selectedPatient || existingReport) {
      return;
    }

    setIsGenerating(true);
    setError(null);
    try {
      await aiService.analyzePatient(selectedPatient);
      const nextReports = await aiService.listReports();
      setReports(nextReports);
    } catch (analyzeError) {
      setError(analyzeError instanceof Error ? analyzeError.message : 'No fue posible generar el análisis IA.');
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleRegenerate() {
    if (!selectedPatient || !existingReport) {
      return;
    }

    setIsGenerating(true);
    setError(null);
    try {
      await aiService.regeneratePatient(selectedPatient);
      const nextReports = await aiService.listReports();
      setReports(nextReports);
    } catch (regenerateError) {
      setError(regenerateError instanceof Error ? regenerateError.message : 'No fue posible regenerar el análisis IA.');
    } finally {
      setIsGenerating(false);
    }
  }

  const activeReport = existingReport;

  return (
    <AppLayout title="Consultas IA">
      <PageErrorBanner error={error} onRetry={() => void loadData()} />

      <div className="grid h-[calc(100vh-7rem)] grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <Card padding="sm" className="flex flex-col overflow-hidden">
          <CardHeader title="Pacientes" className="mb-2" />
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
                    {patient.age} años · IMC {patient.bmi.toFixed(1)}
                    {hasReport ? ' · Reporte listo' : ''}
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
                  <p className="text-[var(--text-muted)]">Presión</p>
                  <p className="mt-1 font-medium text-[var(--text)]">{selectedPatient.bloodPressure}</p>
                </div>
                <div className="rounded-xl border border-[var(--border)] p-2">
                  <p className="text-[var(--text-muted)]">Ciclo</p>
                  <p className="mt-1 font-medium text-[var(--text)]">
                    {selectedPatient.menstrualCycle.regular ? 'Regular' : 'Irregular'}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border)] p-2">
                  <p className="text-[var(--text-muted)]">IMC</p>
                  <p className="mt-1 font-medium text-[var(--text)]">{selectedPatient.bmi.toFixed(1)}</p>
                </div>
              </div>

              {!activeReport ? (
                <Button onClick={() => void handleAnalyze()} isLoading={isGenerating} className="w-fit">
                  <Sparkles className="h-4 w-4" />
                  Generar análisis
                </Button>
              ) : (
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <Button onClick={() => void handleRegenerate()} isLoading={isGenerating} variant="secondary">
                    <RefreshCw className="h-4 w-4" />
                    Regenerar análisis
                  </Button>
                  <Link to="/reports" className="text-sm font-medium text-primary-400 hover:text-primary-300">
                    Ver historial en Reportes
                  </Link>
                  {activeReport.versionCount ? (
                    <span className="text-xs text-[var(--text-muted)]">
                      {activeReport.versionCount} versiones archivadas
                    </span>
                  ) : null}
                </div>
              )}

              {activeReport && (
                <div className="mt-2 flex-1 overflow-y-auto space-y-3 pr-1">
                  <p className="text-sm text-[var(--text-muted)]">{activeReport.summary}</p>
                  <div>
                    <p className="mb-2 text-sm font-medium text-[var(--text)]">Factores de riesgo</p>
                    <div className="space-y-1.5">
                      {activeReport.riskFactors.map((risk) => (
                        <div key={risk} className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm text-[var(--text-muted)]">
                          {risk}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="mb-2 text-sm font-medium text-[var(--text)]">Recomendaciones</p>
                    <div className="space-y-1.5">
                      {activeReport.recommendations.map((item) => (
                        <div key={item} className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm text-[var(--text-muted)]">
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-amber-600">Aviso legal</p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">{activeReport.disclaimer}</p>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-sm text-[var(--text-muted)]">
              <Brain className="mr-2 h-4 w-4" />
              Selecciona una paciente
            </div>
          )}
        </Card>
      </div>
    </AppLayout>
  );
}
