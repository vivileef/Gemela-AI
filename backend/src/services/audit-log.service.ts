import type { ListAuditLogsQuery, RecordAccessAction, RecordAccessLogDto } from '../dto/audit-log.dto';
import { HttpError } from '../utils/http-error';
import type { AuditLogRepository } from '../repositories/audit-log.repository';
import type { PatientRepository } from '../repositories/patient.repository';

interface AuditContext {
  userProfileId: string;
  roles: string[];
}

export class AuditLogService {
  constructor(
    private readonly auditLogRepository: AuditLogRepository,
    private readonly patientRepository: PatientRepository,
  ) {}

  async logAccess(input: {
    actorUserProfileId: string;
    patientId: string;
    action: RecordAccessAction;
    resource: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    try {
      await this.auditLogRepository.insert(input);
    } catch (error) {
      console.warn('[gemela-ai] No fue posible registrar acceso al expediente:', error);
    }
  }

  async listPatientAccessLogs(
    context: AuditContext,
    patientId: string,
    query: ListAuditLogsQuery,
  ): Promise<RecordAccessLogDto[]> {
    await this.assertCanViewAuditLogs(context, patientId);

    const logs = await this.auditLogRepository.findByPatientId(patientId, query.limit);
    return logs.map((log) => ({
      id: log.id,
      actorUserProfileId: log.actorUserProfileId,
      patientId: log.patientId,
      action: log.action,
      resource: log.resource,
      metadata: log.metadata,
      createdAt: log.createdAt.toISOString(),
    }));
  }

  private async assertCanViewAuditLogs(context: AuditContext, patientId: string): Promise<void> {
    const patient = await this.patientRepository.findById(patientId);

    if (!patient) {
      throw new HttpError(404, 'Paciente no encontrado.');
    }

    if (context.roles.includes('admin')) {
      return;
    }

    if (context.roles.includes('medico') && patient.ownerUserProfileId === context.userProfileId) {
      return;
    }

    if (context.roles.includes('paciente') && patient.linkedUserProfileId === context.userProfileId) {
      return;
    }

    throw new HttpError(403, 'No tienes permisos para consultar el historial de accesos.');
  }
}
