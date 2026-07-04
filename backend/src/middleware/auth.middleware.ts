import type { NextFunction, Request, Response } from 'express';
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

  const { data: profile, error: profileError } = await supabaseAdmin
    .from('user_profiles')
    .select('id, supabase_user_id, email, full_name, is_active, created_at, updated_at')
    .eq('supabase_user_id', data.user.id)
    .maybeSingle();

  if (profileError) {
    next(new HttpError(500, `No se pudo validar el perfil del usuario: ${profileError.message}`));
    return;
  }

  if (!profile) {
    next(new HttpError(404, 'El perfil del usuario no está registrado en la aplicación.'));
    return;
  }

  const { data: roles, error: rolesError } = await supabaseAdmin
    .from('user_roles')
    .select('id, role_id, assigned_at, role:roles(id, code, name, created_at, updated_at)')
    .eq('user_id', profile.id)
    .order('assigned_at', { ascending: true });

  if (rolesError) {
    next(new HttpError(500, `No se pudieron cargar los roles del usuario: ${rolesError.message}`));
    return;
  }

  req.auth = {
    userProfileId: profile.id,
    supabaseUserId: data.user.id,
    email: data.user.email ?? '',
    fullName: profile.full_name ?? data.user.email ?? '',
    accessToken,
    roles: (roles ?? [])
      .map((assignment) => {
        const role = Array.isArray(assignment.role) ? assignment.role[0] : assignment.role;
        return role?.code ?? '';
      })
      .filter((code): code is string => Boolean(code)),
    primaryRole: (() => {
      const firstRole = (roles ?? [])[0];
      const role = firstRole ? (Array.isArray(firstRole.role) ? firstRole.role[0] : firstRole.role) : null;
      return role?.code ?? null;
    })(),
  };

  next();
};