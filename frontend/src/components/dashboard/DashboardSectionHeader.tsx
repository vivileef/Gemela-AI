import type { LucideIcon } from 'lucide-react';

interface DashboardSectionHeaderProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  countLabel?: string;
}

export function DashboardSectionHeader({
  title,
  subtitle,
  icon: Icon,
  countLabel,
}: DashboardSectionHeaderProps) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold text-[var(--text)] sm:text-lg">{title}</h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">{subtitle}</p>
      </div>

      <div className="flex items-center gap-2">
        {countLabel && (
          <span className="hidden rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] sm:inline-flex">
            {countLabel}
          </span>
        )}
        <span className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-2 text-[var(--text-muted)]">
          <Icon className="h-4 w-4" />
        </span>
      </div>
    </div>
  );
}
