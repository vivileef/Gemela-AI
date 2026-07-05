import { Router } from 'express';
import { ReportsController } from '../controllers/reports.controller';
import { authenticateRequest } from '../middleware/auth.middleware';
import { authorizeRoles, createRateLimiter } from '../middleware/security.middleware';
import { aiService } from '../container';

const reportsController = new ReportsController(aiService);

export const reportsRouter = Router();

const readRoles = authorizeRoles('admin', 'medico', 'paciente');
const manageRoles = authorizeRoles('admin', 'medico');

reportsRouter.get('/export', createRateLimiter(), authenticateRequest, readRoles, reportsController.exportAll);
reportsRouter.get('/', createRateLimiter(), authenticateRequest, readRoles, reportsController.list);
reportsRouter.get('/:reportId/export', createRateLimiter(), authenticateRequest, readRoles, reportsController.exportOne);
reportsRouter.get('/:reportId/versions', createRateLimiter(), authenticateRequest, readRoles, reportsController.versions);
reportsRouter.get('/:reportId', createRateLimiter(), authenticateRequest, readRoles, reportsController.detail);
reportsRouter.delete('/:reportId', createRateLimiter(), authenticateRequest, manageRoles, reportsController.remove);
