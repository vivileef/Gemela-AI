import { apiFetch, ApiError } from '@/lib/api';
import { getAuthToken, mapServiceError } from '@/services/service.utils';
import type { DigitalTwinSummary, HistoryCategory, Patient } from '@/types';

export class PatientsServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PatientsServiceError';
  }
}

interface PatientInput {
  fullName: string;
  age: number;
  weightKg: number;
  heightCm: number;
  bloodPressure: string;
  medicalHistorySummary: string;
  medications: string[];
  allergies: string[];
  menstrualCycle: {
    regular: boolean;
    lastPeriod: string;
    cycleLength: number;
  };
  pregnancies: number;
  observations: string;
  contactEmail?: string;
}

type SelfPatientInput = Omit<PatientInput, 'contactEmail'> & {
  profileCompleted?: boolean;
};

interface HistoryInput {
  date: string;
  category: HistoryCategory;
  title: string;
  notes: string;
}

export const PATIENTS_CHANGED_EVENT = 'gemela:patients-changed';

const PATIENTS_CHANGED_STORAGE_KEY = 'gemela:patients-changed-at';

export function isPatientsChangedStorageEvent(event: StorageEvent): boolean {
  return event.key === PATIENTS_CHANGED_STORAGE_KEY;
}

function notifyPatientsChanged(): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.dispatchEvent(new Event(PATIENTS_CHANGED_EVENT));

  try {
    window.localStorage.setItem(PATIENTS_CHANGED_STORAGE_KEY, Date.now().toString());
  } catch {
    // Algunos navegadores bloquean localStorage; el evento local mantiene la UI sincronizada.
  }
}

class PatientsService {
  async listPatients(): Promise<Patient[]> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para ver los pacientes.');
    }

    try {
      return await apiFetch<Patient[]>('/api/patients', { token });
    } catch (error) {
      mapServiceError(error, 'No fue posible cargar los pacientes.', PatientsServiceError);
    }
  }

  async getPatient(patientId: string): Promise<Patient | undefined> {
    const token = getAuthToken();

    if (!token) {
      return undefined;
    }

    try {
      return await apiFetch<Patient>(`/api/patients/${patientId}`, { token });
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        return undefined;
      }

      mapServiceError(error, 'No fue posible cargar el paciente.', PatientsServiceError);
    }
  }

  async getMyProfile(): Promise<Patient> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para ver tu perfil clínico.');
    }

    try {
      return await apiFetch<Patient>('/api/patients/me', { token });
    } catch (error) {
      mapServiceError(error, 'No fue posible cargar tu perfil clínico.', PatientsServiceError);
    }
  }

  async updateMyProfile(input: SelfPatientInput): Promise<Patient> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para actualizar tu perfil clínico.');
    }

    try {
      const patient = await apiFetch<Patient>('/api/patients/me', {
        method: 'PATCH',
        token,
        body: input,
      });

      notifyPatientsChanged();
      return patient;
    } catch (error) {
      mapServiceError(error, 'No fue posible guardar tu perfil clínico.', PatientsServiceError);
    }
  }

  async savePatient(input: PatientInput, patientId?: string): Promise<Patient> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para guardar pacientes.');
    }

    try {
      if (patientId) {
        const patient = await apiFetch<Patient>(`/api/patients/${patientId}`, {
          method: 'PUT',
          token,
          body: input,
        });

        notifyPatientsChanged();
        return patient;
      }

      const patient = await apiFetch<Patient>('/api/patients', {
        method: 'POST',
        token,
        body: input,
      });

      notifyPatientsChanged();
      return patient;
    } catch (error) {
      mapServiceError(error, 'No fue posible guardar el paciente.', PatientsServiceError);
    }
  }

  async deletePatient(patientId: string): Promise<void> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para eliminar pacientes.');
    }

    try {
      await apiFetch<void>(`/api/patients/${patientId}`, {
        method: 'DELETE',
        token,
      });
      notifyPatientsChanged();
    } catch (error) {
      mapServiceError(error, 'No fue posible eliminar el paciente.', PatientsServiceError);
    }
  }

  async addHistoryEntry(patientId: string, input: HistoryInput): Promise<Patient> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para registrar historial.');
    }

    try {
      const patient = await apiFetch<Patient>(`/api/patients/${patientId}/history`, {
        method: 'POST',
        token,
        body: input,
      });

      notifyPatientsChanged();
      return patient;
    } catch (error) {
      mapServiceError(error, 'No fue posible registrar el historial.', PatientsServiceError);
    }
  }

  async getTwinSummary(patientId: string): Promise<DigitalTwinSummary> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para ver la gemela digital.');
    }

    try {
      return await apiFetch<DigitalTwinSummary>(`/api/patients/${patientId}/twin-summary`, { token });
    } catch (error) {
      mapServiceError(error, 'No fue posible cargar la gemela digital.', PatientsServiceError);
    }
  }
}

export const patientsService = new PatientsService();
