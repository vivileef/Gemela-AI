interface PageFeedbackProps {
  error?: string | null;
  onRetry?: () => void;
}

export function PageErrorBanner({ error, onRetry }: PageFeedbackProps) {
  if (!error) {
    return null;
  }

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
      <span>{error}</span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-xl bg-white px-3 py-1.5 text-xs font-medium text-red-700 ring-1 ring-red-200 transition-colors hover:bg-red-50"
        >
          Reintentar
        </button>
      )}
    </div>
  );
}
