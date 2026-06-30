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

  logout = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
    res.status(204).send();
  });
}