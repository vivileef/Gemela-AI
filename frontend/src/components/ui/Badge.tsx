import { cn } from '@/lib/utils';

type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  success: 'bg-green-50 text-green-700 ring-green-600/20',
  warning: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  danger: 'bg-red-50 text-red-700 ring-red-600/20',
  info: 'bg-primary-50 text-primary-700 ring-primary-600/20',
  neutral: 'bg-slate-50 text-slate-600 ring-slate-500/20',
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

export function statusToBadgeVariant(
  status: 'completed' | 'pending' | 'in_progress',
): BadgeVariant {
  const map = {
    completed: 'success' as const,
    pending: 'warning' as const,
    in_progress: 'info' as const,
  };
  return map[status];
}

export function statusToLabel(
  status: 'completed' | 'pending' | 'in_progress',
): string {
  const map = {
    completed: 'Completado',
    pending: 'Pendiente',
    in_progress: 'En proceso',
  };
  return map[status];
}
