import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Brain, FileText } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatDate } from '@/lib/utils';
import { aiService } from '@/services/ai.service';
import { useAuthStore } from '@/stores/auth.store';
import type { AiReport } from '@/types';

function scoreVariant(score: number) {
  if (score >= 85) return 'success' as const;
  if (score >= 70) return 'warning' as const;
  return 'danger' as const;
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

  const canGenerate = user?.role === 'admin' || user?.role === 'medico';

  return (
    <AppLayout
      title="Reportes"
      actions={
        canGenerate ? (
          <Link to="/consultations">
            <Button size="sm" variant="secondary">
              <Brain className="h-4 w-4" />
              Consultas IA
            </Button>
          </Link>
        ) : undefined
      }
    >
      <PageErrorBanner error={error} onRetry={() => void loadReports()} />

      <div className="grid h-[calc(100vh-7rem)] grid-cols-1 gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card padding="sm" className="flex flex-col overflow-hidden">
          <CardHeader title="Historial" className="mb-2" />
          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-16 w-full rounded-xl" />
              ))
            ) : reports.length ? (
              reports.map((report) => (
                <button
                  key={report.id}
                  type="button"
                  onClick={() => setSelectedReportId(report.id)}
                  className={`w-full rounded-xl border px-3 py-2.5 text-left ${
                    selectedReportId === report.id
                      ? 'border-primary-500/50 bg-primary-500/10'
                      : 'border-[var(--border)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium text-[var(--text)]">{report.patientName}</p>
                    <Badge variant={scoreVariant(report.healthScore)}>{report.healthScore}</Badge>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                    {formatDate(report.createdAt)}
                  </p>
                </button>
              ))
            ) : (
              <p className="text-sm text-[var(--text-muted)]">Sin reportes</p>
            )}
          </div>
        </Card>

        <Card padding="lg" className="overflow-y-auto">
          {isLoading ? (
            <Skeleton className="h-48 w-full rounded-xl" />
          ) : selectedReport ? (
            <>
              <CardHeader
                title={selectedReport.patientName}
                action={<Badge variant={scoreVariant(selectedReport.healthScore)}>{selectedReport.healthScore}/100</Badge>}
              />
              <p className="mb-4 text-sm text-[var(--text-muted)]">{selectedReport.summary}</p>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-sm font-medium text-[var(--text)]">Riesgos</p>
                  <div className="space-y-1.5">
                    {selectedReport.riskFactors.map((risk) => (
                      <div key={risk} className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm text-[var(--text-muted)]">
                        {risk}
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium text-[var(--text)]">Recomendaciones</p>
                  <div className="space-y-1.5">
                    {selectedReport.recommendations.map((item) => (
                      <div key={item} className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm text-[var(--text-muted)]">
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <p className="mt-4 text-xs text-[var(--text-muted)]">
                {formatDate(selectedReport.createdAt)} · {selectedReport.provider}
              </p>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center text-[var(--text-muted)]">
              <FileText className="mb-2 h-8 w-8" />
              <p className="text-sm">Selecciona un reporte</p>
            </div>
          )}
        </Card>
      </div>
    </AppLayout>
  );
}
