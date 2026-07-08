import type { SupabaseClient } from '@supabase/supabase-js';
import type { RecordAccessAction } from '../dto/audit-log.dto';
import { buildOptionalTableHint, isMissingOptionalTableError } from '../lib/optional-table';

interface RecordAccessLogRow {
  id: string;
  actor_user_profile_id: string;
  patient_id: string;
  action: string;
  resource: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface RecordAccessLogRecord {
  id: string;
  actorUserProfileId: string;
  patientId: string;
  action: RecordAccessAction;
  resource: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

export class AuditLogRepository {
  private warnedMissingTable = false;

  constructor(private readonly supabase: SupabaseClient) {}

  async insert(input: {
    actorUserProfileId: string;
    patientId: string;
    action: RecordAccessAction;
    resource: string;
    metadata?: Record<string, unknown>;
  }): Promise<boolean> {
    const { error } = await this.supabase.from('record_access_logs').insert({
      actor_user_profile_id: input.actorUserProfileId,
      patient_id: input.patientId,
      action: input.action,
      resource: input.resource,
      metadata: input.metadata ?? {},
    });

    if (!error) {
      return true;
    }

    if (isMissingOptionalTableError(error, 'record_access_logs')) {
      this.warnMissingTableOnce();
      return false;
    }

    throw new Error(`No fue posible registrar el acceso al expediente: ${error.message}`);
  }

  async findByPatientId(patientId: string, limit: number): Promise<RecordAccessLogRecord[]> {
    const { data, error } = await this.supabase
      .from('record_access_logs')
      .select('id, actor_user_profile_id, patient_id, action, resource, metadata, created_at')
      .eq('patient_id', patientId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (!error) {
      return (data ?? []).map((row) => this.mapRow(row as RecordAccessLogRow));
    }

    if (isMissingOptionalTableError(error, 'record_access_logs')) {
      this.warnMissingTableOnce();
      return [];
    }

    throw new Error(`No fue posible cargar el historial de accesos: ${error.message}`);
  }

  private mapRow(row: RecordAccessLogRow): RecordAccessLogRecord {
    return {
      id: row.id,
      actorUserProfileId: row.actor_user_profile_id,
      patientId: row.patient_id,
      action: row.action as RecordAccessAction,
      resource: row.resource,
      metadata: row.metadata ?? {},
      createdAt: new Date(row.created_at),
    };
  }

  private warnMissingTableOnce(): void {
    if (this.warnedMissingTable) {
      return;
    }

    this.warnedMissingTable = true;
    console.warn(`[gemela-ai] Tabla record_access_logs no encontrada. ${buildOptionalTableHint('record_access_logs')}`);
  }
}
