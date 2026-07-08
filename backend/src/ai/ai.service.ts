import type {
  AiAnalysisResultDto,
  AiReportDto,
  AiReportVersionDto,
  PatientAiInput,
  ReportExportFormat,
} from '../dto/ai.dto';
import type { AiJobProgressCallback } from '../dto/ai-job.dto';
import type { AiReportRepository } from '../repositories/ai-report.repository';
import type { AiReportVersionRepository } from '../repositories/ai-report-version.repository';
import type { AiReportRecord, AiReportVersionRecord } from '../repositories/db.types';
import type { PatientRepository } from '../repositories/patient.repository';
import type { PatientService } from '../services/patient.service';
import {
  buildExportBuffer,
  buildReportFilename,
  buildReportsBulkXlsx,
  getExportMimeType,
  type ExportableReport,
} from '../services/report-export.service';
import { HttpError } from '../utils/http-error';
import type { AiAnalysisStrategy } from './types';

interface AnalyzeContext {
  userProfileId: string;
  roles: string[];
  patientId?: string;
  patient?: PatientAiInput;
}

export interface ReportAccessContext {
  userProfileId: string;
  roles: string[];
}

export class AiService {
  constructor(
    private readonly strategy: AiAnalysisStrategy,
    private readonly aiReportRepository: AiReportRepository,
    private readonly aiReportVersionRepository: AiReportVersionRepository,
    private readonly patientRepository: PatientRepository,
    private readonly patientService: PatientService,
  ) {}

  async analyzeAndStore(context: AnalyzeContext, onProgress?: AiJobProgressCallback): Promise<AiReportDto> {
    onProgress?.({ stage: 'loading_patient', progress: 15 });

    const patient = await this.resolvePatient(context);
    const patientId = patient.id!;

    const existingReport = await this.aiReportRepository.findByPatientAndUser(
      context.userProfileId,
      patientId,
    );

    if (existingReport) {
      throw new HttpError(
        409,
        'Ya existe un reporte IA para esta paciente. Regenera el reporte o consúltalo en Reportes.',
      );
    }

    onProgress?.({ stage: 'analyzing', progress: 45 });
    const analysis = await this.strategy.analyze(patient);

    onProgress?.({ stage: 'saving_report', progress: 80 });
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

    onProgress?.({ stage: 'completed', progress: 100 });
    return this.mapToDto(report, analysis, context.userProfileId, 0);
  }

  async regenerateAndStore(context: AnalyzeContext, onProgress?: AiJobProgressCallback): Promise<AiReportDto> {
    this.ensureCanManageReports(context.roles);

    onProgress?.({ stage: 'loading_patient', progress: 15 });

    const patient = await this.resolvePatient(context);
    const patientId = patient.id!;

    const existingReport = await this.aiReportRepository.findByPatientAndUser(
      context.userProfileId,
      patientId,
    );

    if (!existingReport) {
      throw new HttpError(404, 'No existe un reporte para regenerar. Genera un análisis primero.');
    }

    const nextVersionNumber = (await this.aiReportVersionRepository.getMaxVersionNumber(existingReport.id)) + 1;

    await this.aiReportVersionRepository.create({
      reportId: existingReport.id,
      versionNumber: nextVersionNumber,
      patientId: existingReport.patientId,
      patientName: existingReport.patientName,
      provider: existingReport.provider,
      summary: existingReport.summary,
      riskFactors: this.asStringArray(existingReport.riskFactors),
      recommendations: this.asStringArray(existingReport.recommendations),
      disclaimer: existingReport.disclaimer,
      healthScore: existingReport.healthScore,
      patientSnapshot: existingReport.patientSnapshot,
    });

    onProgress?.({ stage: 'analyzing', progress: 50 });
    const analysis = await this.strategy.analyze(patient);

    onProgress?.({ stage: 'saving_report', progress: 85 });
    const updatedReport = await this.aiReportRepository.update(existingReport.id, {
      patientName: patient.fullName,
      provider: analysis.provider,
      summary: analysis.summary,
      riskFactors: analysis.riskFactors,
      recommendations: analysis.recommendations,
      disclaimer: analysis.disclaimer,
      healthScore: analysis.healthScore,
      patientSnapshot: patient,
    });

    onProgress?.({ stage: 'completed', progress: 100 });
    return this.mapToDto(updatedReport, analysis, context.userProfileId, nextVersionNumber);
  }

  async listReports(context: ReportAccessContext): Promise<AiReportDto[]> {
    const ownedReports = await this.aiReportRepository.findManyByUserProfileId(context.userProfileId);
    const linkedReports = context.roles.includes('paciente')
      ? await this.aiReportRepository.findManyByLinkedPatientUser(context.userProfileId)
      : [];

    const merged = new Map<string, AiReportRecord>();

    for (const report of [...ownedReports, ...linkedReports]) {
      merged.set(report.id, report);
    }

    const reports = Array.from(merged.values()).sort(
      (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
    );

    return Promise.all(
      reports.map(async (report) => {
        const versionCount = await this.aiReportVersionRepository.countByReportId(report.id);
        return this.mapStoredReportToDto(report, context.userProfileId, versionCount);
      }),
    );
  }

  async getReportById(context: ReportAccessContext, reportId: string): Promise<AiReportDto | null> {
    const report = await this.aiReportRepository.findById(reportId);

    if (!report || !(await this.canAccessReport(context, report))) {
      return null;
    }

    const versionCount = await this.aiReportVersionRepository.countByReportId(report.id);
    return this.mapStoredReportToDto(report, context.userProfileId, versionCount);
  }

  async listReportVersions(context: ReportAccessContext, reportId: string): Promise<AiReportVersionDto[]> {
    const report = await this.aiReportRepository.findById(reportId);

    if (!report || !(await this.canAccessReport(context, report))) {
      throw new HttpError(404, 'Reporte no encontrado.');
    }

    const versions = await this.aiReportVersionRepository.findManyByReportId(reportId);
    return versions.map((version) => this.mapVersionToDto(version));
  }

  async deleteReport(context: ReportAccessContext, reportId: string): Promise<void> {
    this.ensureCanManageReports(context.roles);

    const report = await this.aiReportRepository.findById(reportId);

    if (!report || report.userProfileId !== context.userProfileId) {
      throw new HttpError(404, 'Reporte no encontrado.');
    }

    await this.aiReportRepository.delete(reportId);
  }

  async exportReport(
    context: ReportAccessContext,
    reportId: string,
    format: ReportExportFormat,
    versionId?: string,
  ): Promise<{ buffer: Buffer; filename: string; mimeType: string }> {
    const report = await this.aiReportRepository.findById(reportId);

    if (!report || !(await this.canAccessReport(context, report))) {
      throw new HttpError(404, 'Reporte no encontrado.');
    }

    let exportable: ExportableReport;

    if (versionId) {
      const version = await this.aiReportVersionRepository.findById(versionId);

      if (!version || version.reportId !== reportId) {
        throw new HttpError(404, 'Versión de reporte no encontrada.');
      }

      exportable = this.mapVersionToExportable(version);
    } else {
      exportable = this.mapRecordToExportable(report);
    }

    const buffer = await buildExportBuffer(exportable, format);

    return {
      buffer,
      filename: buildReportFilename(exportable, format),
      mimeType: getExportMimeType(format),
    };
  }

  async exportAllReports(
    context: ReportAccessContext,
    format: ReportExportFormat,
  ): Promise<{ buffer: Buffer; filename: string; mimeType: string }> {
    if (format !== 'xlsx') {
      throw new HttpError(400, 'La exportación masiva solo está disponible en formato XLSX.');
    }

    const reports = await this.listReports(context);

    if (!reports.length) {
      throw new HttpError(404, 'No hay reportes para exportar.');
    }

    const exportables = reports.map((report) => this.mapDtoToExportable(report));
    const buffer = await buildReportsBulkXlsx(exportables);
    const datePart = new Date().toISOString().slice(0, 10);

    return {
      buffer,
      filename: `reportes-gemelaai-${datePart}.xlsx`,
      mimeType: getExportMimeType('xlsx'),
    };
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

  private async canAccessReport(context: ReportAccessContext, report: AiReportRecord): Promise<boolean> {
    if (report.userProfileId === context.userProfileId) {
      return true;
    }

    if (!context.roles.includes('paciente')) {
      return false;
    }

    const patient = await this.patientRepository.findById(report.patientId);
    return patient?.linkedUserProfileId === context.userProfileId;
  }

  private ensureCanManageReports(roles: string[]): void {
    if (!roles.includes('admin') && !roles.includes('medico')) {
      throw new HttpError(403, 'No tienes permisos para gestionar reportes.');
    }
  }

  private mapStoredReportToDto(
    report: AiReportRecord,
    currentUserProfileId: string,
    versionCount: number,
  ): AiReportDto {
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
      versionCount,
      isOwnedByCurrentUser: report.userProfileId === currentUserProfileId,
    };
  }

  private mapToDto(
    report: AiReportRecord,
    analysis: AiAnalysisResultDto,
    currentUserProfileId: string,
    versionCount: number,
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
      versionCount,
      isOwnedByCurrentUser: report.userProfileId === currentUserProfileId,
    };
  }

  private mapVersionToDto(version: AiReportVersionRecord): AiReportVersionDto {
    return {
      id: version.id,
      reportId: version.reportId,
      versionNumber: version.versionNumber,
      patientId: version.patientId,
      patientName: version.patientName,
      summary: version.summary,
      riskFactors: this.asStringArray(version.riskFactors),
      recommendations: this.asStringArray(version.recommendations),
      healthScore: version.healthScore,
      disclaimer: version.disclaimer,
      provider: version.provider === 'gemini' ? 'gemini' : 'openai',
      archivedAt: version.archivedAt.toISOString(),
    };
  }

  private mapRecordToExportable(report: AiReportRecord): ExportableReport {
    return {
      id: report.id,
      patientId: report.patientId,
      patientName: report.patientName,
      summary: report.summary,
      riskFactors: this.asStringArray(report.riskFactors),
      recommendations: this.asStringArray(report.recommendations),
      healthScore: report.healthScore,
      disclaimer: report.disclaimer,
      provider: report.provider,
      createdAt: report.createdAt.toISOString(),
    };
  }

  private mapVersionToExportable(version: AiReportVersionRecord): ExportableReport {
    return {
      id: version.id,
      patientId: version.patientId,
      patientName: version.patientName,
      summary: version.summary,
      riskFactors: this.asStringArray(version.riskFactors),
      recommendations: this.asStringArray(version.recommendations),
      healthScore: version.healthScore,
      disclaimer: version.disclaimer,
      provider: version.provider,
      createdAt: version.archivedAt.toISOString(),
      versionLabel: `Versión archivada ${version.versionNumber}`,
    };
  }

  private mapDtoToExportable(report: AiReportDto): ExportableReport {
    return {
      id: report.id,
      patientId: report.patientId,
      patientName: report.patientName,
      summary: report.summary,
      riskFactors: report.riskFactors,
      recommendations: report.recommendations,
      healthScore: report.healthScore,
      disclaimer: report.disclaimer,
      provider: report.provider,
      createdAt: report.createdAt,
    };
  }

  private asStringArray(value: unknown): string[] {
    if (Array.isArray(value)) {
      return value.filter((item): item is string => typeof item === 'string');
    }

    return [];
  }
}
