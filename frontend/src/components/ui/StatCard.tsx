import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/useI18n';
import type { LucideIcon } from 'lucide-react';
import { TrendingUp } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: number;
  change: number;
  icon: LucideIcon;
  iconColor?: string;
  iconBg?: string;
}

export function StatCard({
  title,
  value,
  change,
  icon: Icon,
  iconColor = 'text-primary-600',
  iconBg = 'bg-primary-50',
}: StatCardProps) {
  const { t } = useI18n();
  const isPositive = change >= 0;

  return (
    <div className="rounded-[24px] border border-[var(--border)] bg-[var(--card-bg)] p-5 shadow-[var(--shadow-lg)] sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[var(--text-muted)]">{title}</p>
          <p className="mt-3 text-3xl font-semibold leading-none text-[var(--text)] sm:text-4xl">{value}</p>
          <div
            className={cn(
              'mt-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium',
              isPositive
                ? 'bg-[var(--metric-positive-bg)] text-[var(--metric-positive-text)]'
                : 'bg-[var(--metric-negative-bg)] text-[var(--metric-negative-text)]',
            )}
          >
            <TrendingUp className={cn('h-3.5 w-3.5', !isPositive && 'rotate-180')} />
            <span>
              {isPositive ? '+' : ''}
              {change} {t('thisMonth')}
            </span>
          </div>
        </div>
        <div className={cn('rounded-2xl border border-[var(--border)] p-3.5 shadow-inner', iconBg)}>
          <Icon className={cn('h-5 w-5 sm:h-6 sm:w-6', iconColor)} />
        </div>
      </div>
    </div>
  );
}
