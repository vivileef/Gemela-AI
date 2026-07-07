import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { authenticateRequest } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { createRateLimiter } from '../middleware/security.middleware';
import { registerAuthSchema, loginAuthSchema, refreshAuthSchema, resendVerificationSchema, forgotPasswordSchema, changePasswordSchema } from '../dto/auth.dto';
import { authService } from '../container';

const authController = new AuthController(authService);

export const authRouter = Router();

authRouter.post('/register', createRateLimiter(), validateBody(registerAuthSchema), authController.register);
authRouter.post('/login', createRateLimiter(), validateBody(loginAuthSchema), authController.login);
authRouter.post('/resend-verification', createRateLimiter(), validateBody(resendVerificationSchema), authController.resendVerification);
authRouter.post('/forgot-password', createRateLimiter(), validateBody(forgotPasswordSchema), authController.forgotPassword);
authRouter.post('/change-password', createRateLimiter(), authenticateRequest, validateBody(changePasswordSchema), authController.changePassword);
authRouter.post('/refresh', createRateLimiter(), validateBody(refreshAuthSchema), authController.refresh);
authRouter.get('/me', authenticateRequest, authController.me);
authRouter.post('/logout', authenticateRequest, authController.logout);
authRouter.delete('/account', authenticateRequest, authController.deleteAccount);