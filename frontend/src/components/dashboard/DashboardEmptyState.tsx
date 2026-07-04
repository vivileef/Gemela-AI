import type { LucideIcon } from 'lucide-react';

interface DashboardEmptyStateProps {
  title: string;
  description: string;
  icon: LucideIcon;
}

export function DashboardEmptyState({
  title,
  description,
  icon: Icon,
}: DashboardEmptyStateProps) {
  return (
    <div className="flex min-h-[180px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-6 text-center">
      <span className="inline-flex rounded-xl border border-slate-200 bg-white p-2 text-slate-400">
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-semibold text-slate-700">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>
    </div>
  );
}
