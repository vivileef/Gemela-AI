import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { supabaseAdmin } from '../config/supabase';
import { HttpError } from '../utils/http-error';

export const authenticateRequest = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  const authorizationHeader = req.headers.authorization;

  if (!authorizationHeader?.startsWith('Bearer ')) {
    next(new HttpError(401, 'Falta el token de acceso.'));
    return;
  }

  const accessToken = authorizationHeader.replace(/^Bearer\s+/i, '').trim();

  if (!accessToken) {
    next(new HttpError(401, 'Falta el token de acceso.'));
    return;
  }

  const { data, error } = await supabaseAdmin.auth.getUser(accessToken);

  if (error || !data.user) {
    next(new HttpError(401, 'El token de acceso no es válido o expiró.'));
    return;
  }

  const profile = await prisma.userProfile.findUnique({
    where: {
      supabaseUserId: data.user.id,
    },
    include: {
      roles: {
        include: {
          role: true,
        },
      },
    },
  });

  if (!profile) {
    next(new HttpError(404, 'El perfil del usuario no está registrado en la aplicación.'));
    return;
  }

  req.auth = {
    userProfileId: profile.id,
    supabaseUserId: data.user.id,
    email: data.user.email ?? '',
    accessToken,
    roles: profile.roles.map((assignment) => assignment.role.code),
    primaryRole: profile.roles[0]?.role.code ?? null,
  };

  next();
};