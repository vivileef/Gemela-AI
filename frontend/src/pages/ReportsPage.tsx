import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Brain,
  ChevronDown,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  FileType,
  History,
  Trash2,
} from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { DropdownItem, DropdownMenu } from '@/components/ui/DropdownMenu';
import { Modal } from '@/components/ui/Modal';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
import { Skeleton } from '@/components/ui/Skeleton';
import { useI18n } from '@/hooks/useI18n';
import { downloadReport } from '@/lib/report-export';
import { formatDate } from '@/lib/utils';
import { aiService } from '@/services/ai.service';
import { useAuthStore } from '@/stores/auth.store';
import type { AiReport, AiReportVersion } from '@/types';

function scoreVariant(score: number) {
  if (score >= 85) return 'success' as const;
  if (score >= 70) return 'warning' as const;
  return 'danger' as const;
}

type ViewMode = 'current' | 'version';

export function ReportsPage() {
  const { t } = useI18n();
  const user = useAuthStore((state) => state.user);
  const [reports, setReports] = useState<AiReport[]>([]);
  const [versions, setVersions] = useState<AiReportVersion[]>([]);
  const [selectedReportId, setSelectedReportId] = useState<string>('');
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('current');
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingVersions, setIsLoadingVersions] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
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
      setError(loadError instanceof Error ? loadError.message : t('reports.loadError'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadVersions = useCallback(async (reportId: string) => {
    setIsLoadingVersions(true);
    try {
      const nextVersions = await aiService.listReportVersions(reportId);
      setVersions(nextVersions);
    } catch (versionError) {
      setError(versionError instanceof Error ? versionError.message : t('reports.versionsLoadError'));
      setVersions([]);
    } finally {
      setIsLoadingVersions(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  useEffect(() => {
    if (!selectedReportId) {
      setVersions([]);
      setSelectedVersionId(null);
      setViewMode('current');
      return;
    }

    setSelectedVersionId(null);
    setViewMode('current');
    void loadVersions(selectedReportId);
  }, [selectedReportId, loadVersions]);

  const selectedReport = useMemo(
    () => reports.find((report) => report.id === selectedReportId) ?? null,
    [reports, selectedReportId],
  );

  const selectedVersion = useMemo(
    () => versions.find((version) => version.id === selectedVersionId) ?? null,
    [versions, selectedVersionId],
  );

  const displayedReport = useMemo(() => {
    if (viewMode === 'version' && selectedVersion) {
      return {
        id: selectedVersion.reportId,
        patientId: selectedVersion.patientId,
        patientName: selectedVersion.patientName,
        summary: selectedVersion.summary,
        riskFactors: selectedVersion.riskFactors,
        recommendations: selectedVersion.recommendations,
        healthScore: selectedVersion.healthScore,
        disclaimer: selectedVersion.disclaimer,
        provider: selectedVersion.provider,
        createdAt: selectedVersion.archivedAt,
        versionLabel: `${t('reports.versionLabel')} ${selectedVersion.versionNumber}`,
      };
    }

    return selectedReport
      ? {
          ...selectedReport,
          versionLabel: undefined as string | undefined,
        }
      : null;
  }, [viewMode, selectedVersion, selectedReport]);

  const canManage = selectedReport?.isOwnedByCurrentUser ?? (user?.role === 'admin' || user?.role === 'medico');
  const canGenerate = user?.role === 'admin' || user?.role === 'medico';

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
      setError(deleteError instanceof Error ? deleteError.message : t('reports.deleteError'));
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleServerExport(format: 'pdf' | 'xlsx' | 'docx') {
    if (!displayedReport) {
      return;
    }

    setIsExporting(true);
    setError(null);
    setShowDownloadMenu(false);

    try {
      await aiService.downloadReportExport(
        displayedReport.id,
        format,
        viewMode === 'version' ? selectedVersionId ?? undefined : undefined,
      );
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : t('reports.exportError'));
    } finally {
      setIsExporting(false);
    }
  }

  function handleClientDownload(format: 'json' | 'csv' | 'txt') {
    if (!displayedReport) {
      return;
    }

    downloadReport(displayedReport, format);
    setShowDownloadMenu(false);
  }

  async function handleBulkExport() {
    setIsExporting(true);
    setError(null);

    try {
      await aiService.downloadAllReportsExport();
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : t('reports.bulkExportError'));
    } finally {
      setIsExporting(false);
    }
  }

  function selectCurrentVersion() {
    setSelectedVersionId(null);
    setViewMode('current');
  }

  function selectArchivedVersion(versionId: string) {
    setSelectedVersionId(versionId);
    setViewMode('version');
  }

  return (
    <AppLayout
      title={t('page.reports')}
      actions={
        <div className="flex flex-wrap gap-2">
          {reports.length > 0 && (
            <Button size="sm" variant="outline" isLoading={isExporting} onClick={() => void handleBulkExport()}>
              <FileSpreadsheet className="h-4 w-4" />
              {t('reports.exportAll')}
            </Button>
          )}
          {canGenerate ? (
            <Link to="/consultations">
              <Button size="sm" variant="secondary">
                <Brain className="h-4 w-4" />
                {t('page.consultations')}
              </Button>
            </Link>
          ) : undefined}
        </div>
      }
    >
      <PageErrorBanner error={error} onRetry={() => void loadReports()} />

      <div className="grid h-[calc(100vh-7rem)] grid-cols-1 gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card padding="sm" className="flex flex-col overflow-hidden">
          <CardHeader title={t('reports.history')} className="mb-2" />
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
                    {report.versionCount ? ` · ${report.versionCount} ${t('reports.versions')}` : ''}
                  </p>
                </button>
              ))
            ) : (
              <p className="text-sm text-[var(--text-muted)]">{t('reports.noReports')}</p>
            )}
          </div>
        </Card>

        <Card padding="lg" className="overflow-y-auto">
          {isLoading ? (
            <Skeleton className="h-48 w-full rounded-xl" />
          ) : displayedReport ? (
            <>
              <CardHeader
                title={displayedReport.patientName}
                subtitle={displayedReport.versionLabel}
                action={
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={scoreVariant(displayedReport.healthScore)}>
                      {displayedReport.healthScore}/100
                    </Badge>
                    <DropdownMenu
                      open={showDownloadMenu}
                      onClose={() => setShowDownloadMenu(false)}
                      trigger={
                        <Button
                          size="sm"
                          variant="outline"
                          isLoading={isExporting}
                          onClick={() => setShowDownloadMenu((open) => !open)}
                        >
                          <Download className="h-4 w-4" />
                          {t('reports.download')}
                          <ChevronDown className="h-3.5 w-3.5" />
                        </Button>
                      }
                    >
                      <DropdownItem icon={<FileText className="h-4 w-4" />} onClick={() => handleClientDownload('txt')}>
                        {t('reports.format.txt')}
                      </DropdownItem>
                      <DropdownItem icon={<FileJson className="h-4 w-4" />} onClick={() => handleClientDownload('json')}>
                        JSON
                      </DropdownItem>
                      <DropdownItem icon={<FileSpreadsheet className="h-4 w-4" />} onClick={() => handleClientDownload('csv')}>
                        CSV
                      </DropdownItem>
                      <DropdownItem icon={<FileText className="h-4 w-4" />} onClick={() => void handleServerExport('pdf')}>
                        PDF
                      </DropdownItem>
                      <DropdownItem icon={<FileSpreadsheet className="h-4 w-4" />} onClick={() => void handleServerExport('xlsx')}>
                        {t('reports.format.excel')}
                      </DropdownItem>
                      <DropdownItem icon={<FileType className="h-4 w-4" />} onClick={() => void handleServerExport('docx')}>
                        {t('reports.format.word')}
                      </DropdownItem>
                    </DropdownMenu>
                    {canManage && viewMode === 'current' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-500 hover:bg-red-500/10"
                        onClick={() => setShowDeleteModal(true)}
                      >
                        <Trash2 className="h-4 w-4" />
                        {t('reports.delete')}
                      </Button>
                    )}
                  </div>
                }
              />

              {versions.length > 0 && (
                <div className="mb-4 rounded-xl border border-[var(--border)] p-3">
                  <div className="mb-2 flex items-center gap-2 text-sm font-medium text-[var(--text)]">
                    <History className="h-4 w-4 text-primary-500" />
                    {t('reports.previousVersions')}
                  </div>
                  {isLoadingVersions ? (
                    <Skeleton className="h-10 w-full rounded-lg" />
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={selectCurrentVersion}
                        className={`rounded-lg border px-3 py-1.5 text-xs ${
                          viewMode === 'current'
                            ? 'border-primary-500/50 bg-primary-500/10 text-[var(--text)]'
                            : 'border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)]'
                        }`}
                      >
                        {t('reports.current')}
                      </button>
                      {versions.map((version) => (
                        <button
                          key={version.id}
                          type="button"
                          onClick={() => selectArchivedVersion(version.id)}
                          className={`rounded-lg border px-3 py-1.5 text-xs ${
                            selectedVersionId === version.id
                              ? 'border-primary-500/50 bg-primary-500/10 text-[var(--text)]'
                              : 'border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)]'
                          }`}
                        >
                          v{version.versionNumber} · {formatDate(version.archivedAt)} · {version.healthScore}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <p className="mb-4 text-sm text-[var(--text-muted)]">{displayedReport.summary}</p>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-sm font-medium text-[var(--text)]">{t('reports.risks')}</p>
                  <div className="space-y-1.5">
                    {displayedReport.riskFactors.map((risk) => (
                      <div key={risk} className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm text-[var(--text-muted)]">
                        {risk}
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium text-[var(--text)]">{t('reports.recommendations')}</p>
                  <div className="space-y-1.5">
                    {displayedReport.recommendations.map((item) => (
                      <div key={item} className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm text-[var(--text-muted)]">
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3">
                <p className="text-xs font-medium uppercase tracking-wide text-amber-600">{t('reports.legalNotice')}</p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">{displayedReport.disclaimer}</p>
              </div>
              <p className="mt-4 text-xs text-[var(--text-muted)]">
                {formatDate(displayedReport.createdAt)} · {displayedReport.provider}
              </p>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center text-[var(--text-muted)]">
              <FileText className="mb-2 h-8 w-8" />
              <p className="text-sm">{t('reports.selectReport')}</p>
            </div>
          )}
        </Card>
      </div>

      <Modal
        open={showDeleteModal}
        title={t('reports.deleteTitle')}
        onClose={() => setShowDeleteModal(false)}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setShowDeleteModal(false)}>
              {t('cancel')}
            </Button>
            <Button
              className="bg-red-600 text-white hover:bg-red-700"
              isLoading={isDeleting}
              onClick={() => void handleDeleteReport()}
            >
              {t('reports.deleteAction')}
            </Button>
          </div>
        }
      >
        <p className="text-sm text-[var(--text-muted)]">
          {t('reports.deleteConfirm')} <strong className="text-[var(--text)]">{selectedReport?.patientName}</strong>?
          {t('reports.deleteHint')}
        </p>
      </Modal>
    </AppLayout>
  );
}
