import { Router } from 'express';
import { AuditController } from '../controllers/audit.controller';
import { auditLogService } from '../container';
import { authenticateRequest } from '../middleware/auth.middleware';
import { authorizeRoles, createRateLimiter } from '../middleware/security.middleware';

const auditController = new AuditController(auditLogService);

export const auditRouter = Router();

auditRouter.get(
  '/patients/:patientId/access-logs',
  createRateLimiter(),
  authenticateRequest,
  authorizeRoles('admin', 'medico', 'paciente'),
  auditController.listPatientLogs,
);
