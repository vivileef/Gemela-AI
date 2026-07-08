import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

interface PatientEmptyStateProps {
  title: string;
  description: string;
  icon: LucideIcon;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
  className?: string;
  children?: ReactNode;
}

export function PatientEmptyState({
  title,
  description,
  icon: Icon,
  actionLabel,
  actionTo,
  onAction,
  className,
  children,
}: PatientEmptyStateProps) {
  return (
    <div
      className={cn(
        'patient-empty-state flex min-h-[200px] flex-col items-center justify-center rounded-[24px] border border-dashed border-[var(--patient-border)] bg-[var(--patient-chip-bg)] px-6 py-8 text-center',
        className,
      )}
    >
      <span className="patient-soft-pop inline-flex rounded-2xl bg-[var(--patient-icon-bg)] p-3 text-[var(--patient-accent-text)]">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <p className="mt-4 text-base font-semibold text-[var(--text)]">{title}</p>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--text-muted)]">{description}</p>
      {children}
      {actionLabel && actionTo ? (
        <Link to={actionTo} className="mt-5">
          <Button size="sm" variant="secondary">
            {actionLabel}
          </Button>
        </Link>
      ) : null}
      {actionLabel && onAction && !actionTo ? (
        <Button size="sm" variant="secondary" className="mt-5" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
