import type { SupabaseClient } from '@supabase/supabase-js';
import type { AiReportVersionRecord } from './db.types';

type AiReportVersionRow = {
  id: string;
  report_id: string;
  version_number: number;
  patient_id: string;
  patient_name: string;
  provider: string;
  summary: string;
  risk_factors: unknown;
  recommendations: unknown;
  disclaimer: string;
  health_score: number;
  patient_snapshot: unknown;
  archived_at: string;
};

export class AiReportVersionRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async create(input: {
    reportId: string;
    versionNumber: number;
    patientId: string;
    patientName: string;
    provider: string;
    summary: string;
    riskFactors: string[];
    recommendations: string[];
    disclaimer: string;
    healthScore: number;
    patientSnapshot: unknown;
  }): Promise<AiReportVersionRecord> {
    const { data, error } = await this.supabase
      .from('ai_report_versions')
      .insert({
        report_id: input.reportId,
        version_number: input.versionNumber,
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
      .select('id, report_id, version_number, patient_id, patient_name, provider, summary, risk_factors, recommendations, disclaimer, health_score, patient_snapshot, archived_at')
      .single();

    if (error || !data) {
      throw new Error(`No fue posible archivar la versión del reporte: ${error?.message ?? 'sin datos'}`);
    }

    return this.mapRow(data as AiReportVersionRow);
  }

  async findManyByReportId(reportId: string): Promise<AiReportVersionRecord[]> {
    const { data, error } = await this.supabase
      .from('ai_report_versions')
      .select('id, report_id, version_number, patient_id, patient_name, provider, summary, risk_factors, recommendations, disclaimer, health_score, patient_snapshot, archived_at')
      .eq('report_id', reportId)
      .order('version_number', { ascending: false });

    if (error) {
      throw new Error(`No fue posible listar versiones del reporte: ${error.message}`);
    }

    return (data ?? []).map((row) => this.mapRow(row as AiReportVersionRow));
  }

  async findById(id: string): Promise<AiReportVersionRecord | null> {
    const { data, error } = await this.supabase
      .from('ai_report_versions')
      .select('id, report_id, version_number, patient_id, patient_name, provider, summary, risk_factors, recommendations, disclaimer, health_score, patient_snapshot, archived_at')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`No fue posible obtener la versión del reporte: ${error.message}`);
    }

    return data ? this.mapRow(data as AiReportVersionRow) : null;
  }

  async countByReportId(reportId: string): Promise<number> {
    const { count, error } = await this.supabase
      .from('ai_report_versions')
      .select('id', { count: 'exact', head: true })
      .eq('report_id', reportId);

    if (error) {
      throw new Error(`No fue posible contar versiones del reporte: ${error.message}`);
    }

    return count ?? 0;
  }

  async getMaxVersionNumber(reportId: string): Promise<number> {
    const { data, error } = await this.supabase
      .from('ai_report_versions')
      .select('version_number')
      .eq('report_id', reportId)
      .order('version_number', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error(`No fue posible obtener la versión máxima: ${error.message}`);
    }

    return data?.version_number ?? 0;
  }

  private mapRow(row: AiReportVersionRow): AiReportVersionRecord {
    return {
      id: row.id,
      reportId: row.report_id,
      versionNumber: row.version_number,
      patientId: row.patient_id,
      patientName: row.patient_name,
      provider: row.provider,
      summary: row.summary,
      riskFactors: row.risk_factors,
      recommendations: row.recommendations,
      disclaimer: row.disclaimer,
      healthScore: row.health_score,
      patientSnapshot: row.patient_snapshot,
      archivedAt: new Date(row.archived_at),
    };
  }
}
