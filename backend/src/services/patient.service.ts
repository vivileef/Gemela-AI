import type {
  AddHistoryEntryInput,
  CareTeamMemberDto,
  CreatePatientInput,
  CreateWellnessLogInput,
  DigitalTwinSummaryDto,
  ListWellnessLogsQuery,
  PatientDto,
  PatientSelfProfileDto,
  PatientRiskLevel,
  PatientStatus,
  RecordExportFormat,
  CareLinkStatus,
  UpdateConsentInput,
  UpdatePatientInput,
  UpdateSelfPatientInput,
  WellnessLogDto,
} from '../dto/patient.dto';
import { CURRENT_CONSENT_VERSION, wellnessProfileSchema } from '../dto/patient.dto';
import type { PatientAiInput } from '../dto/ai.dto';
import {
  buildWellnessRecommendations,
  buildWellnessRiskFactors,
  buildWellnessTwinIndicators,
  buildWellnessLogRecommendations,
  buildWellnessLogRiskFactors,
  buildWellnessLogTwinIndicators,
  calculateWellnessScoreAdjustment,
  calculateWellnessLogScoreAdjustment,
  mapWellnessLogsToTrendPoints,
  normalizeWellnessProfile,
} from '../lib/wellness-insights';
import { HttpError } from '../utils/http-error';
import type { PatientRecord, WellnessLogRecord } from '../repositories/db.types';
import type { AiReportRepository } from '../repositories/ai-report.repository';
import type { MessagesRepository } from '../repositories/messages.repository';
import type { PatientRepository } from '../repositories/patient.repository';
import type { UserRepository } from '../repositories/user.repository';
import type { DoctorArchivedPatientsRepository } from '../repositories/doctor-archived-patients.repository';
import { ensureDoctorPatientConversation, isDoctorPatientLink, isPendingCareRequest } from './care-link.service';
import type { AuditLogService } from './audit-log.service';
import {
  buildRecordExportBuffer,
  buildRecordFilename,
  getRecordExportMimeType,
  type ExportableMedicalRecord,
} from './record-export.service';

interface PatientAccessContext {
  userProfileId: string;
  roles: string[];
  email?: string;
}

export class PatientService {
  constructor(
    private readonly patientRepository: PatientRepository,
    private readonly userRepository: UserRepository,
    private readonly aiReportRepository: AiReportRepository,
    private readonly messagesRepository: MessagesRepository,
    private readonly doctorArchivedPatientsRepository: DoctorArchivedPatientsRepository,
    private readonly auditLogService?: AuditLogService,
  ) {}

  async listPatients(context: PatientAccessContext): Promise<PatientDto[]> {
    if (context.roles.includes('admin')) {
      const patients = await this.patientRepository.findManyAll();
      return patients.map((patient) => this.mapToDto(patient, new Set()));
    }

    if (context.roles.includes('paciente')) {
      const patients = await this.patientRepository.findManyByLinkedUser(context.userProfileId);
      return patients.map((patient) => this.mapToDto(patient, new Set()));
    }

    const [ownedPatients, pendingPatients, archivedPatientIds] = await Promise.all([
      this.patientRepository.findManyByOwner(context.userProfileId),
      this.patientRepository.findManyPendingCareRequests(),
      this.doctorArchivedPatientsRepository.findPatientIdsByDoctor(context.userProfileId),
    ]);

    const archivedIds = new Set(archivedPatientIds);
    const ownedIds = new Set(ownedPatients.map((patient) => patient.id));
    const patients = [
      ...pendingPatients.filter((patient) => !ownedIds.has(patient.id)),
      ...ownedPatients,
    ];

    return patients.map((patient) => this.mapToDto(patient, archivedIds));
  }

  async linkAccountOnRegistration(userProfileId: string, email: string, fullName: string): Promise<PatientDto | null> {
    return this.ensurePatientAccountLink(userProfileId, email, fullName);
  }

  async ensurePatientAccountLink(userProfileId: string, email: string, fullName: string): Promise<PatientDto | null> {
    const matchedRecord = await this.patientRepository.findUnlinkedByContactEmail(email);

    if (matchedRecord) {
      const existingLinked = await this.patientRepository.findManyByLinkedUser(userProfileId);

      for (const existing of existingLinked) {
        if (existing.id === matchedRecord.id) {
          return this.mapToDto(existing, new Set());
        }

        if (existing.ownerUserProfileId === userProfileId) {
          await this.patientRepository.delete(existing.id);
        }
      }

      const linked = await this.patientRepository.linkToUserProfile(matchedRecord.id, userProfileId);
      await this.ensureCareConversation(linked);
      return this.mapToDto(linked, new Set());
    }

    const existingLinked = await this.patientRepository.findManyByLinkedUser(userProfileId);
    if (existingLinked.length > 0) {
      return this.mapToDto(existingLinked[0], new Set());
    }

    const patient = await this.createSelfServicePatient(userProfileId, email, fullName);
    return this.mapToDto(patient, new Set());
  }

  async tryLinkPatientByContactEmail(patientId: string, contactEmail?: string | null): Promise<void> {
    const normalizedEmail = contactEmail?.trim().toLowerCase();
    if (!normalizedEmail) {
      return;
    }

    const account = await this.userRepository.findByEmail(normalizedEmail);
    if (!account) {
      return;
    }

    const patient = await this.patientRepository.findById(patientId);
    if (!patient || patient.linkedUserProfileId === account.id) {
      return;
    }

    if (patient.linkedUserProfileId && patient.linkedUserProfileId !== account.id) {
      return;
    }

    const existingLinked = await this.patientRepository.findManyByLinkedUser(account.id);
    for (const existing of existingLinked) {
      if (existing.id === patientId) {
        return;
      }

      if (existing.ownerUserProfileId === account.id) {
        await this.patientRepository.delete(existing.id);
      }
    }

    await this.patientRepository.linkToUserProfile(patientId, account.id);
    const linked = await this.patientRepository.findById(patientId);
    if (linked) {
      await this.ensureCareConversation(linked);
    }
  }

  async getPatient(context: PatientAccessContext, patientId: string): Promise<PatientDto> {
    const patient = await this.requireAccessiblePatient(context, patientId);
    await this.recordAccess(context, patientId, 'view', 'patient');
    const archivedIds = await this.getArchivedIdsForDoctor(context);
    return this.mapToDto(patient, archivedIds);
  }

  async acceptPatient(context: PatientAccessContext, patientId: string): Promise<PatientDto> {
    this.assertCanManagePatients(context);

    const patient = await this.patientRepository.findById(patientId);

    if (!patient) {
      throw new HttpError(404, 'Paciente no encontrado.');
    }

    if (!isPendingCareRequest(patient)) {
      throw new HttpError(400, 'Esta ficha clínica no está pendiente de aceptación.');
    }

    const transferred = await this.patientRepository.transferOwnership(patientId, context.userProfileId);
    await this.ensureCareConversation(transferred);

    const archivedIds = await this.getArchivedIdsForDoctor(context);
    return this.mapToDto(transferred, archivedIds);
  }

  async archivePatient(context: PatientAccessContext, patientId: string): Promise<PatientDto> {
    this.assertCanManagePatients(context);

    const patient = await this.requireAccessiblePatient(context, patientId);

    if (patient.ownerUserProfileId !== context.userProfileId && !context.roles.includes('admin')) {
      throw new HttpError(403, 'Solo puedes retirar pacientes de tu propia lista.');
    }

    if (isPendingCareRequest(patient)) {
      throw new HttpError(400, 'No puedes retirar una solicitud pendiente. Acepta o ignora la solicitud.');
    }

    await this.doctorArchivedPatientsRepository.archive(context.userProfileId, patientId);

    const archivedIds = await this.getArchivedIdsForDoctor(context);
    return this.mapToDto(patient, archivedIds);
  }

  async restorePatient(context: PatientAccessContext, patientId: string): Promise<PatientDto> {
    this.assertCanManagePatients(context);

    const patient = await this.requireAccessiblePatient(context, patientId);
    await this.doctorArchivedPatientsRepository.restore(context.userProfileId, patientId);

    const archivedIds = await this.getArchivedIdsForDoctor(context);
    return this.mapToDto(patient, archivedIds);
  }

  async createPatient(context: PatientAccessContext, input: CreatePatientInput): Promise<PatientDto> {
    this.assertCanManagePatients(context);
    const metrics = this.calculateMetrics(input, []);
    const patient = await this.patientRepository.create(context.userProfileId, {
      ...input,
      ...metrics,
    });

    await this.tryLinkPatientByContactEmail(patient.id, patient.contactEmail);

    const refreshed = await this.patientRepository.findById(patient.id);
    if (refreshed) {
      await this.ensureCareConversation(refreshed);
    }

    return this.mapToDto(refreshed ?? patient, new Set());
  }

  async updatePatient(context: PatientAccessContext, patientId: string, input: UpdatePatientInput): Promise<PatientDto> {
    this.assertCanManagePatients(context);
    const existing = await this.requireAccessiblePatient(context, patientId);
    const metrics = this.calculateMetrics(input, existing.history);
    const wellnessProfile = input.wellnessProfile
      ? wellnessProfileSchema.parse({ ...existing.wellnessProfile, ...input.wellnessProfile })
      : undefined;
    const patient = await this.patientRepository.update(patientId, {
      ...input,
      ...metrics,
      wellnessProfile,
    });

    if (wellnessProfile) {
      await this.syncWellnessLogFromProfile(patientId, wellnessProfile, patient.menstrualCycle);
    }

    await this.tryLinkPatientByContactEmail(patientId, input.contactEmail ?? patient.contactEmail);

    const refreshed = await this.patientRepository.findById(patientId);
    if (refreshed) {
      await this.ensureCareConversation(refreshed);
    }

    return this.mapToDto(refreshed ?? patient, new Set());
  }

  async getSelfProfile(context: PatientAccessContext): Promise<PatientSelfProfileDto> {
    this.assertIsPatient(context);
    const patient = await this.reconcilePatientLink(context);
    await this.recordAccess(context, patient.id, 'self_view', 'patient');
    return this.mapToSelfDto(patient);
  }

  async updateSelfProfile(context: PatientAccessContext, input: UpdateSelfPatientInput): Promise<PatientSelfProfileDto> {
    this.assertIsPatient(context);
    const existing = await this.requireLinkedPatient(context);
    const metrics = this.calculateMetrics(input, existing.history);
    const wellnessProfile = input.wellnessProfile
      ? wellnessProfileSchema.parse({ ...existing.wellnessProfile, ...input.wellnessProfile })
      : undefined;
    const patient = await this.patientRepository.update(existing.id, {
      ...input,
      contactEmail: existing.contactEmail ?? undefined,
      ...metrics,
      profileCompleted: input.profileCompleted ?? existing.profileCompleted,
      wellnessProfile,
    });

    if (wellnessProfile) {
      await this.syncWellnessLogFromProfile(existing.id, wellnessProfile, patient.menstrualCycle);
    }

    return this.mapToSelfDto(patient);
  }

  async listMyWellnessLogs(context: PatientAccessContext, query: ListWellnessLogsQuery): Promise<WellnessLogDto[]> {
    this.assertIsPatient(context);
    const patient = await this.requireLinkedPatient(context);
    const logs = await this.patientRepository.findWellnessLogsByPatientId(patient.id, query.days);
    return logs.map((log) => this.mapWellnessLogToDto(log));
  }

  async addMyWellnessLog(context: PatientAccessContext, input: CreateWellnessLogInput): Promise<WellnessLogDto> {
    this.assertIsPatient(context);
    const patient = await this.requireLinkedPatient(context);
    const log = await this.patientRepository.upsertWellnessLog(patient.id, input);
    await this.syncWellnessProfileFromLog(patient.id, patient.wellnessProfile, input);
    return this.mapWellnessLogToDto(log);
  }

  async listPatientWellnessLogs(
    context: PatientAccessContext,
    patientId: string,
    query: ListWellnessLogsQuery,
  ): Promise<WellnessLogDto[]> {
    await this.requireAccessiblePatient(context, patientId);
    await this.recordAccess(context, patientId, 'wellness_logs', 'patient_wellness_logs');
    const logs = await this.patientRepository.findWellnessLogsByPatientId(patientId, query.days);
    return logs.map((log) => this.mapWellnessLogToDto(log));
  }

  async updateSelfConsent(context: PatientAccessContext, input: UpdateConsentInput): Promise<PatientSelfProfileDto> {
    this.assertIsPatient(context);
    const existing = await this.requireLinkedPatient(context);

    if (!input.accepted) {
      throw new HttpError(400, 'Debes aceptar el consentimiento para continuar usando tu expediente clínico.');
    }

    const patient = await this.patientRepository.updateConsent(existing.id, {
      accepted: true,
      version: CURRENT_CONSENT_VERSION,
    });

    return this.mapToSelfDto(patient);
  }

  async exportSelfRecord(
    context: PatientAccessContext,
    format: RecordExportFormat,
  ): Promise<{ buffer: Buffer; filename: string; mimeType: string }> {
    this.assertIsPatient(context);
    const patient = await this.requireLinkedPatient(context);

    if (!patient.healthDataConsent) {
      throw new HttpError(403, 'Debes aceptar el consentimiento de datos de salud antes de exportar tu expediente.');
    }

    const selfProfile = await this.mapToSelfDto(patient);
    const reports = await this.aiReportRepository.findManyByLinkedPatientUser(context.userProfileId);
    const wellnessLogs = await this.patientRepository.findWellnessLogsByPatientId(patient.id, 30);
    const exportable: ExportableMedicalRecord = {
      patient: this.mapToDto(patient, new Set()),
      careTeam: selfProfile.careTeam,
      healthDataConsent: patient.healthDataConsent,
      healthDataConsentAt: patient.healthDataConsentAt?.toISOString() ?? null,
      healthDataConsentVersion: patient.healthDataConsentVersion,
      wellnessLogs: wellnessLogs.map((log) => this.mapWellnessLogToDto(log)),
      reports: reports.map((report) => ({
        id: report.id,
        summary: report.summary,
        healthScore: report.healthScore,
        createdAt: report.createdAt.toISOString(),
      })),
      exportedAt: new Date().toISOString(),
    };

    const buffer = await buildRecordExportBuffer(exportable, format);

    await this.recordAccess(context, patient.id, 'export', 'patient', { format });

    return {
      buffer,
      filename: buildRecordFilename(exportable, format),
      mimeType: getRecordExportMimeType(format),
    };
  }

  async deletePatient(context: PatientAccessContext, patientId: string): Promise<void> {
    this.assertCanManagePatients(context);
    await this.requireAccessiblePatient(context, patientId);
    await this.patientRepository.delete(patientId);
  }

  async addHistoryEntry(
    context: PatientAccessContext,
    patientId: string,
    input: AddHistoryEntryInput,
  ): Promise<PatientDto> {
    this.assertCanManagePatients(context);
    await this.requireAccessiblePatient(context, patientId);
    await this.patientRepository.addHistoryEntry(patientId, input);

    const updated = await this.patientRepository.findById(patientId);

    if (!updated) {
      throw new HttpError(404, 'Paciente no encontrado.');
    }

    const metrics = this.calculateMetrics(
      {
        fullName: updated.fullName,
        age: updated.age,
        weightKg: updated.weightKg,
        heightCm: updated.heightCm,
        bloodPressure: updated.bloodPressure,
        medicalHistorySummary: updated.medicalHistorySummary,
        medications: updated.medications,
        allergies: updated.allergies,
        menstrualCycle: updated.menstrualCycle,
        pregnancies: updated.pregnancies,
        observations: updated.observations,
      },
      updated.history,
    );

    const patient = await this.patientRepository.update(patientId, {
      fullName: updated.fullName,
      age: updated.age,
      weightKg: updated.weightKg,
      heightCm: updated.heightCm,
      bloodPressure: updated.bloodPressure,
      medicalHistorySummary: updated.medicalHistorySummary,
      medications: updated.medications,
      allergies: updated.allergies,
      menstrualCycle: updated.menstrualCycle,
      pregnancies: updated.pregnancies,
      observations: updated.observations,
      ...metrics,
    });

    return this.mapToDto(patient, new Set());
  }

  async getTwinSummary(context: PatientAccessContext, patientId: string): Promise<DigitalTwinSummaryDto> {
    const patient = await this.requireAccessiblePatient(context, patientId);
    await this.recordAccess(context, patientId, 'twin_summary', 'patient');
    const logs = await this.patientRepository.findWellnessLogsByPatientId(patientId, 30);
    return this.buildTwinSummary(patient, logs);
  }

  async getPatientForAnalysis(context: PatientAccessContext, patientId: string): Promise<PatientAiInput> {
    const patient = await this.requireAccessiblePatient(context, patientId);
    await this.recordAccess(context, patientId, 'analysis_prep', 'patient');
    const logs = await this.patientRepository.findWellnessLogsByPatientId(patientId, 30);
    return {
      ...this.mapToAiInput(patient),
      wellnessLogs: logs.map((log) => ({
        recordedAt: log.recordedAt,
        sleepHours: log.sleepHours,
        sleepQuality: log.sleepQuality,
        wellbeingScore: log.wellbeingScore,
        emotionalState: log.emotionalState,
        stressLevel: log.stressLevel,
        cycleDay: log.cycleDay,
        cycleSymptoms: log.cycleSymptoms,
      })),
    };
  }

  private assertCanManagePatients(context: PatientAccessContext): void {
    if (context.roles.includes('admin') || context.roles.includes('medico')) {
      return;
    }

    throw new HttpError(403, 'No tienes permisos para modificar pacientes.');
  }

  private assertIsPatient(context: PatientAccessContext): void {
    if (!context.roles.includes('paciente')) {
      throw new HttpError(403, 'Solo las cuentas de paciente pueden acceder a este perfil.');
    }
  }

  private async requireLinkedPatient(context: PatientAccessContext): Promise<PatientRecord> {
    return this.reconcilePatientLink(context);
  }

  private async reconcilePatientLink(context: PatientAccessContext): Promise<PatientRecord> {
    const linkedPatients = await this.patientRepository.findManyByLinkedUser(context.userProfileId);
    const doctorOwned = linkedPatients.find(isDoctorPatientLink);

    if (doctorOwned) {
      await this.ensureCareConversation(doctorOwned);
      return doctorOwned;
    }

    const email = context.email?.trim().toLowerCase();
    if (email) {
      const doctorRecord = await this.patientRepository.findUnlinkedByContactEmail(email);

      if (doctorRecord) {
        for (const orphan of linkedPatients) {
          if (orphan.ownerUserProfileId === context.userProfileId) {
            await this.patientRepository.delete(orphan.id);
          }
        }

        const linked = await this.patientRepository.linkToUserProfile(doctorRecord.id, context.userProfileId);
        await this.ensureCareConversation(linked);
        return linked;
      }
    }

    if (linkedPatients.length) {
      return linkedPatients[0];
    }

    throw new HttpError(404, 'No tienes una ficha clínica vinculada. Contacta a tu médico.');
  }

  private async ensureCareConversation(patient: PatientRecord): Promise<void> {
    if (!isDoctorPatientLink(patient) || !patient.linkedUserProfileId) {
      return;
    }

    await ensureDoctorPatientConversation(
      this.messagesRepository,
      this.userRepository,
      patient.ownerUserProfileId,
      patient.linkedUserProfileId,
    );
  }

  private async requireAccessiblePatient(context: PatientAccessContext, patientId: string): Promise<PatientRecord> {
    const patient = await this.patientRepository.findById(patientId);

    if (!patient) {
      throw new HttpError(404, 'Paciente no encontrado.');
    }

    if (!context.roles.includes('admin') && patient.ownerUserProfileId !== context.userProfileId) {
      if (context.roles.includes('medico') && isPendingCareRequest(patient)) {
        return patient;
      }

      if (!context.roles.includes('paciente') || patient.linkedUserProfileId !== context.userProfileId) {
        throw new HttpError(403, 'No tienes permisos para acceder a este paciente.');
      }
    }

    return patient;
  }

  private async recordAccess(
    context: PatientAccessContext,
    patientId: string,
    action: 'view' | 'self_view' | 'export' | 'twin_summary' | 'wellness_logs' | 'analysis_prep',
    resource: string,
    metadata?: Record<string, unknown>,
  ): Promise<void> {
    if (!this.auditLogService) {
      return;
    }

    await this.auditLogService.logAccess({
      actorUserProfileId: context.userProfileId,
      patientId,
      action,
      resource,
      metadata,
    });
  }

  private async createSelfServicePatient(userProfileId: string, email: string, fullName: string): Promise<PatientRecord> {
    const input: CreatePatientInput = {
      fullName,
      age: 30,
      weightKg: 65,
      heightCm: 165,
      bloodPressure: '120/80 mmHg',
      medicalHistorySummary: 'Ficha clínica creada al registrarse. Completa tu información con tu médico.',
      medications: [],
      allergies: [],
      menstrualCycle: {
        regular: true,
        lastPeriod: new Date().toISOString().slice(0, 10),
        cycleLength: 28,
      },
      pregnancies: 0,
      observations: 'Perfil inicial generado automáticamente al crear la cuenta.',
      contactEmail: email,
    };

    const metrics = this.calculateMetrics(input, []);
    return this.patientRepository.create(userProfileId, {
      ...input,
      ...metrics,
      linkedUserProfileId: userProfileId,
      profileCompleted: false,
    });
  }

  private calculateMetrics(
    input: CreatePatientInput,
    history: PatientRecord['history'],
  ): { bmi: number; riskLevel: PatientRiskLevel; status: PatientStatus } {
    const bmi = this.calculateBmi(input.weightKg, input.heightCm);
    const draft: Pick<PatientRecord, 'age' | 'bmi' | 'menstrualCycle' | 'medications' | 'history'> = {
      age: input.age,
      bmi,
      menstrualCycle: input.menstrualCycle,
      medications: input.medications,
      history,
    };
    const riskLevel = this.calculateRiskLevel(draft);
    const status = this.calculateStatus(riskLevel, history.length);

    return { bmi, riskLevel, status };
  }

  private calculateBmi(weightKg: number, heightCm: number): number {
    const heightM = heightCm / 100;
    return Number((weightKg / (heightM * heightM)).toFixed(1));
  }

  private calculateRiskLevel(patient: Pick<PatientRecord, 'age' | 'bmi' | 'menstrualCycle' | 'medications' | 'history'>): PatientRiskLevel {
    let score = 0;

    if (patient.bmi >= 30) score += 2;
    else if (patient.bmi >= 25) score += 1;

    if (patient.age >= 40) score += 1;
    if (!patient.menstrualCycle.regular) score += 1;
    if (patient.history.length >= 3) score += 1;
    if (patient.medications.length >= 3) score += 1;

    if (score >= 4) return 'high';
    if (score >= 2) return 'medium';
    return 'low';
  }

  private calculateStatus(riskLevel: PatientRiskLevel, historyLength: number): PatientStatus {
    if (riskLevel === 'high') return 'attention';
    if (riskLevel === 'medium') return historyLength > 0 ? 'monitoring' : 'attention';
    return 'stable';
  }

  private buildTwinSummary(patient: PatientRecord, wellnessLogs: WellnessLogRecord[]): DigitalTwinSummaryDto {
    const riskLevel = this.calculateRiskLevel(patient);
    const healthScore = this.calculateHealthScore(patient, riskLevel, wellnessLogs);
    const wellness = normalizeWellnessProfile(patient.wellnessProfile);
    const logTrends = mapWellnessLogsToTrendPoints(wellnessLogs);

    return {
      patientId: patient.id,
      patientName: patient.fullName,
      healthScore,
      state: this.describeState(healthScore),
      riskLevel,
      indicators: [
        ...buildWellnessTwinIndicators(wellness),
        ...buildWellnessLogTwinIndicators(logTrends),
        {
          label: 'IMC',
          value: patient.bmi.toFixed(1),
          note: 'Índice calculado a partir del peso y la altura.',
          trend: patient.bmi >= 30 ? 'up' : patient.bmi >= 25 ? 'stable' : 'down',
        },
        {
          label: 'Presión arterial',
          value: patient.bloodPressure,
          note: 'Lectura registrada en el último control.',
          trend: riskLevel === 'high' ? 'up' : 'stable',
        },
        {
          label: 'Seguimiento',
          value: patient.history.length.toString(),
          note: 'Entradas registradas en el historial médico.',
          trend: patient.history.length > 2 ? 'up' : 'stable',
        },
      ],
      evolution: this.buildEvolutionSeries(patient, healthScore, wellnessLogs),
      risks: [...this.buildRisks(patient), ...buildWellnessRiskFactors(wellness), ...buildWellnessLogRiskFactors(logTrends)],
      recommendations: [
        ...this.buildRecommendations(patient),
        ...buildWellnessRecommendations(wellness),
        ...buildWellnessLogRecommendations(logTrends),
      ],
      warning: 'La gemela digital ofrece análisis informativo y no sustituye la atención médica.',
    };
  }

  private calculateHealthScore(patient: PatientRecord, riskLevel: PatientRiskLevel, wellnessLogs: WellnessLogRecord[] = []): number {
    let score = 88;
    const wellness = normalizeWellnessProfile(patient.wellnessProfile);
    const logTrends = mapWellnessLogsToTrendPoints(wellnessLogs);

    if (patient.bmi >= 30) score -= 15;
    else if (patient.bmi >= 25) score -= 8;

    if (!patient.menstrualCycle.regular) score -= 6;
    if (patient.history.length > 1) score -= Math.min(patient.history.length * 2, 10);
    if (patient.age >= 40) score -= 5;
    if (patient.allergies.length > 1) score -= 3;

    if (riskLevel === 'medium') score -= 5;
    if (riskLevel === 'high') score -= 12;

    score += calculateWellnessScoreAdjustment(wellness);
    score += calculateWellnessLogScoreAdjustment(logTrends);

    return Math.max(52, Math.min(96, score));
  }

  private describeState(score: number): string {
    if (score >= 85) return 'Estado general favorable';
    if (score >= 70) return 'Seguimiento preventivo recomendado';
    return 'Monitoreo cercano sugerido';
  }

  private buildEvolutionSeries(patient: PatientRecord, baseScore: number, wellnessLogs: WellnessLogRecord[] = []) {
    if (wellnessLogs.length >= 3) {
      return wellnessLogs.slice(-6).map((log) => ({
        month: new Date(`${log.recordedAt}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }),
        score: Math.max(50, Math.min(96, Math.round(52 + log.wellbeingScore * 4.4))),
      }));
    }

    return [
      { month: 'Ene', score: Math.max(50, baseScore - 7) },
      { month: 'Feb', score: Math.max(50, baseScore - 5) },
      { month: 'Mar', score: Math.max(50, baseScore - 3) },
      { month: 'Abr', score: Math.max(50, baseScore - 2) },
      { month: 'May', score: Math.max(50, baseScore - 1) },
      { month: 'Jun', score: baseScore },
    ];
  }

  private buildRisks(patient: PatientRecord): string[] {
    const risks = [
      patient.bmi >= 25 ? 'Tendencia a sobrepeso que conviene vigilar.' : 'Peso dentro de un rango estable.',
      patient.menstrualCycle.regular ? 'Ciclo menstrual regular.' : 'Ciclo menstrual irregular para seguimiento.',
    ];

    if (patient.age >= 40) {
      risks.push('Recomendable reforzar controles preventivos por edad.');
    }

    return risks;
  }

  private buildRecommendations(patient: PatientRecord): string[] {
    const recommendations = [
      'Mantener controles periódicos y registrar cambios relevantes.',
      'Priorizar descanso, hidratación y actividad física moderada.',
    ];

    if (patient.bmi >= 25) {
      recommendations.push('Reforzar hábitos alimentarios y seguimiento del IMC.');
    }

    if (!patient.menstrualCycle.regular) {
      recommendations.push('Registrar variaciones del ciclo para observación médica.');
    }

    return recommendations;
  }

  private mapToAiInput(patient: PatientRecord): PatientAiInput {
    return {
      id: patient.id,
      fullName: patient.fullName,
      age: patient.age,
      weightKg: patient.weightKg,
      heightCm: patient.heightCm,
      bmi: patient.bmi,
      bloodPressure: patient.bloodPressure,
      medicalHistorySummary: patient.medicalHistorySummary,
      medications: patient.medications,
      allergies: patient.allergies,
      menstrualCycle: patient.menstrualCycle,
      pregnancies: patient.pregnancies,
      observations: patient.observations,
      wellnessProfile: patient.wellnessProfile,
    };
  }

  private async resolveCareTeam(patient: PatientRecord): Promise<CareTeamMemberDto | null> {
    if (patient.ownerUserProfileId === patient.linkedUserProfileId) {
      return null;
    }

    const doctor = await this.userRepository.findById(patient.ownerUserProfileId);

    if (!doctor) {
      return null;
    }

    return {
      id: doctor.id,
      name: doctor.fullName,
      email: doctor.email,
      roleLabel: 'Médico responsable',
    };
  }

  private async mapToSelfDto(patient: PatientRecord): Promise<PatientSelfProfileDto> {
    return {
      ...this.mapToDto(patient, new Set()),
      careTeam: await this.resolveCareTeam(patient),
      healthDataConsent: patient.healthDataConsent,
      healthDataConsentAt: patient.healthDataConsentAt?.toISOString() ?? null,
      healthDataConsentVersion: patient.healthDataConsentVersion,
    };
  }

  private mapWellnessLogToDto(log: WellnessLogRecord): WellnessLogDto {
    return {
      id: log.id,
      recordedAt: log.recordedAt,
      sleepHours: log.sleepHours,
      sleepQuality: log.sleepQuality,
      wellbeingScore: log.wellbeingScore,
      emotionalState: log.emotionalState,
      cycleDay: log.cycleDay,
      cycleSymptoms: log.cycleSymptoms,
      stressLevel: log.stressLevel,
      notes: log.notes,
      createdAt: log.createdAt.toISOString(),
    };
  }

  private async syncWellnessProfileFromLog(
    patientId: string,
    currentProfile: PatientRecord['wellnessProfile'],
    input: CreateWellnessLogInput,
  ): Promise<void> {
    const wellnessProfile = wellnessProfileSchema.parse({
      ...currentProfile,
      sleepHours: input.sleepHours,
      sleepQuality: input.sleepQuality,
      wellbeingScore: input.wellbeingScore,
      emotionalState: input.emotionalState,
    });

    await this.patientRepository.updateWellnessProfile(patientId, wellnessProfile);
  }

  private async syncWellnessLogFromProfile(
    patientId: string,
    profile: PatientRecord['wellnessProfile'],
    menstrualCycle: PatientRecord['menstrualCycle'],
  ): Promise<void> {
    await this.patientRepository.upsertWellnessLog(patientId, {
      sleepHours: profile.sleepHours,
      sleepQuality: profile.sleepQuality,
      wellbeingScore: profile.wellbeingScore,
      emotionalState: profile.emotionalState,
      cycleDay: this.computeCycleDay(menstrualCycle.lastPeriod, menstrualCycle.cycleLength),
      cycleSymptoms: '',
      notes: '',
    });
  }

  private computeCycleDay(lastPeriod: string, cycleLength: number, recordedAt?: string): number | null {
    const today = recordedAt ?? new Date().toISOString().slice(0, 10);
    const last = new Date(`${lastPeriod}T12:00:00`);
    const current = new Date(`${today}T12:00:00`);
    const diffDays = Math.floor((current.getTime() - last.getTime()) / 86_400_000);

    if (diffDays < 0 || cycleLength <= 0) {
      return null;
    }

    return (diffDays % cycleLength) + 1;
  }

  private async getArchivedIdsForDoctor(context: PatientAccessContext): Promise<Set<string>> {
    if (!context.roles.includes('medico') && !context.roles.includes('admin')) {
      return new Set();
    }

    if (context.roles.includes('admin')) {
      return new Set();
    }

    const archivedPatientIds = await this.doctorArchivedPatientsRepository.findPatientIdsByDoctor(
      context.userProfileId,
    );

    return new Set(archivedPatientIds);
  }

  private resolveCareLinkStatus(patient: PatientRecord, archivedIds: Set<string>): CareLinkStatus {
    if (archivedIds.has(patient.id)) {
      return 'archived';
    }

    if (isPendingCareRequest(patient)) {
      return 'pending';
    }

    if (isDoctorPatientLink(patient)) {
      return 'active';
    }

    return 'self';
  }

  private mapToDto(patient: PatientRecord, archivedIds: Set<string> = new Set()): PatientDto {
    return {
      id: patient.id,
      fullName: patient.fullName,
      age: patient.age,
      weightKg: patient.weightKg,
      heightCm: patient.heightCm,
      bmi: patient.bmi,
      bloodPressure: patient.bloodPressure,
      medicalHistorySummary: patient.medicalHistorySummary,
      medications: patient.medications,
      allergies: patient.allergies,
      menstrualCycle: patient.menstrualCycle,
      pregnancies: patient.pregnancies,
      observations: patient.observations,
      contactEmail: patient.contactEmail,
      profileCompleted: patient.profileCompleted,
      riskLevel: patient.riskLevel,
      status: patient.status,
      history: patient.history.map((entry) => ({
        id: entry.id,
        date: entry.date,
        category: entry.category as PatientDto['history'][number]['category'],
        title: entry.title,
        notes: entry.notes,
      })),
      wellnessProfile: wellnessProfileSchema.parse(patient.wellnessProfile),
      careLinkStatus: this.resolveCareLinkStatus(patient, archivedIds),
      createdAt: patient.createdAt.toISOString(),
      updatedAt: patient.updatedAt.toISOString(),
    };
  }
}
