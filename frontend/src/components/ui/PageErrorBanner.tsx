import { useI18n } from '@/hooks/useI18n';

interface PageFeedbackProps {
  error?: string | null;
  onRetry?: () => void;
}

export function PageErrorBanner({ error, onRetry }: PageFeedbackProps) {
  const { t } = useI18n();

  if (!error) {
    return null;
  }

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--alert-error-border)] bg-[var(--alert-error-bg)] px-4 py-3 text-sm text-[var(--alert-error-text)]">
      <span>{error}</span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-xl bg-[var(--card-bg)] px-3 py-1.5 text-xs font-medium text-[var(--alert-error-text)] ring-1 ring-[var(--alert-error-border)] transition-colors hover:bg-[var(--surface-muted)]"
        >
          {t('retry')}
        </button>
      )}
    </div>
  );
}
