import { Router } from 'express';
import { PatientsController } from '../controllers/patients.controller';
import { authenticateRequest } from '../middleware/auth.middleware';
import { authorizeRoles, createRateLimiter } from '../middleware/security.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { addHistoryEntrySchema, createPatientSchema, updatePatientSchema } from '../dto/patient.dto';
import { patientService } from '../container';

const patientsController = new PatientsController(patientService);

export const patientsRouter = Router();

patientsRouter.use(createRateLimiter(), authenticateRequest, authorizeRoles('admin', 'medico'));

patientsRouter.get('/', patientsController.list);
patientsRouter.post('/', validateBody(createPatientSchema), patientsController.create);
patientsRouter.get('/:patientId', patientsController.detail);
patientsRouter.put('/:patientId', validateBody(updatePatientSchema), patientsController.update);
patientsRouter.delete('/:patientId', patientsController.remove);
patientsRouter.post('/:patientId/history', validateBody(addHistoryEntrySchema), patientsController.addHistory);
patientsRouter.get('/:patientId/twin-summary', patientsController.twinSummary);
