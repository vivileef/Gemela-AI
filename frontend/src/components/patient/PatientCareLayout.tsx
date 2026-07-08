import type { ReactNode } from 'react';
import { useAuthStore } from '@/stores/auth.store';
import { PatientShell } from '@/components/patient/PatientShell';
import { PatientWelcomeHero } from '@/components/patient/PatientWelcomeHero';

interface PatientCareLayoutProps {
  children: ReactNode;
  hero?: {
    subtitle?: string;
    careMessage?: string;
  };
  className?: string;
}

export function PatientCareLayout({ children, hero, className }: PatientCareLayoutProps) {
  const user = useAuthStore((state) => state.user);
  const isPatient = user?.role === 'paciente';

  if (!isPatient) {
    return <>{children}</>;
  }

  return (
    <PatientShell className={className}>
      {hero ? (
        <PatientWelcomeHero
          name={user?.name}
          subtitle={hero.subtitle}
          careMessage={hero.careMessage}
        />
      ) : null}
      {children}
    </PatientShell>
  );
}
