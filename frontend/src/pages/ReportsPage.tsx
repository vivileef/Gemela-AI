import { useEffect, useMemo, useState } from 'react';
import { FileText, ShieldAlert, Sparkles, Plus } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { productivityService } from '@/services/productivity.service';
import { useAuthStore } from '@/stores/auth.store';
import type { ManualReport, ReportCategory } from '@/types';

const categoryLabels: Record<ReportCategory, string> = {
  seguimiento: 'Seguimiento',
  consulta: 'Consulta',
  laboratorio: 'Laboratorio',
  observacion: 'Observación',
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

export function ReportsPage() {
  const user = useAuthStore((state) => state.user);
  const [reports, setReports] = useState<ManualReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<ManualReport | null>(null);
  const [form, setForm] = useState({
    patientName: '',
    title: '',
    category: 'seguimiento' as ReportCategory,
    summary: '',
    risks: '',
    recommendations: '',
    score: '88',
  });

  useEffect(() => {
    loadReports();
  }, []);

  const metrics = useMemo(() => {
    const total = reports.length;
    const highRisk = reports.filter((report) => report.score < 70).length;
    const average = total
      ? Math.round(reports.reduce((sum, report) => sum + report.score, 0) / total)
      : 0;

    return { total, highRisk, average };
  }, [reports]);

  function loadReports() {
    const nextReports = productivityService.listReports();
    setReports(nextReports);

    if (!selectedReport && nextReports[0]) {
      setSelectedReport(nextReports[0]);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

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

    const nextReports = productivityService.listReports();
    setReports(nextReports);
    setSelectedReport(createdReport);
    setForm({
      patientName: '',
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
              <p className="text-sm text-slate-500">Último reporte</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{selectedReport ? selectedReport.patientName : 'N/D'}</p>
            </div>
            <Plus className="h-5 w-5 text-blue-600" />
          </div>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card padding="lg" className="h-fit">
          <CardHeader title="Nuevo reporte" subtitle="Los datos visibles en el historial los ingresa el usuario." />

          <form className="space-y-4" onSubmit={handleSubmit}>
            <Input
              label="Paciente"
              value={form.patientName}
              onChange={(event) => setForm({ ...form, patientName: event.target.value })}
              required
            />
            <Input
              label="Título"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              required
            />
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-slate-700">Categoría</span>
              <select
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value as ReportCategory })}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              >
                <option value="seguimiento">Seguimiento</option>
                <option value="consulta">Consulta</option>
                <option value="laboratorio">Laboratorio</option>
                <option value="observacion">Observación</option>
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

            <Button type="submit" className="w-full">
              Guardar reporte
            </Button>
          </form>
        </Card>

        {selectedReport ? (
          <Card padding="lg">
            <CardHeader
              title={selectedReport.patientName}
              subtitle="Historial clínico ingresado manualmente por el usuario."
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
                  Reporte creado el {new Date(selectedReport.createdAt).toLocaleDateString('es-ES')} por {selectedReport.createdByRole}.
                </p>
              </div>
            </div>
          </Card>
        ) : (
          <Card padding="lg">
            <CardHeader title="Sin reporte seleccionado" subtitle="Agrega un reporte manual para visualizarlo aquí." />
          </Card>
        )}
      </div>

      <Card className="mt-6" padding="lg">
        <CardHeader title="Historial de reportes" subtitle="Ordenado por fecha de creación." />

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
                    {report.patientName} · {categoryLabels[report.category]}
                  </p>
                </div>
                <Badge variant={scoreVariant(report.score)}>{report.score}/100</Badge>
              </div>
            </button>
          ))}

          {!reports.length && <p className="text-sm text-slate-500">No hay reportes todavía.</p>}
        </div>
      </Card>
    </AppLayout>
  );
}