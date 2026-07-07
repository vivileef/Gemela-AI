import { apiFetch, ApiError } from '@/lib/api';
import { invalidateCache, readCache, writeCache } from '@/lib/request-cache';
import { getAuthToken, mapServiceError } from '@/services/service.utils';
import type {
  DigitalTwinSummary,
  HistoryCategory,
  Patient,
  PatientSelfProfile,
  PatientWellnessProfile,
  WellnessLog,
} from '@/types';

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
  wellnessProfile?: PatientWellnessProfile;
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

  invalidateCache('patients:');
  invalidateCache('dashboard:');

  window.dispatchEvent(new Event(PATIENTS_CHANGED_EVENT));

  try {
    window.localStorage.setItem(PATIENTS_CHANGED_STORAGE_KEY, Date.now().toString());
  } catch {
    // Algunos navegadores bloquean localStorage; el evento local mantiene la UI sincronizada.
  }
}

interface WellnessLogInput {
  recordedAt?: string;
  sleepHours: number;
  sleepQuality: PatientWellnessProfile['sleepQuality'];
  wellbeingScore: number;
  emotionalState: PatientWellnessProfile['emotionalState'];
  cycleDay?: number | null;
  cycleSymptoms?: string;
  stressLevel?: number | null;
  notes?: string;
}

class PatientsService {
  async listPatients(): Promise<Patient[]> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para ver los pacientes.');
    }

    const cacheKey = 'patients:list';
    const cached = readCache<Patient[]>(cacheKey);

    if (cached) {
      return cached;
    }

    try {
      const patients = await apiFetch<Patient[]>('/api/patients', { token });
      writeCache(cacheKey, patients, 30_000);
      return patients;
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

  async getMyProfile(): Promise<PatientSelfProfile> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para ver tu perfil clínico.');
    }

    const cacheKey = 'patients:me';
    const cached = readCache<PatientSelfProfile>(cacheKey);

    if (cached) {
      return cached;
    }

    try {
      const profile = await apiFetch<PatientSelfProfile>('/api/patients/me', { token });
      writeCache(cacheKey, profile, 30_000);
      return profile;
    } catch (error) {
      mapServiceError(error, 'No fue posible cargar tu perfil clínico.', PatientsServiceError);
    }
  }

  async updateMyProfile(input: SelfPatientInput): Promise<PatientSelfProfile> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para actualizar tu perfil clínico.');
    }

    try {
      const patient = await apiFetch<PatientSelfProfile>('/api/patients/me', {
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

  async updateMyConsent(accepted: boolean): Promise<PatientSelfProfile> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para registrar tu consentimiento.');
    }

    try {
      const patient = await apiFetch<PatientSelfProfile>('/api/patients/me/consent', {
        method: 'PATCH',
        token,
        body: { accepted },
      });

      notifyPatientsChanged();
      return patient;
    } catch (error) {
      mapServiceError(error, 'No fue posible registrar tu consentimiento.', PatientsServiceError);
    }
  }

  async downloadMyRecordExport(format: 'json' | 'pdf' | 'xlsx'): Promise<void> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para exportar tu expediente.');
    }

    const response = await fetch(`${import.meta.env.VITE_API_URL ?? ''}/api/patients/me/export?format=${format}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { message?: string } | null;
      throw new PatientsServiceError(payload?.message ?? 'No fue posible exportar tu expediente.');
    }

    const blob = await response.blob();
    const contentDisposition = response.headers.get('Content-Disposition');
    const match = /filename="([^"]+)"/i.exec(contentDisposition ?? '');
    const filename = match?.[1] ?? `expediente.${format}`;
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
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

    const cacheKey = `patients:twin:${patientId}`;
    const cached = readCache<DigitalTwinSummary>(cacheKey);

    if (cached) {
      return cached;
    }

    try {
      const summary = await apiFetch<DigitalTwinSummary>(`/api/patients/${patientId}/twin-summary`, { token });
      writeCache(cacheKey, summary, 60_000);
      return summary;
    } catch (error) {
      mapServiceError(error, 'No fue posible cargar la gemela digital.', PatientsServiceError);
    }
  }

  async acceptPatient(patientId: string): Promise<Patient> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para aceptar pacientes.');
    }

    try {
      const patient = await apiFetch<Patient>(`/api/patients/${patientId}/accept`, {
        method: 'POST',
        token,
      });

      notifyPatientsChanged();
      return patient;
    } catch (error) {
      mapServiceError(error, 'No fue posible aceptar la solicitud.', PatientsServiceError);
    }
  }

  async archivePatient(patientId: string): Promise<Patient> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para retirar pacientes.');
    }

    try {
      const patient = await apiFetch<Patient>(`/api/patients/${patientId}/archive`, {
        method: 'POST',
        token,
      });

      notifyPatientsChanged();
      return patient;
    } catch (error) {
      mapServiceError(error, 'No fue posible retirar la paciente.', PatientsServiceError);
    }
  }

  async restorePatient(patientId: string): Promise<Patient> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para restaurar pacientes.');
    }

    try {
      const patient = await apiFetch<Patient>(`/api/patients/${patientId}/restore`, {
        method: 'POST',
        token,
      });

      notifyPatientsChanged();
      return patient;
    } catch (error) {
      mapServiceError(error, 'No fue posible restaurar la paciente.', PatientsServiceError);
    }
  }

  async listMyWellnessLogs(days = 30): Promise<WellnessLog[]> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para ver tu historial de bienestar.');
    }

    try {
      return await apiFetch<WellnessLog[]>(`/api/patients/me/wellness-logs?days=${days}`, { token });
    } catch (error) {
      mapServiceError(error, 'No fue posible cargar el historial de bienestar.', PatientsServiceError);
    }
  }

  async addMyWellnessLog(input: WellnessLogInput): Promise<WellnessLog> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para registrar tu bienestar.');
    }

    try {
      const log = await apiFetch<WellnessLog>('/api/patients/me/wellness-logs', {
        method: 'POST',
        token,
        body: input,
      });

      notifyPatientsChanged();
      return log;
    } catch (error) {
      mapServiceError(error, 'No fue posible guardar el registro de bienestar.', PatientsServiceError);
    }
  }

  async listPatientWellnessLogs(patientId: string, days = 30): Promise<WellnessLog[]> {
    const token = getAuthToken();

    if (!token) {
      throw new PatientsServiceError('Debes iniciar sesión para ver el historial de bienestar.');
    }

    try {
      return await apiFetch<WellnessLog[]>(`/api/patients/${patientId}/wellness-logs?days=${days}`, { token });
    } catch (error) {
      mapServiceError(error, 'No fue posible cargar el historial de bienestar.', PatientsServiceError);
    }
  }
}

export const patientsService = new PatientsService();
