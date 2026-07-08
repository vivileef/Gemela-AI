import { CheckCircle2, Heart, Info, X, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/useI18n';
import { useToastStore, type ToastTone } from '@/stores/toast.store';

const toneStyles: Record<ToastTone, string> = {
  warm: 'border-[var(--patient-border)] bg-[var(--patient-card-bg)] text-[var(--text)]',
  success: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200',
  info: 'border-primary-500/30 bg-primary-500/10 text-primary-800 dark:text-primary-200',
  error: 'border-red-500/30 bg-red-500/10 text-red-800 dark:text-red-200',
};

function ToastIcon({ tone }: { tone: ToastTone }) {
  if (tone === 'success') return <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />;
  if (tone === 'error') return <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />;
  if (tone === 'info') return <Info className="h-4 w-4 shrink-0" aria-hidden="true" />;
  return <Heart className="h-4 w-4 shrink-0 text-[var(--patient-heart)]" aria-hidden="true" />;
}

export function ToastContainer() {
  const { t } = useI18n();
  const toasts = useToastStore((state) => state.toasts);
  const dismiss = useToastStore((state) => state.dismiss);

  if (!toasts.length) {
    return null;
  }

  return (
    <div
      className="pointer-events-none fixed bottom-20 right-5 z-[120] flex w-[min(92vw,22rem)] flex-col gap-2 sm:bottom-6 sm:right-24"
      aria-live="polite"
      aria-relevant="additions"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'patient-toast-enter pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3 shadow-[var(--shadow-lg)] backdrop-blur-sm',
            toneStyles[toast.tone],
          )}
          role="status"
        >
          <ToastIcon tone={toast.tone} />
          <p className="flex-1 text-sm leading-relaxed">{toast.message}</p>
          <button
            type="button"
            onClick={() => dismiss(toast.id)}
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-black/5 dark:hover:bg-white/10"
            aria-label={t('a11y.dismissNotification')}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
