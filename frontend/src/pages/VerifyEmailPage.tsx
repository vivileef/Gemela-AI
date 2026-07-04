import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AuthLayout } from '@/layouts/AuthLayout';
import { authService } from '@/services/auth.service';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email') ?? '';
  const [isSending, setIsSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function resendEmail() {
    if (!email) {
      setError('No hay un correo asociado a esta solicitud.');
      return;
    }

    setIsSending(true);
    setError(null);
    setMessage(null);

    try {
      await authService.resendVerification(email);
      setMessage('Te enviamos un nuevo correo de verificación.');
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : 'No fue posible reenviar el correo.');
    } finally {
      setIsSending(false);
    }
  }

  return (
    <AuthLayout>
      <div className="mx-auto max-w-md text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-500/15 text-primary-400">
          <MailCheck className="h-7 w-7" />
        </div>

        <h1 className="mt-6 text-2xl font-bold text-[var(--text)]">Confirma tu correo</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          Enviamos un enlace de verificación a{' '}
          <span className="font-medium text-[var(--text)]">{email || 'tu correo'}</span>.
          Debes confirmarlo antes de acceder como médico.
        </p>

        {message && (
          <div className="mt-6 rounded-xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">{message}</div>
        )}
        {error && (
          <div className="mt-6 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-400">{error}</div>
        )}

        <div className="mt-8 space-y-3">
          <Button className="w-full" onClick={() => void resendEmail()} isLoading={isSending} disabled={!email}>
            Reenviar correo
          </Button>
          <Link
            to="/login"
            className="inline-flex w-full items-center justify-center rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-muted)]"
          >
            Ir a iniciar sesión
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
