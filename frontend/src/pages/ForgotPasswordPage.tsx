import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/hooks/useI18n';
import { AuthLayout } from '@/layouts/AuthLayout';
import { authService } from '@/services/auth.service';

type ForgotForm = {
  email: string;
};

export function ForgotPasswordPage() {
  const { t } = useI18n();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const schema = useMemo(
    () =>
      z.object({
        email: z.string().email(t('validation.email')),
      }),
    [t],
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotForm>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (data: ForgotForm) => {
    setIsLoading(true);
    setError(null);

    try {
      await authService.requestPasswordReset(data.email);
      setSent(true);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t('auth.forgotPasswordError'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout>
      <Link
        to="/login"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-500"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('auth.backToLogin')}
      </Link>

      <h1 className="text-2xl font-bold text-[var(--text)]">{t('auth.forgotPasswordTitle')}</h1>
      <p className="mt-1 text-sm text-[var(--text-muted)]">{t('auth.forgotPasswordSubtitle')}</p>

      {sent ? (
        <div className="mt-8 rounded-xl border border-[var(--alert-success-text)]/30 bg-[var(--alert-success-bg)] px-4 py-4 text-sm text-[var(--alert-success-text)]">
          {t('auth.forgotPasswordSent')}
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
          <Input
            label={t('auth.email')}
            type="email"
            placeholder="tu@email.com"
            error={errors.email?.message}
            {...register('email')}
          />

          {error && (
            <div className="rounded-xl border border-[var(--alert-error-border)] bg-[var(--alert-error-bg)] px-4 py-3 text-sm text-[var(--alert-error-text)]">
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
            {t('auth.sendResetLink')}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
