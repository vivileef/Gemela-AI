import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PatientCareCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  tone?: 'warm' | 'calm' | 'support';
  className?: string;
  children?: ReactNode;
}

const toneStyles = {
  warm: 'border-[var(--patient-border)] bg-[var(--patient-card-bg)]',
  calm: 'border-emerald-500/20 bg-emerald-500/8 dark:border-emerald-400/25 dark:bg-emerald-500/12',
  support: 'border-rose-400/25 bg-rose-400/8 dark:border-rose-400/30 dark:bg-rose-400/12',
};

export function PatientCareCard({
  title,
  description,
  icon: Icon,
  tone = 'warm',
  className,
  children,
}: PatientCareCardProps) {
  return (
    <article
      className={cn(
        'rounded-[24px] border p-5 shadow-[var(--patient-shadow)] sm:p-6',
        toneStyles[tone],
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span className="rounded-2xl bg-[var(--patient-icon-bg)] p-3 text-[var(--patient-accent-text)]">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-[var(--text)]">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-[var(--text-muted)]">{description}</p>
        </div>
      </div>
      {children ? <div className="mt-4">{children}</div> : null}
    </article>
  );
}
