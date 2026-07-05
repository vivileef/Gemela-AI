import { useI18n } from '@/hooks/useI18n';

export function AuthLoadingScreen() {
  const { t } = useI18n();

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--app-bg)]">
      <div className="text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
        <p className="mt-4 text-sm text-[var(--text-muted)]">{t('auth.checkingSession')}</p>
      </div>
    </div>
  );
}
