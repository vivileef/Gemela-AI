import type { LucideIcon } from 'lucide-react';

interface DashboardEmptyStateProps {
  title: string;
  description: string;
  icon: LucideIcon;
}

export function DashboardEmptyState({ title, description, icon: Icon }: DashboardEmptyStateProps) {
  return (
    <div className="flex min-h-[180px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface-muted)] px-6 text-center">
      <span className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--card-bg)] p-2 text-[var(--text-muted)]">
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-semibold text-[var(--text)]">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-[var(--text-muted)]">{description}</p>
    </div>
  );
}
