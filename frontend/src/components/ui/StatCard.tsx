import { cn } from '@/lib/utils';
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
  const isPositive = change >= 0;

  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white p-5 shadow-[0_10px_30px_rgba(15,23,42,0.04)] sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-3xl font-semibold leading-none text-slate-900 sm:text-4xl">{value}</p>
          <div
            className={cn(
              'mt-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium',
              isPositive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700',
            )}
          >
            <TrendingUp className={cn('h-3.5 w-3.5', !isPositive && 'rotate-180')} />
            <span>
              {isPositive ? '+' : ''}
              {change} este mes
            </span>
          </div>
        </div>
        <div className={cn('rounded-2xl border border-white/80 p-3.5 shadow-inner', iconBg)}>
          <Icon className={cn('h-5 w-5 sm:h-6 sm:w-6', iconColor)} />
        </div>
      </div>
    </div>
  );
}
