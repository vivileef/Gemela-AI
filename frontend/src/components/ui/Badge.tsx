import { cn } from '@/lib/utils';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  success: 'bg-[var(--badge-success-bg)] text-[var(--badge-success-text)] ring-[var(--badge-success-text)]/20',
  warning: 'bg-[var(--badge-warning-bg)] text-[var(--badge-warning-text)] ring-[var(--badge-warning-text)]/20',
  danger: 'bg-[var(--badge-danger-bg)] text-[var(--badge-danger-text)] ring-[var(--badge-danger-text)]/20',
  info: 'bg-[var(--badge-info-bg)] text-[var(--badge-info-text)] ring-[var(--badge-info-text)]/20',
  neutral: 'bg-[var(--badge-neutral-bg)] text-[var(--badge-neutral-text)] ring-[var(--badge-neutral-text)]/20',
};

export function Badge({ children, variant = 'neutral', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        variantStyles[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
