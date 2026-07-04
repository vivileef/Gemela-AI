import { apiFetch, ApiError } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';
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
}

interface HistoryInput {
  date: string;
  category: HistoryCategory;
  title: string;
  notes: string;
}

function getAuthToken(): string | null {
  return useAuthStore.getState().token;
}

function mapApiError(error: unknown, fallback: string): never {
  if (error instanceof ApiError) {
    throw new PatientsServiceError(error.message);
  }

  if (error instanceof Error) {
    throw new PatientsServiceError(error.message);
  }

  throw new PatientsServiceError(fallback);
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
      mapApiError(error, 'No fue posible cargar los pacientes.');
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

      mapApiError(error, 'No fue posible cargar el paciente.');
    }
  }

  async savePatient(input: PatientInput, patientId?: string): Promise<Patient> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para guardar pacientes.');
    }

    try {
      if (patientId) {
        return await apiFetch<Patient>(`/api/patients/${patientId}`, {
          method: 'PUT',
          token,
          body: input,
        });
      }

      return await apiFetch<Patient>('/api/patients', {
        method: 'POST',
        token,
        body: input,
      });
    } catch (error) {
      mapApiError(error, 'No fue posible guardar el paciente.');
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
    } catch (error) {
      mapApiError(error, 'No fue posible eliminar el paciente.');
    }
  }

  async addHistoryEntry(patientId: string, input: HistoryInput): Promise<Patient> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para registrar historial.');
    }

    try {
      return await apiFetch<Patient>(`/api/patients/${patientId}/history`, {
        method: 'POST',
        token,
        body: input,
      });
    } catch (error) {
      mapApiError(error, 'No fue posible registrar el historial.');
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
      mapApiError(error, 'No fue posible cargar la gemela digital.');
    }
  }
}

export const patientsService = new PatientsService();
