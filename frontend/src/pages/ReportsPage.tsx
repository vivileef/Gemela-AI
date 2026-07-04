import { useCallback, useEffect, useMemo, useState } from 'react';
import { FileText, Plus, ShieldAlert, Sparkles } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import {
  PATIENTS_CHANGED_EVENT,
  isPatientsChangedStorageEvent,
  patientsService,
} from '@/services/patients.service';
import { productivityService } from '@/services/productivity.service';
import { useAuthStore } from '@/stores/auth.store';
import type { HistoryCategory, ManualReport, Patient, ReportCategory, UserRole } from '@/types';

const categoryLabels: Record<ReportCategory, string> = {
  seguimiento: 'Seguimiento',
  consulta: 'Consulta',
  laboratorio: 'Laboratorio',
  observacion: 'Observacion',
};

function scoreVariant(score: number) {
  if (score >= 85) return 'success' as const;
  if (score >= 70) return 'warning' as const;
  return 'danger' as const;
}

function toList(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function getPatientScore(patient: Patient): number {
  if (patient.riskLevel === 'high') return 62;
  if (patient.riskLevel === 'medium') return 76;
  return 92;
}

function getPatientRisks(patient: Patient): string[] {
  const risks = [
    `Riesgo ${patient.riskLevel}`,
    `IMC ${patient.bmi.toFixed(1)}`,
    patient.menstrualCycle.regular ? 'Ciclo regular' : 'Ciclo irregular',
  ];

  if (patient.allergies.length) {
    risks.push(`Alergias: ${patient.allergies.join(', ')}`);
  }

  return risks;
}

function getPatientRecommendations(patient: Patient): string[] {
  const recommendations = [
    'Mantener controles periodicos.',
    'Registrar cambios relevantes en sintomas o habitos.',
  ];

  if (patient.riskLevel !== 'low') {
    recommendations.push('Priorizar seguimiento preventivo cercano.');
  }

  return patient.observations ? [...recommendations, patient.observations] : recommendations;
}

function mapHistoryCategory(category: HistoryCategory): ReportCategory {
  if (category === 'tratamiento') return 'seguimiento';
  return category;
}

function buildPatientReports(patients: Patient[], createdByRole: UserRole): ManualReport[] {
  return patients.flatMap((patient) => {
    const patientReport: ManualReport = {
      id: `patient-report-${patient.id}`,
      patientName: patient.fullName,
      title: `Ficha clinica de ${patient.fullName}`,
      category: 'seguimiento',
      summary: patient.medicalHistorySummary || patient.observations || 'Paciente registrado sin resumen adicional.',
      risks: getPatientRisks(patient),
      recommendations: getPatientRecommendations(patient),
      score: getPatientScore(patient),
      createdAt: patient.updatedAt,
      createdByRole,
    };

    const historyReports: ManualReport[] = patient.history.map((entry) => ({
      id: `history-report-${entry.id}`,
      patientName: patient.fullName,
      title: entry.title,
      category: mapHistoryCategory(entry.category),
      summary: entry.notes,
      risks: getPatientRisks(patient),
      recommendations: getPatientRecommendations(patient),
      score: getPatientScore(patient),
      createdAt: entry.date,
      createdByRole,
    }));

    return [patientReport, ...historyReports];
  });
}

function sortReportsByDate(reports: ManualReport[]): ManualReport[] {
  return [...reports].sort(
    (left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
  );
}

export function ReportsPage() {
  const user = useAuthStore((state) => state.user);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [reports, setReports] = useState<ManualReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<ManualReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    patientName: '',
    title: '',
    category: 'seguimiento' as ReportCategory,
    summary: '',
    risks: '',
    recommendations: '',
    score: '88',
  });

  const loadReports = useCallback(async (preferredReportId?: string) => {
    setError(null);

    try {
      const nextPatients = await patientsService.listPatients();
      const patientNames = new Set(nextPatients.map((patient) => patient.fullName));
      const manualReports = productivityService
        .listReports()
        .filter((report) => patientNames.has(report.patientName));
      const nextReports = sortReportsByDate([
        ...buildPatientReports(nextPatients, user?.role ?? 'medico'),
        ...manualReports,
      ]);

      setPatients(nextPatients);
      setReports(nextReports);
      setSelectedReport((currentReport) => {
        if (preferredReportId) {
          return nextReports.find((report) => report.id === preferredReportId) ?? nextReports[0] ?? null;
        }

        return currentReport && nextReports.some((report) => report.id === currentReport.id)
          ? currentReport
          : nextReports[0] ?? null;
      });
      setForm((currentForm) => {
        if (currentForm.patientName && patientNames.has(currentForm.patientName)) {
          return currentForm;
        }

        return {
          ...currentForm,
          patientName: nextPatients[0]?.fullName ?? '',
        };
      });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'No fue posible cargar los reportes.');
    }
  }, [user?.role]);

  useEffect(() => {
    const refreshReports = () => {
      void loadReports();
    };

    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') {
        refreshReports();
      }
    };

    const refreshFromStorage = (event: StorageEvent) => {
      if (isPatientsChangedStorageEvent(event)) {
        refreshReports();
      }
    };

    void loadReports();

    window.addEventListener(PATIENTS_CHANGED_EVENT, refreshReports);
    window.addEventListener('focus', refreshReports);
    window.addEventListener('storage', refreshFromStorage);
    document.addEventListener('visibilitychange', refreshWhenVisible);

    return () => {
      window.removeEventListener(PATIENTS_CHANGED_EVENT, refreshReports);
      window.removeEventListener('focus', refreshReports);
      window.removeEventListener('storage', refreshFromStorage);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [loadReports]);

  const metrics = useMemo(() => {
    const total = reports.length;
    const highRisk = reports.filter((report) => report.score < 70).length;
    const average = total
      ? Math.round(reports.reduce((sum, report) => sum + report.score, 0) / total)
      : 0;

    return { total, highRisk, average };
  }, [reports]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.patientName) {
      return;
    }

    const createdReport = productivityService.saveReport({
      patientName: form.patientName,
      title: form.title,
      category: form.category,
      summary: form.summary,
      risks: toList(form.risks),
      recommendations: toList(form.recommendations),
      score: Number(form.score),
      createdByRole: user?.role ?? 'medico',
    });

    await loadReports(createdReport.id);
    setForm({
      patientName: patients[0]?.fullName ?? '',
      title: '',
      category: 'seguimiento',
      summary: '',
      risks: '',
      recommendations: '',
      score: '88',
    });
  }

  return (
    <AppLayout title="Reportes">
      {error && (
        <div className="mb-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Reportes</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{metrics.total}</p>
            </div>
            <FileText className="h-5 w-5 text-primary-600" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Promedio score</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{metrics.average}</p>
            </div>
            <Sparkles className="h-5 w-5 text-emerald-600" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Casos a vigilar</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{metrics.highRisk}</p>
            </div>
            <ShieldAlert className="h-5 w-5 text-amber-600" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Ultimo reporte</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">
                {selectedReport ? selectedReport.patientName : 'N/D'}
              </p>
            </div>
            <Plus className="h-5 w-5 text-blue-600" />
          </div>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card padding="lg" className="h-fit">
          <CardHeader title="Nuevo reporte" subtitle="Asociado a pacientes registrados por el medico." />

          <form className="space-y-4" onSubmit={handleSubmit}>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-slate-700">Paciente</span>
              <select
                value={form.patientName}
                onChange={(event) => setForm({ ...form, patientName: event.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                disabled={!patients.length}
                required
              >
                {patients.length ? (
                  patients.map((patient) => (
                    <option key={patient.id} value={patient.fullName}>
                      {patient.fullName}
                    </option>
                  ))
                ) : (
                  <option value="">Sin pacientes registrados</option>
                )}
              </select>
            </label>
            <Input
              label="Titulo"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              required
            />
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-slate-700">Categoria</span>
              <select
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value as ReportCategory })}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              >
                <option value="seguimiento">Seguimiento</option>
                <option value="consulta">Consulta</option>
                <option value="laboratorio">Laboratorio</option>
                <option value="observacion">Observacion</option>
              </select>
            </label>
            <label>
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Resumen</span>
              <textarea
                value={form.summary}
                onChange={(event) => setForm({ ...form, summary: event.target.value })}
                rows={3}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                required
              />
            </label>
            <Input
              label="Factores de riesgo"
              value={form.risks}
              onChange={(event) => setForm({ ...form, risks: event.target.value })}
              placeholder="Separados por coma"
            />
            <Input
              label="Recomendaciones"
              value={form.recommendations}
              onChange={(event) => setForm({ ...form, recommendations: event.target.value })}
              placeholder="Separadas por coma"
            />
            <Input
              label="Score"
              type="number"
              min="0"
              max="100"
              value={form.score}
              onChange={(event) => setForm({ ...form, score: event.target.value })}
              required
            />

            <Button type="submit" className="w-full" disabled={!patients.length}>
              Guardar reporte
            </Button>
          </form>
        </Card>

        {selectedReport ? (
          <Card padding="lg">
            <CardHeader
              title={selectedReport.patientName}
              subtitle="Reporte construido desde la informacion registrada del paciente."
            />

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
              <div className="rounded-3xl bg-gradient-to-br from-primary-600 via-primary-500 to-fuchsia-500 p-5 text-white">
                <p className="text-sm text-primary-100">Score</p>
                <p className="mt-2 text-3xl font-semibold">{selectedReport.score}/100</p>
                <Badge variant="neutral" className="mt-4 bg-white/15 text-white ring-white/25">
                  {categoryLabels[selectedReport.category]}
                </Badge>
              </div>

              <div className="space-y-4">
                <p className="text-sm text-slate-600">{selectedReport.summary}</p>

                <div>
                  <p className="text-sm font-semibold text-slate-900">Factores de riesgo</p>
                  <div className="mt-3 space-y-2">
                    {selectedReport.risks.map((risk) => (
                      <div key={risk} className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                        {risk}
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-sm font-semibold text-slate-900">Recomendaciones</p>
                  <div className="mt-3 space-y-2">
                    {selectedReport.recommendations.map((recommendation) => (
                      <div key={recommendation} className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                        {recommendation}
                      </div>
                    ))}
                  </div>
                </div>

                <p className="rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  Reporte creado el {new Date(selectedReport.createdAt).toLocaleDateString('es-ES')} por{' '}
                  {selectedReport.createdByRole}.
                </p>
              </div>
            </div>
          </Card>
        ) : (
          <Card padding="lg">
            <CardHeader
              title="Sin reportes"
              subtitle="Registra pacientes para generar reportes clinicos automaticamente."
            />
          </Card>
        )}
      </div>

      <Card className="mt-6" padding="lg">
        <CardHeader title="Historial de reportes" subtitle="Ordenado por fecha de creacion." />

        <div className="space-y-3">
          {reports.map((report) => (
            <button
              key={report.id}
              type="button"
              onClick={() => setSelectedReport(report)}
              className={`w-full rounded-2xl border px-4 py-4 text-left transition-colors ${
                selectedReport?.id === report.id
                  ? 'border-primary-200 bg-primary-50/70'
                  : 'border-slate-100 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-slate-900">{report.title}</p>
                  <p className="mt-0.5 text-sm text-slate-500">
                    {report.patientName} - {categoryLabels[report.category]}
                  </p>
                </div>
                <Badge variant={scoreVariant(report.score)}>{report.score}/100</Badge>
              </div>
            </button>
          ))}

          {!reports.length && <p className="text-sm text-slate-500">No hay reportes todavia.</p>}
        </div>
      </Card>
    </AppLayout>
  );
}
