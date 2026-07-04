import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Brain, FileText, ShieldAlert, Sparkles } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/Badge';
import { Card, CardHeader } from '@/components/ui/Card';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
import { Skeleton, StatCardSkeleton } from '@/components/ui/Skeleton';
import { formatDate } from '@/lib/utils';
import { aiService } from '@/services/ai.service';
import { useAuthStore } from '@/stores/auth.store';
import type { AiReport } from '@/types';

function scoreVariant(score: number) {
  if (score >= 85) return 'success' as const;
  if (score >= 70) return 'warning' as const;
  return 'danger' as const;
}

function providerLabel(provider: AiReport['provider']) {
  return provider === 'openai' ? 'OpenAI' : 'Gemini';
}

export function ReportsPage() {
  const user = useAuthStore((state) => state.user);
  const [reports, setReports] = useState<AiReport[]>([]);
  const [selectedReportId, setSelectedReportId] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async (preferredReportId?: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const nextReports = await aiService.listReports();
      const sorted = [...nextReports].sort(
        (left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
      );

      setReports(sorted);
      setSelectedReportId((currentId) => {
        if (preferredReportId && sorted.some((report) => report.id === preferredReportId)) {
          return preferredReportId;
        }

        if (currentId && sorted.some((report) => report.id === currentId)) {
          return currentId;
        }

        return sorted[0]?.id ?? '';
      });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'No fue posible cargar los reportes.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const selectedReport = useMemo(
    () => reports.find((report) => report.id === selectedReportId) ?? null,
    [reports, selectedReportId],
  );

  const metrics = useMemo(() => {
    const total = reports.length;
    const highRisk = reports.filter((report) => report.healthScore < 70).length;
    const average = total
      ? Math.round(reports.reduce((sum, report) => sum + report.healthScore, 0) / total)
      : 0;

    return { total, highRisk, average };
  }, [reports]);

  const canGenerate = user?.role === 'admin' || user?.role === 'medico';

  return (
    <AppLayout title="Reportes">
      <PageErrorBanner error={error} onRetry={() => void loadReports()} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isLoading ? (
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
                  <p className="text-sm text-slate-500">Reportes IA</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-900">{metrics.total}</p>
                </div>
                <FileText className="h-5 w-5 text-primary-600" />
              </div>
            </Card>
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Score promedio</p>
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
                  <p className="mt-1 truncate text-lg font-semibold text-slate-900">
                    {selectedReport?.patientName ?? 'N/D'}
                  </p>
                </div>
                <Brain className="h-5 w-5 text-blue-600" />
              </div>
            </Card>
          </>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card padding="lg" className="h-fit">
          <CardHeader
            title="Generar análisis"
            subtitle="Los reportes se crean desde Consultas IA y se guardan aquí."
          />

          {canGenerate ? (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">
                Selecciona una paciente y genera un nuevo análisis clínico asistido. El resultado aparecerá
                automáticamente en este listado.
              </p>
              <Link
                to="/consultations"
                className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-button)] bg-primary-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              >
                <Brain className="h-4 w-4" />
                Ir a Consultas IA
              </Link>
            </div>
          ) : (
            <p className="text-sm text-slate-600">
              Aquí verás los reportes de análisis generados para tu seguimiento de salud.
            </p>
          )}
        </Card>

        {isLoading ? (
          <Card padding="lg">
            <Skeleton className="mb-4 h-6 w-48" />
            <Skeleton className="mb-2 h-4 w-full" />
            <Skeleton className="mb-6 h-4 w-3/4" />
            <Skeleton className="h-48 w-full rounded-3xl" />
          </Card>
        ) : selectedReport ? (
          <Card padding="lg">
            <CardHeader
              title={selectedReport.patientName}
              subtitle={`Reporte IA · ${providerLabel(selectedReport.provider)}`}
              action={
                <Badge variant={scoreVariant(selectedReport.healthScore)}>
                  {selectedReport.healthScore}/100
                </Badge>
              }
            />

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
              <div className="rounded-3xl bg-gradient-to-br from-primary-600 via-primary-500 to-fuchsia-500 p-5 text-white">
                <p className="text-sm text-primary-100">Score de salud</p>
                <p className="mt-2 text-3xl font-semibold">{selectedReport.healthScore}/100</p>
                <Badge variant="neutral" className="mt-4 bg-white/15 text-white ring-white/25">
                  {providerLabel(selectedReport.provider)}
                </Badge>
              </div>

              <div className="space-y-4">
                <p className="text-sm text-slate-600">{selectedReport.summary}</p>

                <div>
                  <p className="text-sm font-semibold text-slate-900">Factores de riesgo</p>
                  <div className="mt-3 space-y-2">
                    {selectedReport.riskFactors.map((risk) => (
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
                  {selectedReport.disclaimer}
                </p>

                <p className="text-xs text-slate-500">
                  Generado el {formatDate(selectedReport.createdAt)}
                </p>
              </div>
            </div>
          </Card>
        ) : (
          <Card padding="lg">
            <CardHeader
              title="Sin reportes"
              subtitle={
                canGenerate
                  ? 'Genera tu primer análisis desde Consultas IA.'
                  : 'Aún no hay reportes disponibles para tu cuenta.'
              }
            />
          </Card>
        )}
      </div>

      <Card className="mt-6" padding="lg">
        <CardHeader title="Historial de reportes IA" subtitle="Ordenado por fecha de generación." />

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-20 w-full rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map((report) => (
              <button
                key={report.id}
                type="button"
                onClick={() => setSelectedReportId(report.id)}
                className={`w-full rounded-2xl border px-4 py-4 text-left transition-colors ${
                  selectedReportId === report.id
                    ? 'border-primary-200 bg-primary-50/70'
                    : 'border-slate-100 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-slate-900">{report.patientName}</p>
                    <p className="mt-0.5 text-sm text-slate-500">
                      {providerLabel(report.provider)} · {formatDate(report.createdAt)}
                    </p>
                  </div>
                  <Badge variant={scoreVariant(report.healthScore)}>{report.healthScore}/100</Badge>
                </div>
              </button>
            ))}

            {!reports.length && (
              <p className="text-sm text-slate-500">No hay reportes todavía.</p>
            )}
          </div>
        )}
      </Card>
    </AppLayout>
  );
}
