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
  iconColor = 'text-primary-600 dark:text-primary-300',
  iconBg = 'bg-primary-50 dark:bg-primary-500/15',
}: PatientMetricCardProps) {
  return (
    <div className="patient-metric-card rounded-[24px] border border-[var(--border)] bg-[var(--card-bg)] p-5 shadow-[var(--shadow-lg)] sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[var(--text-muted)]">{title}</p>
          <p className="mt-3 text-3xl font-semibold leading-none text-[var(--text)] sm:text-4xl">{value}</p>
          {subtitle ? (
            <p className="mt-3 text-xs font-medium text-[var(--text-muted)]">{subtitle}</p>
          ) : null}
        </div>
        <div className={cn('rounded-2xl border border-[var(--border)] p-3.5 shadow-inner', iconBg)}>
          <Icon className={cn('h-5 w-5 sm:h-6 sm:w-6', iconColor)} />
        </div>
      </div>
    </div>
  );
}
