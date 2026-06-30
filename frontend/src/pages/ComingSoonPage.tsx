import { Construction } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '@/layouts/AuthLayout';

interface ComingSoonPageProps {
  title: string;
  phase: number;
  description: string;
}

export function ComingSoonPage({ title, phase, description }: ComingSoonPageProps) {
  return (
    <AuthLayout>
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-50">
          <Construction className="h-8 w-8 text-primary-600" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="mt-2 text-sm text-slate-500">{description}</p>
        <span className="mt-4 inline-block rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
          Disponible en Fase {phase}
        </span>
        <p className="mt-6">
          <Link to="/login" className="text-sm font-medium text-primary-600 hover:text-primary-700">
            ← Volver al inicio de sesión
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
