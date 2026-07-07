import type { Request, Response } from 'express';
import type { AuthService } from '../services/auth.service';
import { asyncHandler } from '../utils/async-handler';
import { HttpError } from '../utils/http-error';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.register(req.body);

    res.status(201).json({
      message: 'Usuario registrado correctamente.',
      data: result,
    });
  });

  login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.login(req.body);

    res.status(200).json({
      message: 'Inicio de sesión exitoso.',
      data: result,
    });
  });

  me = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo obtener el contexto de autenticación.');
    }

    const user = await this.authService.getProfileBySupabaseUserId(req.auth.supabaseUserId);

    res.status(200).json({
      data: user,
    });
  });

  refresh = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.refresh(req.body);

    res.status(200).json({
      message: 'Sesión renovada correctamente.',
      data: result,
    });
  });

  logout = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (req.auth?.accessToken) {
      await this.authService.logout(req.auth.accessToken);
    }

    res.status(204).send();
  });

  resendVerification = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    await this.authService.resendVerification(req.body);

    res.status(200).json({
      message: 'Correo de verificación reenviado.',
    });
  });

  forgotPassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    await this.authService.requestPasswordReset(req.body);

    res.status(200).json({
      message: 'Si el correo existe, recibirás instrucciones para restablecer tu contraseña.',
    });
  });

  changePassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo obtener el contexto de autenticación.');
    }

    await this.authService.changePassword(req.auth.supabaseUserId, req.auth.email, req.body);

    res.status(200).json({
      message: 'Contraseña actualizada correctamente.',
    });
  });

  deleteAccount = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.auth) {
      throw new HttpError(401, 'No se pudo obtener el contexto de autenticación.');
    }

    await this.authService.deleteAccount(req.auth.supabaseUserId, req.auth.userProfileId);

    res.status(200).json({
      message: 'Cuenta eliminada correctamente.',
    });
  });
}