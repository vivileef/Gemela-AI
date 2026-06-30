import { Router } from 'express';
import { HealthController } from '../controllers/health.controller';

const healthController = new HealthController();

export const healthRouter = Router();

healthRouter.get('/', healthController.status);