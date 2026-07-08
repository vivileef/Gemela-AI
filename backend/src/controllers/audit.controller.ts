import type { Request, Response } from 'express';
import type { AuditLogService } from '../services/audit-log.service';
import { listAuditLogsQuerySchema } from '../dto/audit-log.dto';
import { asyncHandler } from '../utils/async-handler';
import { HttpError } from '../utils/http-error';

function getContext(req: Request) {
  if (!req.auth) {
    throw new HttpError(401, 'No se pudo validar la sesión del usuario.');
  }

  return {
    userProfileId: req.auth.userProfileId,
    roles: req.auth.roles,
  };
}

export class AuditController {
  constructor(private readonly auditLogService: AuditLogService) {}

  listPatientLogs = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const query = listAuditLogsQuerySchema.parse(req.query);
    const logs = await this.auditLogService.listPatientAccessLogs(
      getContext(req),
      req.params.patientId as string,
      query,
    );

    res.status(200).json({ data: logs });
  });
}
