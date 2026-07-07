import type { SupabaseClient } from '@supabase/supabase-js';
import {
  ARCHIVE_TABLE_SETUP_HINT,
  isMissingArchiveTableError,
} from '../lib/archive-table';

interface ArchivedPatientRow {
  patient_id: string;
  archived_at: string;
}

export class ArchiveTableUnavailableError extends Error {
  constructor() {
    super(`La tabla de pacientes archivados no existe. ${ARCHIVE_TABLE_SETUP_HINT}`);
    this.name = 'ArchiveTableUnavailableError';
  }
}

export class DoctorArchivedPatientsRepository {
  private warnedMissingTable = false;

  constructor(private readonly supabase: SupabaseClient) {}

  async ensureTableAvailable(): Promise<boolean> {
    const { error } = await this.supabase.from('doctor_archived_patients').select('patient_id').limit(1);

    if (!error) {
      return true;
    }

    if (isMissingArchiveTableError(error)) {
      this.warnMissingTableOnce();
      return false;
    }

    throw new Error(`No fue posible verificar la tabla de pacientes archivados: ${error.message}`);
  }

  async archive(doctorUserProfileId: string, patientId: string): Promise<void> {
    const { error } = await this.supabase.from('doctor_archived_patients').upsert(
      {
        doctor_user_profile_id: doctorUserProfileId,
        patient_id: patientId,
        archived_at: new Date().toISOString(),
      },
      { onConflict: 'doctor_user_profile_id,patient_id' },
    );

    if (!error) {
      return;
    }

    if (isMissingArchiveTableError(error)) {
      throw new ArchiveTableUnavailableError();
    }

    throw new Error(`No fue posible archivar el paciente: ${error.message}`);
  }

  async restore(doctorUserProfileId: string, patientId: string): Promise<void> {
    const { error } = await this.supabase
      .from('doctor_archived_patients')
      .delete()
      .eq('doctor_user_profile_id', doctorUserProfileId)
      .eq('patient_id', patientId);

    if (!error) {
      return;
    }

    if (isMissingArchiveTableError(error)) {
      throw new ArchiveTableUnavailableError();
    }

    throw new Error(`No fue posible restaurar el paciente: ${error.message}`);
  }

  async findPatientIdsByDoctor(doctorUserProfileId: string): Promise<string[]> {
    const { data, error } = await this.supabase
      .from('doctor_archived_patients')
      .select('patient_id')
      .eq('doctor_user_profile_id', doctorUserProfileId);

    if (!error) {
      return (data ?? []).map((row) => (row as ArchivedPatientRow).patient_id);
    }

    if (isMissingArchiveTableError(error)) {
      this.warnMissingTableOnce();
      return [];
    }

    throw new Error(`No fue posible cargar pacientes archivados: ${error.message}`);
  }

  async isArchived(doctorUserProfileId: string, patientId: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('doctor_archived_patients')
      .select('patient_id')
      .eq('doctor_user_profile_id', doctorUserProfileId)
      .eq('patient_id', patientId)
      .maybeSingle();

    if (!error) {
      return Boolean(data);
    }

    if (isMissingArchiveTableError(error)) {
      this.warnMissingTableOnce();
      return false;
    }

    throw new Error(`No fue posible verificar el archivo del paciente: ${error.message}`);
  }

  private warnMissingTableOnce(): void {
    if (this.warnedMissingTable) {
      return;
    }

    this.warnedMissingTable = true;
    console.warn(`[gemela-ai] Tabla doctor_archived_patients no encontrada. ${ARCHIVE_TABLE_SETUP_HINT}`);
  }
}
