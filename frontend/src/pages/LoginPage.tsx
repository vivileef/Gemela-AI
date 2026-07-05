import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AuthLayout } from '@/layouts/AuthLayout';
import { resolvePostAuthRoute } from '@/lib/post-auth';
import { useAuthStore } from '@/stores/auth.store';

const loginSchema = z.object({
  email: z.string().email('Ingresa un email válido'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
  rememberMe: z.boolean().optional(),
});

type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const verified = searchParams.get('verified') === '1';
  const { login, isLoading, error, clearError } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);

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
      label: 'Entrar como médico',
      email: 'ana.torres@gemela.ai',
      password: 'demo1234',
      helper: 'Dra. Ana Torres',
    },
    {
      label: 'Entrar como paciente',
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
      <div className="mb-8 lg:hidden">
        <p className="text-2xl font-bold text-primary-700">GemelaAI</p>
        <p className="text-sm text-slate-500">Gemelas Digitales</p>
      </div>

      <h1 className="text-2xl font-bold text-slate-900">Iniciar sesión</h1>
      <p className="mt-1 text-sm text-slate-500">
        Accede a tu panel de gemelas digitales
      </p>

      {verified && (
        <div className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          Correo verificado correctamente. Ya puedes iniciar sesión.
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
        <Input
          label="Email"
          type="email"
          placeholder="tu@email.com"
          error={errors.email?.message}
          {...register('email')}
        />

        <div className="relative">
          <Input
            label="Contraseña"
            type={showPassword ? 'text' : 'password'}
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password')}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-[34px] text-slate-400 hover:text-slate-600"
            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
              {...register('rememberMe')}
            />
            Recordarme
          </label>
          <Link
            to="/forgot-password"
            className="text-sm font-medium text-primary-600 hover:text-primary-700"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
          Iniciar sesión
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--text-muted)]">
        ¿No tienes cuenta?{' '}
        <Link to="/register/medico" className="font-medium text-primary-500 hover:text-primary-400">
          Registro médico
        </Link>
        {' · '}
        <Link to="/register/paciente" className="font-medium text-primary-500 hover:text-primary-400">
          Registro paciente
        </Link>
      </p>

      <div className="mt-8 space-y-3 rounded-2xl bg-primary-50/80 p-4 text-xs text-primary-700 ring-1 ring-primary-100">
        <p className="font-semibold">Acceso demo</p>
        <p>
          Usa las credenciales creadas con <code className="rounded bg-white px-1">npm run seed:demo</code> en el
          backend, o regístrate con un nuevo usuario.
        </p>
        <div className="space-y-2">
          {demoAccounts.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => fillDemoAccount(account.email, account.password)}
              className="flex w-full items-center justify-between rounded-xl border border-primary-100 bg-white px-3 py-2 text-left text-xs text-slate-700 transition-colors hover:bg-primary-50"
            >
              <span>
                <span className="block font-medium text-slate-900">{account.label}</span>
                <span className="block text-slate-500">{account.helper}</span>
              </span>
              <span className="rounded-full bg-primary-100 px-2 py-1 font-medium text-primary-700">Demo</span>
            </button>
          ))}
        </div>
      </div>
    </AuthLayout>
  );
}
