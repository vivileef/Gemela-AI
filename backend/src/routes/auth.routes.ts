import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { authenticateRequest } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { createRateLimiter } from '../middleware/security.middleware';
import { registerAuthSchema, loginAuthSchema, refreshAuthSchema } from '../dto/auth.dto';
import { authService } from '../container';

const authController = new AuthController(authService);

export const authRouter = Router();

authRouter.post('/register', createRateLimiter(), validateBody(registerAuthSchema), authController.register);
authRouter.post('/login', createRateLimiter(), validateBody(loginAuthSchema), authController.login);
authRouter.post('/refresh', createRateLimiter(), validateBody(refreshAuthSchema), authController.refresh);
authRouter.get('/me', authenticateRequest, authController.me);
authRouter.post('/logout', authenticateRequest, authController.logout);