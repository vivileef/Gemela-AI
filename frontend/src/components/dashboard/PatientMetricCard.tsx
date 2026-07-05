import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

interface PatientMetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  iconColor?: string;
  iconBg?: string;
}

export function PatientMetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconColor = 'text-primary-600',
  iconBg = 'bg-primary-50',
}: PatientMetricCardProps) {
  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white p-5 shadow-[0_10px_30px_rgba(15,23,42,0.04)] sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-3xl font-semibold leading-none text-slate-900 sm:text-4xl">{value}</p>
          {subtitle ? (
            <p className="mt-3 text-xs font-medium text-slate-500">{subtitle}</p>
          ) : null}
        </div>
        <div className={cn('rounded-2xl border border-white/80 p-3.5 shadow-inner', iconBg)}>
          <Icon className={cn('h-5 w-5 sm:h-6 sm:w-6', iconColor)} />
        </div>
      </div>
    </div>
  );
}
