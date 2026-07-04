import { Router } from 'express';
import { authRouter } from './auth.routes';
import { healthRouter } from './health.routes';
import { aiRouter } from './ai.routes';
import { reportsRouter } from './reports.routes';
import { patientsRouter } from './patients.routes';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/patients', patientsRouter);
apiRouter.use('/ai', aiRouter);
apiRouter.use('/reports', reportsRouter);