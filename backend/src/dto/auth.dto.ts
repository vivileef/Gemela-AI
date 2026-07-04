import { z } from 'zod';

export const roleCodeSchema = z.enum(['admin', 'medico', 'paciente']);
export const publicRegisterRoleSchema = z.enum(['medico', 'paciente']);

export const registerAuthSchema = z.object({
  fullName: z.string().trim().min(3).max(120),
  email: z.string().trim().email(),
  password: z.string().min(8).max(72),
  role: publicRegisterRoleSchema,
});

export const loginAuthSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(72),
});

export const refreshAuthSchema = z.object({
  refreshToken: z.string().min(1),
});

export type RoleCode = z.infer<typeof roleCodeSchema>;
export type RegisterAuthInput = z.infer<typeof registerAuthSchema>;
export type LoginAuthInput = z.infer<typeof loginAuthSchema>;
export type RefreshAuthInput = z.infer<typeof refreshAuthSchema>;

export interface RoleDto {
  id: string;
  code: RoleCode;
  name: string;
}

export interface AuthUserDto {
  id: string;
  supabaseUserId: string;
  email: string;
  fullName: string;
  roles: RoleDto[];
  primaryRole: RoleDto | null;
}

export const resendVerificationSchema = z.object({
  email: z.string().trim().email(),
});

export type ResendVerificationInput = z.infer<typeof resendVerificationSchema>;

export interface AuthResponseDto {
  user: AuthUserDto;
  accessToken: string | null;
  refreshToken: string | null;
  tokenType: 'bearer';
  emailConfirmationRequired?: boolean;
}