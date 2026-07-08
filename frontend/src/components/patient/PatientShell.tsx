import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface PatientShellProps {
  children: ReactNode;
  className?: string;
}

export function PatientShell({ children, className }: PatientShellProps) {
  return (
    <div className={cn('patient-care-shell space-y-5', className)}>
      <div className="patient-care-glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 opacity-80" aria-hidden="true" />
      {children}
    </div>
  );
}
