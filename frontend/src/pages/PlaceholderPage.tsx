import { Construction } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Card } from '@/components/ui/Card';

interface PlaceholderPageProps {
  title: string;
  phase: number;
  description: string;
}

export function PlaceholderPage({ title, phase, description }: PlaceholderPageProps) {
  return (
    <AppLayout title={title}>
      <Card className="flex flex-col items-center justify-center py-20 text-center">
        <div className="mb-4 rounded-full bg-primary-50 p-4">
          <Construction className="h-8 w-8 text-primary-600" />
        </div>
        <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
        <p className="mt-2 max-w-md text-sm text-slate-500">{description}</p>
        <span className="mt-4 rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
          Disponible en Fase {phase}
        </span>
      </Card>
    </AppLayout>
  );
}
