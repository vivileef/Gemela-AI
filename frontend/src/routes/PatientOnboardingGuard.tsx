import { useCallback, useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthLoadingScreen } from '@/components/AuthLoadingScreen';
import { patientNeedsOnboarding } from '@/lib/patient-onboarding';
import { isPatientsChangedStorageEvent, PATIENTS_CHANGED_EVENT, patientsService } from '@/services/patients.service';
import { useAuthStore } from '@/stores/auth.store';

export function PatientOnboardingGuard() {
  const user = useAuthStore((state) => state.user);
  const location = useLocation();
  const [needsOnboarding, setNeedsOnboarding] = useState<boolean | null>(null);

  const refreshStatus = useCallback(async () => {
    if (user?.role !== 'paciente') {
      setNeedsOnboarding(false);
      return;
    }

    try {
      const profile = await patientsService.getMyProfile();
      setNeedsOnboarding(patientNeedsOnboarding(profile));
    } catch {
      setNeedsOnboarding(true);
    }
  }, [user?.role]);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus, user?.id]);

  useEffect(() => {
    const handlePatientsChanged = () => {
      if (user?.role === 'paciente') {
        setNeedsOnboarding(false);
      }
      void refreshStatus();
    };

    const handleStorage = (event: StorageEvent) => {
      if (isPatientsChangedStorageEvent(event)) {
        void refreshStatus();
      }
    };

    window.addEventListener(PATIENTS_CHANGED_EVENT, handlePatientsChanged);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener(PATIENTS_CHANGED_EVENT, handlePatientsChanged);
      window.removeEventListener('storage', handleStorage);
    };
  }, [refreshStatus, user?.role]);

  if (user?.role !== 'paciente') {
    return <Outlet />;
  }

  if (needsOnboarding === null) {
    return <AuthLoadingScreen />;
  }

  if (needsOnboarding && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }

  if (!needsOnboarding && location.pathname === '/onboarding') {
    return <Navigate to="/my-health" replace />;
  }

  return <Outlet />;
}
