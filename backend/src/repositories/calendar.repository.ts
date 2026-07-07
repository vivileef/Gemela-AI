import type { SupabaseClient } from '@supabase/supabase-js';
import type { CreateCalendarEventInput } from '../dto/productivity.dto';

interface CalendarEventRow {
  id: string;
  owner_user_profile_id: string;
  patient_id: string | null;
  patient_name: string;
  title: string;
  event_date: string;
  event_time: string;
  location: string;
  status: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface CalendarEventRecord {
  id: string;
  ownerUserProfileId: string;
  patientId: string | null;
  patientName: string;
  title: string;
  date: string;
  time: string;
  location: string;
  status: string;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

export class CalendarRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async findManyByOwner(ownerUserProfileId: string): Promise<CalendarEventRecord[]> {
    const { data, error } = await this.supabase
      .from('calendar_events')
      .select('*')
      .eq('owner_user_profile_id', ownerUserProfileId)
      .order('event_date', { ascending: true })
      .order('event_time', { ascending: true });

    if (error) {
      throw new Error(`No fue posible listar los eventos: ${error.message}`);
    }

    return (data ?? []).map((row) => this.mapRow(row as CalendarEventRow));
  }

  async findManyForPatient(patientId: string, patientName: string): Promise<CalendarEventRecord[]> {
    const { data, error } = await this.supabase
      .from('calendar_events')
      .select('*')
      .or(`patient_id.eq.${patientId},patient_name.eq.${patientName}`)
      .order('event_date', { ascending: true })
      .order('event_time', { ascending: true });

    if (error) {
      throw new Error(`No fue posible listar las citas del paciente: ${error.message}`);
    }

    return (data ?? []).map((row) => this.mapRow(row as CalendarEventRow));
  }

  async create(ownerUserProfileId: string, input: CreateCalendarEventInput): Promise<CalendarEventRecord> {
    const { data, error } = await this.supabase
      .from('calendar_events')
      .insert({
        owner_user_profile_id: ownerUserProfileId,
        patient_id: input.patientId ?? null,
        patient_name: input.patientName,
        title: input.title,
        event_date: input.date,
        event_time: input.time,
        location: input.location,
        status: input.status,
        notes: input.notes,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(`No fue posible crear el evento: ${error?.message ?? 'Error desconocido'}`);
    }

    return this.mapRow(data as CalendarEventRow);
  }

  async updateStatus(
    id: string,
    ownerUserProfileId: string,
    status: string,
  ): Promise<CalendarEventRecord | null> {
    const { data, error } = await this.supabase
      .from('calendar_events')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('owner_user_profile_id', ownerUserProfileId)
      .select('*')
      .maybeSingle();

    if (error) {
      throw new Error(`No fue posible actualizar el evento: ${error.message}`);
    }

    return data ? this.mapRow(data as CalendarEventRow) : null;
  }

  async update(
    id: string,
    ownerUserProfileId: string,
    input: CreateCalendarEventInput,
  ): Promise<CalendarEventRecord | null> {
    const { data, error } = await this.supabase
      .from('calendar_events')
      .update({
        patient_id: input.patientId ?? null,
        patient_name: input.patientName,
        title: input.title,
        event_date: input.date,
        event_time: input.time,
        location: input.location,
        status: input.status,
        notes: input.notes,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('owner_user_profile_id', ownerUserProfileId)
      .select('*')
      .maybeSingle();

    if (error) {
      throw new Error(`No fue posible actualizar el evento: ${error.message}`);
    }

    return data ? this.mapRow(data as CalendarEventRow) : null;
  }

  async delete(id: string, ownerUserProfileId: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('calendar_events')
      .delete()
      .eq('id', id)
      .eq('owner_user_profile_id', ownerUserProfileId)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new Error(`No fue posible eliminar el evento: ${error.message}`);
    }

    return Boolean(data);
  }

  private mapRow(row: CalendarEventRow): CalendarEventRecord {
    return {
      id: row.id,
      ownerUserProfileId: row.owner_user_profile_id,
      patientId: row.patient_id,
      patientName: row.patient_name,
      title: row.title,
      date: row.event_date,
      time: row.event_time,
      location: row.location,
      status: row.status,
      notes: row.notes,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}
