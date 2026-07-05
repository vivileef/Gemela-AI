import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Brain, ChevronDown, Download, FileJson, FileSpreadsheet, FileText, Trash2 } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { DropdownItem, DropdownMenu } from '@/components/ui/DropdownMenu';
import { Modal } from '@/components/ui/Modal';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
import { Skeleton } from '@/components/ui/Skeleton';
import { downloadReport } from '@/lib/report-export';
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
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);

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

  const canManage = user?.role === 'admin' || user?.role === 'medico';
  const canGenerate = canManage;

  async function handleDeleteReport() {
    if (!selectedReport) {
      return;
    }

    setIsDeleting(true);
    setError(null);

    try {
      await aiService.deleteReport(selectedReport.id);
      setShowDeleteModal(false);
      await loadReports();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'No fue posible eliminar el reporte.');
    } finally {
      setIsDeleting(false);
    }
  }

  function handleDownload(format: 'json' | 'csv' | 'txt') {
    if (!selectedReport) {
      return;
    }

    downloadReport(selectedReport, format);
    setShowDownloadMenu(false);
  }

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
                action={
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={scoreVariant(selectedReport.healthScore)}>
                      {selectedReport.healthScore}/100
                    </Badge>
                    <DropdownMenu
                      open={showDownloadMenu}
                      onClose={() => setShowDownloadMenu(false)}
                      trigger={
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setShowDownloadMenu((open) => !open)}
                        >
                          <Download className="h-4 w-4" />
                          Descargar
                          <ChevronDown className="h-3.5 w-3.5" />
                        </Button>
                      }
                    >
                      <DropdownItem icon={<FileJson className="h-4 w-4" />} onClick={() => handleDownload('json')}>
                        JSON
                      </DropdownItem>
                      <DropdownItem icon={<FileSpreadsheet className="h-4 w-4" />} onClick={() => handleDownload('csv')}>
                        CSV
                      </DropdownItem>
                      <DropdownItem icon={<FileText className="h-4 w-4" />} onClick={() => handleDownload('txt')}>
                        Texto (.txt)
                      </DropdownItem>
                    </DropdownMenu>
                    {canManage && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-500 hover:bg-red-500/10"
                        onClick={() => setShowDeleteModal(true)}
                      >
                        <Trash2 className="h-4 w-4" />
                        Eliminar
                      </Button>
                    )}
                  </div>
                }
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
              <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3">
                <p className="text-xs font-medium uppercase tracking-wide text-amber-600">Aviso legal</p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">{selectedReport.disclaimer}</p>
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

      <Modal
        open={showDeleteModal}
        title="Eliminar reporte"
        onClose={() => setShowDeleteModal(false)}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setShowDeleteModal(false)}>
              Cancelar
            </Button>
            <Button
              className="bg-red-600 text-white hover:bg-red-700"
              isLoading={isDeleting}
              onClick={() => void handleDeleteReport()}
            >
              Eliminar reporte
            </Button>
          </div>
        }
      >
        <p className="text-sm text-[var(--text-muted)]">
          ¿Eliminar el reporte de <strong className="text-[var(--text)]">{selectedReport?.patientName}</strong>?
          Esta acción no se puede deshacer. Podrás generar un nuevo análisis desde Consultas IA.
        </p>
      </Modal>
    </AppLayout>
  );
}
