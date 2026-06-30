import type { AiAnalysisResultDto, AiReportDto, PatientAiInput } from '../dto/ai.dto';
import type { AiReportRepository } from '../repositories/ai-report.repository';
import type { AiAnalysisStrategy } from './types';

export class AiService {
  constructor(
    private readonly strategy: AiAnalysisStrategy,
    private readonly aiReportRepository: AiReportRepository,
  ) {}

  async analyzeAndStore(input: {
    userProfileId: string;
    patient: PatientAiInput;
  }): Promise<AiReportDto> {
    const analysis = await this.strategy.analyze(input.patient);
    const patientId = input.patient.id ?? crypto.randomUUID();

    const report = await this.aiReportRepository.create({
      userProfileId: input.userProfileId,
      patientId,
      patientName: input.patient.fullName,
      provider: analysis.provider,
      summary: analysis.summary,
      riskFactors: analysis.riskFactors,
      recommendations: analysis.recommendations,
      disclaimer: analysis.disclaimer,
      healthScore: analysis.healthScore,
      patientSnapshot: input.patient,
    });

    return this.mapToDto(report, analysis);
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