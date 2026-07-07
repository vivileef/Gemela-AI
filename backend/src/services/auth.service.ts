import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AuthResponseDto,
  AuthUserDto,
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginAuthInput,
  RefreshAuthInput,
  RegisterAuthInput,
  ResendVerificationInput,
  RoleDto,
} from '../dto/auth.dto';
import { env } from '../config/env';
import { HttpError } from '../utils/http-error';
import type { RoleService } from './role.service';
import type { PatientService } from './patient.service';
import type { UserProfileWithRoles } from '../repositories/db.types';
import type { UserRepository } from '../repositories/user.repository';

interface AuthServiceDependencies {
  supabaseAuth: SupabaseClient;
  supabaseAdmin: SupabaseClient;
  userRepository: UserRepository;
  roleService: RoleService;
  patientService: PatientService;
}

export class AuthService {
  constructor(private readonly dependencies: AuthServiceDependencies) {}

  async register(input: RegisterAuthInput): Promise<AuthResponseDto> {
    const role = await this.dependencies.roleService.getRoleByCode(input.role);
    const frontendUrl = env.FRONTEND_URL ?? env.CORS_ORIGIN.split(',')[0]?.trim() ?? 'http://localhost:5173';
    const requiresMedicoVerification = input.role === 'medico' && env.REQUIRE_MEDICO_EMAIL_VERIFICATION;

    const { data, error } = await this.dependencies.supabaseAdmin.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        emailRedirectTo: `${frontendUrl}/login?verified=1`,
        data: {
          full_name: input.fullName,
          role: input.role,
        },
      },
    });

    if (error || !data.user) {
      throw new HttpError(400, error?.message ?? 'No fue posible registrar al usuario.');
    }

    try {
      const profile = await this.dependencies.userRepository.createProfile({
        supabaseUserId: data.user.id,
        email: input.email,
        fullName: input.fullName,
      });

      await this.dependencies.userRepository.assignRole(profile.id, role.id);

      if (input.role === 'paciente') {
        await this.dependencies.patientService.linkAccountOnRegistration(
          profile.id,
          input.email,
          input.fullName,
        );
      }

      const user = await this.getUserProfileBySupabaseUserId(data.user.id);
      const emailConfirmationRequired =
        requiresMedicoVerification && !data.session?.access_token && !data.user.email_confirmed_at;

      return {
        user,
        accessToken: data.session?.access_token ?? null,
        refreshToken: data.session?.refresh_token ?? null,
        tokenType: 'bearer',
        emailConfirmationRequired,
      };
    } catch (registerError) {
      await this.dependencies.supabaseAdmin.auth.admin.deleteUser(data.user.id).catch(() => undefined);
      throw registerError;
    }
  }

  async login(input: LoginAuthInput): Promise<AuthResponseDto> {
    const { data, error } = await this.dependencies.supabaseAuth.auth.signInWithPassword({
      email: input.email,
      password: input.password,
    });

    if (error) {
      const message = error.message.toLowerCase();
      const isConfigurationOrConnectivityError =
        message.includes('invalid api key') ||
        message.includes('invalid jwt') ||
        message.includes('fetch failed') ||
        message.includes('network');

      if (isConfigurationOrConnectivityError) {
        throw new HttpError(503, 'No se pudo conectar con Supabase. Revisa SUPABASE_URL y las API keys del backend.');
      }

      if (message.includes('email not confirmed')) {
        throw new HttpError(403, 'Debes confirmar tu correo antes de iniciar sesión.');
      }

      throw new HttpError(401, 'Credenciales inválidas.');
    }

    if (!data.user || !data.session) {
      throw new HttpError(401, 'Credenciales inválidas.');
    }

    const user = await this.getUserProfileBySupabaseUserId(data.user.id);
    this.assertMedicoEmailVerified(user, data.user.email_confirmed_at);

    if (user.roles.some((role) => role.code === 'paciente')) {
      await this.dependencies.patientService.ensurePatientAccountLink(
        user.id,
        user.email,
        user.fullName,
      );
    }

    return {
      user,
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      tokenType: 'bearer',
    };
  }

  async resendVerification(input: ResendVerificationInput): Promise<void> {
    const frontendUrl = env.FRONTEND_URL ?? env.CORS_ORIGIN.split(',')[0]?.trim() ?? 'http://localhost:5173';
    const { error } = await this.dependencies.supabaseAuth.auth.resend({
      type: 'signup',
      email: input.email,
      options: {
        emailRedirectTo: `${frontendUrl}/login?verified=1`,
      },
    });

    if (error) {
      throw new HttpError(400, error.message);
    }
  }

  async requestPasswordReset(input: ForgotPasswordInput): Promise<void> {
    const frontendUrl = env.FRONTEND_URL ?? env.CORS_ORIGIN.split(',')[0]?.trim() ?? 'http://localhost:5173';
    const { error } = await this.dependencies.supabaseAuth.auth.resetPasswordForEmail(input.email, {
      redirectTo: `${frontendUrl}/login?reset=1`,
    });

    if (error) {
      throw new HttpError(400, error.message);
    }
  }

  async changePassword(supabaseUserId: string, email: string, input: ChangePasswordInput): Promise<void> {
    const { error: verifyError } = await this.dependencies.supabaseAuth.auth.signInWithPassword({
      email,
      password: input.currentPassword,
    });

    if (verifyError) {
      throw new HttpError(401, 'La contraseña actual no es correcta.');
    }

    const { error } = await this.dependencies.supabaseAdmin.auth.admin.updateUserById(supabaseUserId, {
      password: input.newPassword,
    });

    if (error) {
      throw new HttpError(400, error.message);
    }
  }

  async refresh(input: RefreshAuthInput): Promise<AuthResponseDto> {
    const { data, error } = await this.dependencies.supabaseAuth.auth.refreshSession({
      refresh_token: input.refreshToken,
    });

    if (error || !data.user || !data.session) {
      throw new HttpError(401, 'La sesión expiró. Vuelve a iniciar sesión.');
    }

    const user = await this.getUserProfileBySupabaseUserId(data.user.id);
    this.assertMedicoEmailVerified(user, data.user.email_confirmed_at);

    return {
      user,
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      tokenType: 'bearer',
    };
  }

  async logout(accessToken: string): Promise<void> {
    const { data, error } = await this.dependencies.supabaseAdmin.auth.getUser(accessToken);

    if (error || !data.user) {
      return;
    }

    await this.dependencies.supabaseAdmin.auth.admin.signOut(data.user.id, 'global');
  }

  async deleteAccount(supabaseUserId: string, userProfileId: string): Promise<void> {
    await this.dependencies.userRepository.deactivateProfile(userProfileId);

    const { error } = await this.dependencies.supabaseAdmin.auth.admin.deleteUser(supabaseUserId);

    if (error) {
      throw new HttpError(400, error.message ?? 'No fue posible eliminar la cuenta.');
    }
  }

  async getProfileBySupabaseUserId(supabaseUserId: string): Promise<AuthUserDto> {
    return this.getUserProfileBySupabaseUserId(supabaseUserId);
  }

  private assertMedicoEmailVerified(user: AuthUserDto, emailConfirmedAt: string | undefined): void {
    if (!env.REQUIRE_MEDICO_EMAIL_VERIFICATION) {
      return;
    }

    const isMedico = user.roles.some((role) => role.code === 'medico');
    if (isMedico && !emailConfirmedAt) {
      throw new HttpError(403, 'Debes confirmar tu correo antes de iniciar sesión.');
    }
  }

  private async getUserProfileBySupabaseUserId(supabaseUserId: string): Promise<AuthUserDto> {
    const profile = await this.dependencies.userRepository.findBySupabaseUserId(supabaseUserId);

    if (!profile) {
      throw new HttpError(404, 'El perfil del usuario no está registrado en la aplicación.');
    }

    return this.mapProfileToDto(profile);
  }

  private mapProfileToDto(profile: UserProfileWithRoles): AuthUserDto {
    const roles: RoleDto[] = profile.roles.map((assignment: UserProfileWithRoles['roles'][number]) => ({
      id: assignment.role.id,
      code: assignment.role.code as RoleDto['code'],
      name: assignment.role.name,
    }));

    return {
      id: profile.id,
      supabaseUserId: profile.supabaseUserId,
      email: profile.email,
      fullName: profile.fullName,
      roles,
      primaryRole: roles[0] ?? null,
    };
  }
}
