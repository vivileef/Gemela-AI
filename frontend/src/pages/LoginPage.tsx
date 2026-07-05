import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Globe } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/hooks/useI18n';
import { AuthLayout } from '@/layouts/AuthLayout';
import { resolvePostAuthRoute } from '@/lib/post-auth';
import { useAuthStore } from '@/stores/auth.store';
import { useSettingsStore } from '@/stores/settings.store';
import type { AppLanguage } from '@/types';

type LoginForm = {
  email: string;
  password: string;
  rememberMe?: boolean;
};

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const verified = searchParams.get('verified') === '1';
  const reset = searchParams.get('reset') === '1';
  const { login, isLoading, error, clearError } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const { t, language } = useI18n();
  const setLanguageLocally = useSettingsStore((s) => s.setLanguageLocally);

  const loginSchema = useMemo(
    () =>
      z.object({
        email: z.string().email(t('validation.email')),
        password: z.string().min(8, t('validation.password')),
        rememberMe: z.boolean().optional(),
      }),
    [t],
  );

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  });

  const demoAccounts = [
    {
      label: t('auth.loginAsDoctor'),
      email: 'ana.torres@gemela.ai',
      password: 'demo1234',
      helper: 'Dra. Ana Torres',
    },
    {
      label: t('auth.loginAsPatient'),
      email: 'maria.garcia@gemela.ai',
      password: 'paciente1234',
      helper: 'María José García',
    },
  ];

  const fillDemoAccount = (email: string, password: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', password, { shouldValidate: true });
  };

  const onSubmit = async (data: LoginForm) => {
    clearError();
    try {
      await login(data);
      const user = useAuthStore.getState().user;
      const nextRoute = await resolvePostAuthRoute(user?.role);
      navigate(nextRoute);
    } catch {
      // Error handled in store
    }
  };

  return (
    <AuthLayout>
      <div className="mb-4 flex justify-end gap-2">
        {(['es', 'en'] as AppLanguage[]).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setLanguageLocally(option)}
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium ${
              language === option
                ? 'border-primary-500/50 bg-primary-500/15 text-primary-600 dark:text-primary-300'
                : 'border-[var(--border)] text-[var(--text-muted)]'
            }`}
          >
            <Globe className="h-3 w-3" />
            {option === 'es' ? 'ES' : 'EN'}
          </button>
        ))}
      </div>

      <div className="mb-8 lg:hidden">
        <p className="text-2xl font-bold text-primary-600">GemelaAI</p>
        <p className="text-sm text-[var(--text-muted)]">{t('brand.tagline')}</p>
      </div>

      <h1 className="text-2xl font-bold text-[var(--text)]">{t('auth.login')}</h1>
      <p className="mt-1 text-sm text-[var(--text-muted)]">{t('auth.loginSubtitle')}</p>

      {verified && (
        <div className="mt-4 rounded-xl border border-[var(--alert-success-text)]/30 bg-[var(--alert-success-bg)] px-4 py-3 text-sm text-[var(--alert-success-text)]">
          {t('auth.verified')}
        </div>
      )}

      {reset && (
        <div className="mt-4 rounded-xl border border-[var(--alert-success-text)]/30 bg-[var(--alert-success-bg)] px-4 py-3 text-sm text-[var(--alert-success-text)]">
          {t('auth.passwordChanged')}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
        <Input
          label={t('auth.email')}
          type="email"
          placeholder="tu@email.com"
          error={errors.email?.message}
          {...register('email')}
        />

        <div className="relative">
          <Input
            label={t('auth.password')}
            type={showPassword ? 'text' : 'password'}
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password')}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-[34px] text-[var(--text-muted)] hover:text-[var(--text)]"
            aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-[var(--border)] text-primary-600 focus:ring-primary-500"
              {...register('rememberMe')}
            />
            {t('auth.rememberMe')}
          </label>
          <Link
            to="/forgot-password"
            className="text-sm font-medium text-primary-600 hover:text-primary-500"
          >
            {t('auth.forgotPassword')}
          </Link>
        </div>

        {error && (
          <div className="rounded-xl border border-[var(--alert-error-border)] bg-[var(--alert-error-bg)] px-4 py-3 text-sm text-[var(--alert-error-text)]">
            {error}
          </div>
        )}

        <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
          {t('auth.login')}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--text-muted)]">
        {t('auth.noAccount')}{' '}
        <Link to="/register/medico" className="font-medium text-primary-500 hover:text-primary-400">
          {t('auth.medicalRegister')}
        </Link>
        {' · '}
        <Link to="/register/paciente" className="font-medium text-primary-500 hover:text-primary-400">
          {t('auth.patientRegister')}
        </Link>
      </p>

      <div className="mt-8 space-y-3 rounded-2xl border border-primary-500/20 bg-primary-500/10 p-4 text-xs text-primary-700 dark:text-primary-200">
        <p className="font-semibold">{t('auth.demoAccess')}</p>
        <p>{t('auth.demoHint')}</p>
        <div className="space-y-2">
          {demoAccounts.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => fillDemoAccount(account.email, account.password)}
              className="flex w-full items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--card-bg)] px-3 py-2 text-left text-xs text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)]"
            >
              <span>
                <span className="block font-medium">{account.label}</span>
                <span className="block text-[var(--text-muted)]">{account.helper}</span>
              </span>
              <span className="rounded-full bg-primary-500/15 px-2 py-1 font-medium text-primary-600 dark:text-primary-300">
                {t('demo')}
              </span>
            </button>
          ))}
        </div>
      </div>
    </AuthLayout>
  );
}
