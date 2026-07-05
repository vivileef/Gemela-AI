import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Stethoscope, UserRound } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useI18n } from '@/hooks/useI18n';
import { AuthLayout } from '@/layouts/AuthLayout';
import { useAuthStore } from '@/stores/auth.store';
import type { UserRole } from '@/types';

type RegisterForm = {
  fullName: string;
  email: string;
  password: string;
  role: 'medico' | 'paciente';
};
type PublicRole = Exclude<UserRole, 'admin'>;

function parseRole(value: string | undefined): PublicRole | null {
  if (value === 'medico' || value === 'paciente') {
    return value;
  }
  return null;
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { role: roleParam } = useParams<{ role?: string }>();
  const selectedRole = parseRole(roleParam);
  const { register: registerUser, isLoading, error, clearError } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const { t } = useI18n();

  const registerSchema = useMemo(
    () =>
      z.object({
        fullName: z.string().trim().min(3, t('validation.name')),
        email: z.string().email(t('validation.email')),
        password: z.string().min(8, t('validation.password')),
        role: z.enum(['medico', 'paciente']),
      }),
    [t],
  );

  const roleConfig: Record<
    PublicRole,
    { labelKey: 'auth.roleDoctor' | 'auth.rolePatient'; titleKey: 'auth.registerDoctor' | 'auth.registerPatient'; descKey: 'auth.registerDoctorDesc' | 'auth.registerPatientDesc'; placeholder: string; icon: typeof Stethoscope }
  > = {
    medico: {
      labelKey: 'auth.roleDoctor',
      titleKey: 'auth.registerDoctor',
      descKey: 'auth.registerDoctorDesc',
      placeholder: 'Dra. Ana Torres',
      icon: Stethoscope,
    },
    paciente: {
      labelKey: 'auth.rolePatient',
      titleKey: 'auth.registerPatient',
      descKey: 'auth.registerPatientDesc',
      placeholder: 'María José García',
      icon: UserRound,
    },
  };

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      role: selectedRole ?? 'medico',
    },
  });

  useEffect(() => {
    if (selectedRole) {
      setValue('role', selectedRole);
    }
  }, [selectedRole, setValue]);

  const onSubmit = async (data: RegisterForm) => {
    clearError();
    try {
      const response = await registerUser({ ...data, role: selectedRole ?? data.role });
      if (response.emailConfirmationRequired) {
        navigate(`/verify-email?email=${encodeURIComponent(data.email)}`);
        return;
      }

      const role = selectedRole ?? data.role;
      if (role === 'paciente') {
        navigate('/onboarding');
        return;
      }

      navigate('/dashboard');
    } catch {
      // Error handled in store
    }
  };

  if (!selectedRole) {
    return (
      <AuthLayout>
        <div className="mb-8 lg:hidden">
          <p className="text-2xl font-bold text-primary-600">GemelaAI</p>
          <p className="text-sm text-[var(--text-muted)]">{t('brand.tagline')}</p>
        </div>

        <h1 className="text-2xl font-bold text-[var(--text)]">{t('auth.createAccountTitle')}</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">{t('auth.chooseRole')}</p>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(Object.keys(roleConfig) as PublicRole[]).map((role) => {
            const config = roleConfig[role];
            const Icon = config.icon;

            return (
              <Link
                key={role}
                to={`/register/${role}`}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-5 transition-colors hover:border-primary-500/40 hover:bg-[var(--accent-soft)]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mt-4 font-semibold text-[var(--text)]">{t(config.labelKey)}</p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">{t(config.descKey)}</p>
              </Link>
            );
          })}
        </div>

        <p className="mt-6 text-center text-sm text-[var(--text-muted)]">
          {t('auth.hasAccount')}{' '}
          <Link to="/login" className="font-medium text-primary-500 hover:text-primary-400">
            {t('auth.goLogin')}
          </Link>
        </p>
      </AuthLayout>
    );
  }

  const config = roleConfig[selectedRole];

  return (
    <AuthLayout>
      <div className="mb-8 lg:hidden">
        <p className="text-2xl font-bold text-primary-600">GemelaAI</p>
        <p className="text-sm text-[var(--text-muted)]">{t('brand.tagline')}</p>
      </div>

      <Link to="/register" className="text-sm font-medium text-primary-500 hover:text-primary-400">
        {t('auth.backToRole')}
      </Link>

      <h1 className="mt-4 text-2xl font-bold text-[var(--text)]">{t(config.titleKey)}</h1>
      <p className="mt-1 text-sm text-[var(--text-muted)]">{t(config.descKey)}</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
        <Input
          label={t('auth.fullName')}
          placeholder={config.placeholder}
          error={errors.fullName?.message}
          {...register('fullName')}
        />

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

        {error && (
          <div className="rounded-xl border border-[var(--alert-error-border)] bg-[var(--alert-error-bg)] px-4 py-3 text-sm text-[var(--alert-error-text)]">
            {error}
          </div>
        )}

        <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
          {t('auth.createAs')} {t(config.labelKey).toLowerCase()}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--text-muted)]">
        {t('auth.hasAccount')}{' '}
        <Link to="/login" className="font-medium text-primary-500 hover:text-primary-400">
          {t('auth.goLogin')}
        </Link>
      </p>
    </AuthLayout>
  );
}
