import { Router } from 'express';
import { PatientsController } from '../controllers/patients.controller';
import { authenticateRequest } from '../middleware/auth.middleware';
import { authorizeRoles, createRateLimiter } from '../middleware/security.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { addHistoryEntrySchema, createPatientSchema, updateConsentSchema, updatePatientSchema, updateSelfPatientSchema, wellnessLogSchema } from '../dto/patient.dto';
import { patientService } from '../container';

const patientsController = new PatientsController(patientService);

export const patientsRouter = Router();

patientsRouter.use(createRateLimiter(), authenticateRequest);

patientsRouter.get('/me', authorizeRoles('paciente'), patientsController.me);
patientsRouter.patch('/me', authorizeRoles('paciente'), validateBody(updateSelfPatientSchema), patientsController.updateMe);
patientsRouter.patch('/me/consent', authorizeRoles('paciente'), validateBody(updateConsentSchema), patientsController.updateMyConsent);
patientsRouter.get('/me/export', authorizeRoles('paciente'), patientsController.exportMe);
patientsRouter.get('/me/wellness-logs', authorizeRoles('paciente'), patientsController.listMyWellnessLogs);
patientsRouter.post(
  '/me/wellness-logs',
  authorizeRoles('paciente'),
  validateBody(wellnessLogSchema),
  patientsController.addMyWellnessLog,
);
patientsRouter.get('/', patientsController.list);
patientsRouter.get('/:patientId/wellness-logs', patientsController.listPatientWellnessLogs);
patientsRouter.get('/:patientId', patientsController.detail);
patientsRouter.get('/:patientId/twin-summary', patientsController.twinSummary);

patientsRouter.post('/', authorizeRoles('admin', 'medico'), validateBody(createPatientSchema), patientsController.create);
patientsRouter.put('/:patientId', authorizeRoles('admin', 'medico'), validateBody(updatePatientSchema), patientsController.update);
patientsRouter.delete('/:patientId', authorizeRoles('admin', 'medico'), patientsController.remove);
patientsRouter.post(
  '/:patientId/history',
  authorizeRoles('admin', 'medico'),
  validateBody(addHistoryEntrySchema),
  patientsController.addHistory,
);
patientsRouter.post('/:patientId/accept', authorizeRoles('admin', 'medico'), patientsController.accept);
patientsRouter.post('/:patientId/archive', authorizeRoles('admin', 'medico'), patientsController.archive);
patientsRouter.post('/:patientId/restore', authorizeRoles('admin', 'medico'), patientsController.restore);
