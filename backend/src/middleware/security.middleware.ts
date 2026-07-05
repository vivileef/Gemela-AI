import type { NextFunction, Request, Response } from 'express';
import type { RoleCode } from '../dto/auth.dto';
import { env } from '../config/env';
import { HttpError } from '../utils/http-error';

type RateLimitEntry = {
  count: number;
  resetAt: number;
};

const requestStore = new Map<string, RateLimitEntry>();

export const createRateLimiter = (windowMs = env.RATE_LIMIT_WINDOW_MS, max = env.RATE_LIMIT_MAX) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (env.NODE_ENV === 'development' || env.NODE_ENV === 'test') {
      next();
      return;
    }

    const key = req.auth?.userProfileId ?? req.ip ?? 'unknown';
    const now = Date.now();
    const currentEntry = requestStore.get(key);

    if (!currentEntry || currentEntry.resetAt <= now) {
      requestStore.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (currentEntry.count >= max) {
      res.status(429).json({
        message: 'Demasiadas solicitudes. Intenta de nuevo más tarde.',
      });
      return;
    }

    currentEntry.count += 1;
    next();
  };
};

export const authorizeRoles = (...allowedRoles: RoleCode[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new HttpError(401, 'No se pudo validar la sesión del usuario.'));
      return;
    }

    const hasAllowedRole = allowedRoles.some((role) => req.auth?.roles.includes(role));

    if (!hasAllowedRole) {
      next(new HttpError(403, 'No tienes permisos para realizar esta acción.'));
      return;
    }

    next();
  };
};