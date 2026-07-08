import { useAuthStore } from '@/stores/auth.store';

export function useIsPatient() {
  return useAuthStore((state) => state.user?.role === 'paciente');
}
