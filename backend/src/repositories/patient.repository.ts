import type { SupabaseClient } from '@supabase/supabase-js';
import type { MedicalHistoryRecord, PatientRecord, WellnessLogRecord } from './db.types';
import type { AddHistoryEntryInput, CreatePatientInput, CreateWellnessLogInput, UpdatePatientInput } from '../dto/patient.dto';
import { DEFAULT_WELLNESS_PROFILE, wellnessProfileSchema } from '../dto/patient.dto';
import type { WellnessProfileRecord } from './db.types';

const PATIENT_SELECT_FIELDS =
  'id, owner_user_profile_id, linked_user_profile_id, contact_email, full_name, age, weight_kg, height_cm, bmi, blood_pressure, medical_history_summary, medications, allergies, menstrual_cycle, pregnancies, observations, risk_level, status, profile_completed, health_data_consent, health_data_consent_at, health_data_consent_version, wellness_profile, created_at, updated_at';

type PatientRow = {
  id: string;
  owner_user_profile_id: string;
  linked_user_profile_id: string | null;
  contact_email: string | null;
  full_name: string;
  age: number;
  weight_kg: number;
  height_cm: number;
  bmi: number;
  blood_pressure: string;
  medical_history_summary: string;
  medications: unknown;
  allergies: unknown;
  menstrual_cycle: unknown;
  pregnancies: number;
  observations: string;
  risk_level: string;
  status: string;
  profile_completed: boolean;
  health_data_consent: boolean;
  health_data_consent_at: string | null;
  health_data_consent_version: string;
  wellness_profile: unknown;
  created_at: string;
  updated_at: string;
};

type HistoryRow = {
  id: string;
  patient_id: string;
  date: string;
  category: string;
  title: string;
  notes: string;
  created_at: string;
};

type WellnessLogRow = {
  id: string;
  patient_id: string;
  recorded_at: string;
  sleep_hours: number;
  sleep_quality: string;
  wellbeing_score: number;
  emotional_state: string;
  cycle_day: number | null;
  cycle_symptoms: string;
  stress_level: number | null;
  notes: string;
  created_at: string;
};

function asWellnessProfile(value: unknown): WellnessProfileRecord {
  const parsed = wellnessProfileSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_WELLNESS_PROFILE;
}

export class PatientRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async findManyByOwner(ownerUserProfileId: string): Promise<PatientRecord[]> {
    const { data, error } = await this.supabase
      .from('patients')
      .select(
        PATIENT_SELECT_FIELDS,
      )
      .eq('owner_user_profile_id', ownerUserProfileId)
      .order('updated_at', { ascending: false });

    if (error) {
      throw new Error(`No fue posible listar los pacientes: ${error.message}`);
    }

    const patients = (data ?? []) as PatientRow[];
    return Promise.all(patients.map((row) => this.mapPatientRow(row)));
  }

  async findManyAll(): Promise<PatientRecord[]> {
    const { data, error } = await this.supabase
      .from('patients')
      .select(
        PATIENT_SELECT_FIELDS,
      )
      .order('updated_at', { ascending: false });

    if (error) {
      throw new Error(`No fue posible listar los pacientes: ${error.message}`);
    }

    const patients = (data ?? []) as PatientRow[];
    return Promise.all(patients.map((row) => this.mapPatientRow(row)));
  }

  async findById(id: string): Promise<PatientRecord | null> {
    const { data, error } = await this.supabase
      .from('patients')
      .select(
        PATIENT_SELECT_FIELDS,
      )
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`No fue posible obtener el paciente: ${error.message}`);
    }

    if (!data) {
      return null;
    }

    return this.mapPatientRow(data as PatientRow);
  }

  async findManyPendingCareRequests(): Promise<PatientRecord[]> {
    const { data, error } = await this.supabase
      .from('patients')
      .select(PATIENT_SELECT_FIELDS)
      .not('linked_user_profile_id', 'is', null)
      .order('updated_at', { ascending: false });

    if (error) {
      throw new Error(`No fue posible listar solicitudes pendientes: ${error.message}`);
    }

    const patients = ((data ?? []) as PatientRow[]).filter(
      (row) => row.owner_user_profile_id === row.linked_user_profile_id,
    );

    return Promise.all(patients.map((row) => this.mapPatientRow(row)));
  }

  async transferOwnership(patientId: string, newOwnerUserProfileId: string): Promise<PatientRecord> {
    const { data, error } = await this.supabase
      .from('patients')
      .update({
        owner_user_profile_id: newOwnerUserProfileId,
        profile_completed: true,
      })
      .eq('id', patientId)
      .select(PATIENT_SELECT_FIELDS)
      .single();

    if (error || !data) {
      throw new Error(`No fue posible transferir la ficha clínica: ${error?.message ?? 'sin datos'}`);
    }

    return this.mapPatientRow(data as PatientRow);
  }

  async findManyByLinkedUser(linkedUserProfileId: string): Promise<PatientRecord[]> {
    const { data, error } = await this.supabase
      .from('patients')
      .select(
        PATIENT_SELECT_FIELDS,
      )
      .eq('linked_user_profile_id', linkedUserProfileId)
      .order('updated_at', { ascending: false });

    if (error) {
      throw new Error(`No fue posible listar las fichas vinculadas: ${error.message}`);
    }

    const patients = (data ?? []) as PatientRow[];
    return Promise.all(patients.map((row) => this.mapPatientRow(row)));
  }

  async findUnlinkedByContactEmail(email: string): Promise<PatientRecord | null> {
    const { data, error } = await this.supabase
      .from('patients')
      .select(
        PATIENT_SELECT_FIELDS,
      )
      .is('linked_user_profile_id', null)
      .ilike('contact_email', email)
      .maybeSingle();

    if (error) {
      throw new Error(`No fue posible buscar la ficha clínica: ${error.message}`);
    }

    if (!data) {
      return null;
    }

    return this.mapPatientRow(data as PatientRow);
  }

  async linkToUserProfile(patientId: string, linkedUserProfileId: string): Promise<PatientRecord> {
    const { data, error } = await this.supabase
      .from('patients')
      .update({
        linked_user_profile_id: linkedUserProfileId,
        profile_completed: true,
      })
      .eq('id', patientId)
      .is('linked_user_profile_id', null)
      .select(
        PATIENT_SELECT_FIELDS,
      )
      .single();

    if (error || !data) {
      throw new Error(`No fue posible vincular la ficha clínica: ${error?.message ?? 'sin datos'}`);
    }

    return this.mapPatientRow(data as PatientRow);
  }

  async create(
    ownerUserProfileId: string,
    input: CreatePatientInput & {
      bmi: number;
      riskLevel: string;
      status: string;
      linkedUserProfileId?: string | null;
      profileCompleted?: boolean;
    },
  ): Promise<PatientRecord> {
    const { data, error } = await this.supabase
      .from('patients')
      .insert({
        owner_user_profile_id: ownerUserProfileId,
        linked_user_profile_id: input.linkedUserProfileId ?? null,
        contact_email: input.contactEmail?.trim() || null,
        full_name: input.fullName,
        age: input.age,
        weight_kg: input.weightKg,
        height_cm: input.heightCm,
        bmi: input.bmi,
        blood_pressure: input.bloodPressure,
        medical_history_summary: input.medicalHistorySummary,
        medications: input.medications,
        allergies: input.allergies,
        menstrual_cycle: input.menstrualCycle,
        pregnancies: input.pregnancies,
        observations: input.observations,
        risk_level: input.riskLevel,
        status: input.status,
        profile_completed: input.profileCompleted ?? false,
        wellness_profile: asWellnessProfile(input.wellnessProfile),
      })
      .select(
        PATIENT_SELECT_FIELDS,
      )
      .single();

    if (error || !data) {
      throw new Error(`No fue posible crear el paciente: ${error?.message ?? 'sin datos'}`);
    }

    return this.mapPatientRow(data as PatientRow);
  }

  async updateWellnessProfile(id: string, wellnessProfile: WellnessProfileRecord): Promise<PatientRecord> {
    const { data, error } = await this.supabase
      .from('patients')
      .update({ wellness_profile: wellnessProfile })
      .eq('id', id)
      .select(PATIENT_SELECT_FIELDS)
      .single();

    if (error || !data) {
      throw new Error(`No fue posible actualizar el perfil de bienestar: ${error?.message ?? 'sin datos'}`);
    }

    return this.mapPatientRow(data as PatientRow);
  }

  async update(
    id: string,
    input: UpdatePatientInput & {
      bmi: number;
      riskLevel: string;
      status: string;
      profileCompleted?: boolean;
      wellnessProfile?: WellnessProfileRecord;
    },
  ): Promise<PatientRecord> {
    const { data, error } = await this.supabase
      .from('patients')
      .update({
        full_name: input.fullName,
        contact_email: input.contactEmail?.trim() || null,
        age: input.age,
        weight_kg: input.weightKg,
        height_cm: input.heightCm,
        bmi: input.bmi,
        blood_pressure: input.bloodPressure,
        medical_history_summary: input.medicalHistorySummary,
        medications: input.medications,
        allergies: input.allergies,
        menstrual_cycle: input.menstrualCycle,
        pregnancies: input.pregnancies,
        observations: input.observations,
        risk_level: input.riskLevel,
        status: input.status,
        ...(input.profileCompleted !== undefined ? { profile_completed: input.profileCompleted } : {}),
        ...(input.wellnessProfile !== undefined ? { wellness_profile: input.wellnessProfile } : {}),
      })
      .eq('id', id)
      .select(
        PATIENT_SELECT_FIELDS,
      )
      .single();

    if (error || !data) {
      throw new Error(`No fue posible actualizar el paciente: ${error?.message ?? 'sin datos'}`);
    }

    return this.mapPatientRow(data as PatientRow);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.supabase.from('patients').delete().eq('id', id);

    if (error) {
      throw new Error(`No fue posible eliminar el paciente: ${error.message}`);
    }
  }

  async updateConsent(
    id: string,
    input: { accepted: boolean; version: string },
  ): Promise<PatientRecord> {
    const { data, error } = await this.supabase
      .from('patients')
      .update({
        health_data_consent: input.accepted,
        health_data_consent_at: input.accepted ? new Date().toISOString() : null,
        health_data_consent_version: input.version,
      })
      .eq('id', id)
      .select(PATIENT_SELECT_FIELDS)
      .single();

    if (error || !data) {
      throw new Error(`No fue posible actualizar el consentimiento: ${error?.message ?? 'sin datos'}`);
    }

    return this.mapPatientRow(data as PatientRow);
  }

  async addHistoryEntry(patientId: string, input: AddHistoryEntryInput): Promise<MedicalHistoryRecord> {
    const { data, error } = await this.supabase
      .from('medical_history')
      .insert({
        patient_id: patientId,
        date: input.date,
        category: input.category,
        title: input.title,
        notes: input.notes,
      })
      .select('id, patient_id, date, category, title, notes, created_at')
      .single();

    if (error || !data) {
      throw new Error(`No fue posible registrar el historial: ${error?.message ?? 'sin datos'}`);
    }

    return this.mapHistoryRow(data as HistoryRow);
  }

  async findWellnessLogsByPatientId(patientId: string, days = 30): Promise<WellnessLogRecord[]> {
    const since = new Date();
    since.setDate(since.getDate() - days);
    const sinceDate = since.toISOString().slice(0, 10);

    const { data, error } = await this.supabase
      .from('patient_wellness_logs')
      .select(
        'id, patient_id, recorded_at, sleep_hours, sleep_quality, wellbeing_score, emotional_state, cycle_day, cycle_symptoms, stress_level, notes, created_at',
      )
      .eq('patient_id', patientId)
      .gte('recorded_at', sinceDate)
      .order('recorded_at', { ascending: true });

    if (error) {
      throw new Error(`No fue posible cargar el historial de bienestar: ${error.message}`);
    }

    return (data ?? []).map((row) => this.mapWellnessLogRow(row as WellnessLogRow));
  }

  async upsertWellnessLog(patientId: string, input: CreateWellnessLogInput): Promise<WellnessLogRecord> {
    const recordedAt = input.recordedAt ?? new Date().toISOString().slice(0, 10);

    const { data, error } = await this.supabase
      .from('patient_wellness_logs')
      .upsert(
        {
          patient_id: patientId,
          recorded_at: recordedAt,
          sleep_hours: input.sleepHours,
          sleep_quality: input.sleepQuality,
          wellbeing_score: input.wellbeingScore,
          emotional_state: input.emotionalState,
          cycle_day: input.cycleDay ?? null,
          cycle_symptoms: input.cycleSymptoms ?? '',
          stress_level: input.stressLevel ?? null,
          notes: input.notes ?? '',
        },
        { onConflict: 'patient_id,recorded_at' },
      )
      .select(
        'id, patient_id, recorded_at, sleep_hours, sleep_quality, wellbeing_score, emotional_state, cycle_day, cycle_symptoms, stress_level, notes, created_at',
      )
      .single();

    if (error || !data) {
      throw new Error(`No fue posible registrar el bienestar diario: ${error?.message ?? 'sin datos'}`);
    }

    return this.mapWellnessLogRow(data as WellnessLogRow);
  }

  private mapWellnessLogRow(row: WellnessLogRow): WellnessLogRecord {
    return {
      id: row.id,
      patientId: row.patient_id,
      recordedAt: row.recorded_at,
      sleepHours: Number(row.sleep_hours),
      sleepQuality: row.sleep_quality as WellnessLogRecord['sleepQuality'],
      wellbeingScore: row.wellbeing_score,
      emotionalState: row.emotional_state as WellnessLogRecord['emotionalState'],
      cycleDay: row.cycle_day,
      cycleSymptoms: row.cycle_symptoms,
      stressLevel: row.stress_level,
      notes: row.notes,
      createdAt: new Date(row.created_at),
    };
  }

  private async mapPatientRow(row: PatientRow): Promise<PatientRecord> {
    const history = await this.findHistoryByPatientId(row.id);

    return {
      id: row.id,
      ownerUserProfileId: row.owner_user_profile_id,
      linkedUserProfileId: row.linked_user_profile_id,
      contactEmail: row.contact_email,
      fullName: row.full_name,
      age: row.age,
      weightKg: Number(row.weight_kg),
      heightCm: Number(row.height_cm),
      bmi: Number(row.bmi),
      bloodPressure: row.blood_pressure,
      medicalHistorySummary: row.medical_history_summary,
      medications: this.asStringArray(row.medications),
      allergies: this.asStringArray(row.allergies),
      menstrualCycle: this.asMenstrualCycle(row.menstrual_cycle),
      pregnancies: row.pregnancies,
      observations: row.observations,
      profileCompleted: row.profile_completed,
      healthDataConsent: row.health_data_consent,
      healthDataConsentAt: row.health_data_consent_at ? new Date(row.health_data_consent_at) : null,
      healthDataConsentVersion: row.health_data_consent_version,
      wellnessProfile: asWellnessProfile(row.wellness_profile),
      riskLevel: row.risk_level as PatientRecord['riskLevel'],
      status: row.status as PatientRecord['status'],
      history,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }

  async findHistoryByPatientIds(patientIds: string[]): Promise<MedicalHistoryRecord[]> {
    if (patientIds.length === 0) {
      return [];
    }

    const { data, error } = await this.supabase
      .from('medical_history')
      .select('id, patient_id, date, category, title, notes, created_at')
      .in('patient_id', patientIds)
      .order('date', { ascending: false });

    if (error) {
      throw new Error(`No fue posible cargar el historial médico: ${error.message}`);
    }

    return (data ?? []).map((row) => this.mapHistoryRow(row as HistoryRow));
  }

  private async findHistoryByPatientId(patientId: string): Promise<MedicalHistoryRecord[]> {
    const { data, error } = await this.supabase
      .from('medical_history')
      .select('id, patient_id, date, category, title, notes, created_at')
      .eq('patient_id', patientId)
      .order('date', { ascending: false });

    if (error) {
      throw new Error(`No fue posible cargar el historial médico: ${error.message}`);
    }

    return (data ?? []).map((row) => this.mapHistoryRow(row as HistoryRow));
  }

  private mapHistoryRow(row: HistoryRow): MedicalHistoryRecord {
    return {
      id: row.id,
      patientId: row.patient_id,
      date: row.date,
      category: row.category,
      title: row.title,
      notes: row.notes,
      createdAt: new Date(row.created_at),
    };
  }

  private asStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) {
      return [];
    }

    return value.filter((item): item is string => typeof item === 'string');
  }

  private asMenstrualCycle(value: unknown): PatientRecord['menstrualCycle'] {
    if (typeof value === 'object' && value !== null) {
      const cycle = value as Record<string, unknown>;
      return {
        regular: Boolean(cycle.regular),
        lastPeriod: typeof cycle.lastPeriod === 'string' ? cycle.lastPeriod : '',
        cycleLength: typeof cycle.cycleLength === 'number' ? cycle.cycleLength : 28,
      };
    }

    return { regular: true, lastPeriod: '', cycleLength: 28 };
  }
}
