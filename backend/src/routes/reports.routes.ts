import { Router } from 'express';
import { ReportsController } from '../controllers/reports.controller';
import { authenticateRequest } from '../middleware/auth.middleware';
import { authorizeRoles, createRateLimiter } from '../middleware/security.middleware';
import { aiService } from '../container';

const reportsController = new ReportsController(aiService);

export const reportsRouter = Router();

reportsRouter.get('/', createRateLimiter(), authenticateRequest, authorizeRoles('admin', 'medico', 'paciente'), reportsController.list);
reportsRouter.get('/:reportId', createRateLimiter(), authenticateRequest, authorizeRoles('admin', 'medico', 'paciente'), reportsController.detail);
reportsRouter.delete('/:reportId', createRateLimiter(), authenticateRequest, authorizeRoles('admin', 'medico'), reportsController.remove);