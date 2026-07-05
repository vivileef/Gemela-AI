import type { SupabaseClient } from '@supabase/supabase-js';
import type { AiReportRecord } from './db.types';

type AiReportRow = {
  id: string;
  user_profile_id: string;
  patient_id: string;
  patient_name: string;
  provider: string;
  summary: string;
  risk_factors: unknown;
  recommendations: unknown;
  disclaimer: string;
  health_score: number;
  patient_snapshot: unknown;
  created_at: string;
  updated_at: string;
};

export class AiReportRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async findByPatientAndUser(userProfileId: string, patientId: string): Promise<AiReportRecord | null> {
    const { data, error } = await this.supabase
      .from('ai_reports')
      .select('id, user_profile_id, patient_id, patient_name, provider, summary, risk_factors, recommendations, disclaimer, health_score, patient_snapshot, created_at, updated_at')
      .eq('user_profile_id', userProfileId)
      .eq('patient_id', patientId)
      .maybeSingle();

    if (error) {
      throw new Error(`No fue posible verificar reportes existentes: ${error.message}`);
    }

    return data ? this.mapRow(data as AiReportRow) : null;
  }

  async create(input: {
    userProfileId: string;
    patientId: string;
    patientName: string;
    provider: string;
    summary: string;
    riskFactors: string[];
    recommendations: string[];
    disclaimer: string;
    healthScore: number;
    patientSnapshot: unknown;
  }): Promise<AiReportRecord> {
    const { data, error } = await this.supabase
      .from('ai_reports')
      .insert({
        user_profile_id: input.userProfileId,
        patient_id: input.patientId,
        patient_name: input.patientName,
        provider: input.provider,
        summary: input.summary,
        risk_factors: input.riskFactors,
        recommendations: input.recommendations,
        disclaimer: input.disclaimer,
        health_score: input.healthScore,
        patient_snapshot: input.patientSnapshot,
      })
      .select('id, user_profile_id, patient_id, patient_name, provider, summary, risk_factors, recommendations, disclaimer, health_score, patient_snapshot, created_at, updated_at')
      .single();

    if (error || !data) {
      throw new Error(`No fue posible guardar el reporte IA: ${error?.message ?? 'sin datos'}`);
    }

    return this.mapRow(data as AiReportRow);
  }

  async findManyByUserProfileId(userProfileId: string): Promise<AiReportRecord[]> {
    const { data, error } = await this.supabase
      .from('ai_reports')
      .select('id, user_profile_id, patient_id, patient_name, provider, summary, risk_factors, recommendations, disclaimer, health_score, patient_snapshot, created_at, updated_at')
      .eq('user_profile_id', userProfileId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`No fue posible listar los reportes IA: ${error.message}`);
    }

    return (data ?? []).map((row) => this.mapRow(row as AiReportRow));
  }

  async findById(id: string): Promise<AiReportRecord | null> {
    const { data, error } = await this.supabase
      .from('ai_reports')
      .select('id, user_profile_id, patient_id, patient_name, provider, summary, risk_factors, recommendations, disclaimer, health_score, patient_snapshot, created_at, updated_at')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`No fue posible obtener el reporte IA: ${error.message}`);
    }

    return data ? this.mapRow(data as AiReportRow) : null;
  }

  async findManyByLinkedPatientUser(linkedUserProfileId: string): Promise<AiReportRecord[]> {
    const { data: patients, error: patientsError } = await this.supabase
      .from('patients')
      .select('id')
      .eq('linked_user_profile_id', linkedUserProfileId);

    if (patientsError) {
      throw new Error(`No fue posible obtener pacientes vinculados: ${patientsError.message}`);
    }

    const patientIds = (patients ?? []).map((patient) => patient.id as string);

    if (!patientIds.length) {
      return [];
    }

    const { data, error } = await this.supabase
      .from('ai_reports')
      .select('id, user_profile_id, patient_id, patient_name, provider, summary, risk_factors, recommendations, disclaimer, health_score, patient_snapshot, created_at, updated_at')
      .in('patient_id', patientIds)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`No fue posible listar reportes vinculados: ${error.message}`);
    }

    return (data ?? []).map((row) => this.mapRow(row as AiReportRow));
  }

  async update(
    id: string,
    input: {
      patientName: string;
      provider: string;
      summary: string;
      riskFactors: string[];
      recommendations: string[];
      disclaimer: string;
      healthScore: number;
      patientSnapshot: unknown;
    },
  ): Promise<AiReportRecord> {
    const { data, error } = await this.supabase
      .from('ai_reports')
      .update({
        patient_name: input.patientName,
        provider: input.provider,
        summary: input.summary,
        risk_factors: input.riskFactors,
        recommendations: input.recommendations,
        disclaimer: input.disclaimer,
        health_score: input.healthScore,
        patient_snapshot: input.patientSnapshot,
      })
      .eq('id', id)
      .select('id, user_profile_id, patient_id, patient_name, provider, summary, risk_factors, recommendations, disclaimer, health_score, patient_snapshot, created_at, updated_at')
      .single();

    if (error || !data) {
      throw new Error(`No fue posible actualizar el reporte IA: ${error?.message ?? 'sin datos'}`);
    }

    return this.mapRow(data as AiReportRow);
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.supabase.from('ai_reports').delete().eq('id', id);

    if (error) {
      throw new Error(`No fue posible eliminar el reporte IA: ${error.message}`);
    }
  }

  private mapRow(row: AiReportRow): AiReportRecord {
    return {
      id: row.id,
      userProfileId: row.user_profile_id,
      patientId: row.patient_id,
      patientName: row.patient_name,
      provider: row.provider,
      summary: row.summary,
      riskFactors: row.risk_factors,
      recommendations: row.recommendations,
      disclaimer: row.disclaimer,
      healthScore: row.health_score,
      patientSnapshot: row.patient_snapshot,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }
}