import type { AiAnalysisResultDto, AiReportDto, PatientAiInput } from '../dto/ai.dto';
import type { AiReportRepository } from '../repositories/ai-report.repository';
import type { PatientService } from '../services/patient.service';
import { HttpError } from '../utils/http-error';
import type { AiAnalysisStrategy } from './types';

interface AnalyzeContext {
  userProfileId: string;
  roles: string[];
  patientId?: string;
  patient?: PatientAiInput;
}

export class AiService {
  constructor(
    private readonly strategy: AiAnalysisStrategy,
    private readonly aiReportRepository: AiReportRepository,
    private readonly patientService: PatientService,
  ) {}

  async analyzeAndStore(context: AnalyzeContext): Promise<AiReportDto> {
    const patient = await this.resolvePatient(context);
    const patientId = patient.id!;

    const existingReport = await this.aiReportRepository.findByPatientAndUser(
      context.userProfileId,
      patientId,
    );

    if (existingReport) {
      throw new HttpError(
        409,
        'Ya existe un reporte IA para esta paciente. Consulta el reporte existente en Reportes.',
      );
    }

    const analysis = await this.strategy.analyze(patient);

    const report = await this.aiReportRepository.create({
      userProfileId: context.userProfileId,
      patientId: patient.id!,
      patientName: patient.fullName,
      provider: analysis.provider,
      summary: analysis.summary,
      riskFactors: analysis.riskFactors,
      recommendations: analysis.recommendations,
      disclaimer: analysis.disclaimer,
      healthScore: analysis.healthScore,
      patientSnapshot: patient,
    });

    return this.mapToDto(report, analysis);
  }

  private async resolvePatient(context: AnalyzeContext): Promise<PatientAiInput> {
    const patientId = context.patientId ?? context.patient?.id;

    if (!patientId) {
      throw new HttpError(400, 'Debes indicar un paciente registrado para generar el análisis.');
    }

    return this.patientService.getPatientForAnalysis(
      { userProfileId: context.userProfileId, roles: context.roles },
      patientId,
    );
  }

  async listReports(userProfileId: string): Promise<AiReportDto[]> {
    const reports = await this.aiReportRepository.findManyByUserProfileId(userProfileId);

    return reports.map((report) => this.mapStoredReportToDto(report));
  }

  async getReportById(userProfileId: string, reportId: string): Promise<AiReportDto | null> {
    const report = await this.aiReportRepository.findById(reportId);

    if (!report || report.userProfileId !== userProfileId) {
      return null;
    }

    return this.mapStoredReportToDto(report);
  }

  async deleteReport(userProfileId: string, reportId: string): Promise<void> {
    const report = await this.aiReportRepository.findById(reportId);

    if (!report || report.userProfileId !== userProfileId) {
      throw new HttpError(404, 'Reporte no encontrado.');
    }

    await this.aiReportRepository.delete(reportId);
  }

  private mapStoredReportToDto(report: Awaited<ReturnType<AiReportRepository['findManyByUserProfileId']>>[number]): AiReportDto {
    return {
      id: report.id,
      patientId: report.patientId,
      patientName: report.patientName,
      summary: report.summary,
      riskFactors: this.asStringArray(report.riskFactors),
      recommendations: this.asStringArray(report.recommendations),
      healthScore: report.healthScore,
      disclaimer: report.disclaimer,
      provider: report.provider === 'gemini' ? 'gemini' : 'openai',
      createdAt: report.createdAt.toISOString(),
    };
  }

  private mapToDto(
    report: Awaited<ReturnType<AiReportRepository['create']>>,
    analysis: AiAnalysisResultDto,
  ): AiReportDto {
    return {
      id: report.id,
      patientId: report.patientId,
      patientName: report.patientName,
      summary: analysis.summary,
      riskFactors: analysis.riskFactors,
      recommendations: analysis.recommendations,
      healthScore: analysis.healthScore,
      disclaimer: analysis.disclaimer,
      provider: analysis.provider,
      createdAt: report.createdAt.toISOString(),
    };
  }

  private asStringArray(value: unknown): string[] {
    if (Array.isArray(value)) {
      return value.filter((item): item is string => typeof item === 'string');
    }

    return [];
  }
}