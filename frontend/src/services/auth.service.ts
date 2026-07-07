import { apiFetch } from '@/lib/api';
import type {
  AuthCredentials,
  AuthResponse,
  AuthUserDto,
  RegisterCredentials,
  User,
} from '@/types';

function mapUser(dto: AuthUserDto): User {
  const primaryRole = dto.primaryRole?.code ?? dto.roles[0]?.code ?? 'paciente';

  return {
    id: dto.id,
    email: dto.email,
    name: dto.fullName,
    role: primaryRole,
    roles: dto.roles.map((role) => role.code),
  };
}

function mapAuthResponse(dto: {
  user: AuthUserDto;
  accessToken: string | null;
  refreshToken: string | null;
  emailConfirmationRequired?: boolean;
}): AuthResponse {
  return {
    user: mapUser(dto.user),
    token: dto.accessToken,
    refreshToken: dto.refreshToken,
    emailConfirmationRequired: dto.emailConfirmationRequired,
  };
}

/**
 * Capa de servicio de autenticación contra el backend REST.
 */
export class AuthService {
  async login(credentials: AuthCredentials): Promise<AuthResponse> {
    const data = await apiFetch<{
      user: AuthUserDto;
      accessToken: string | null;
      refreshToken: string | null;
      emailConfirmationRequired?: boolean;
    }>('/api/auth/login', {
      method: 'POST',
      body: {
        email: credentials.email,
        password: credentials.password,
      },
    });

    const response = mapAuthResponse(data);
    if (!response.token) {
      throw new Error('El servidor no devolvió un token de acceso.');
    }

    return response;
  }

  async register(credentials: RegisterCredentials): Promise<AuthResponse> {
    const data = await apiFetch<{
      user: AuthUserDto;
      accessToken: string | null;
      refreshToken: string | null;
      emailConfirmationRequired?: boolean;
    }>('/api/auth/register', {
      method: 'POST',
      body: credentials,
    });

    return mapAuthResponse(data);
  }

  async resendVerification(email: string): Promise<void> {
    await apiFetch<void>('/api/auth/resend-verification', {
      method: 'POST',
      body: { email },
    });
  }

  async requestPasswordReset(email: string): Promise<void> {
    await apiFetch<void>('/api/auth/forgot-password', {
      method: 'POST',
      body: { email },
    });
  }

  async changePassword(currentPassword: string, newPassword: string, token: string): Promise<void> {
    await apiFetch<void>('/api/auth/change-password', {
      method: 'POST',
      token,
      body: { currentPassword, newPassword },
    });
  }

  async me(token: string): Promise<User> {
    const data = await apiFetch<AuthUserDto>('/api/auth/me', {
      token,
    });

    return mapUser(data);
  }

  async refresh(refreshToken: string): Promise<AuthResponse> {
    const data = await apiFetch<{
      user: AuthUserDto;
      accessToken: string | null;
      refreshToken: string | null;
      emailConfirmationRequired?: boolean;
    }>('/api/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
    });

    const response = mapAuthResponse(data);
    if (!response.token) {
      throw new Error('El servidor no devolvió un token de acceso.');
    }

    return response;
  }

  async logout(token: string | null): Promise<void> {
    if (!token) {
      return;
    }

    await apiFetch<void>('/api/auth/logout', {
      method: 'POST',
      token,
    });
  }

  async deleteAccount(token: string): Promise<void> {
    await apiFetch<void>('/api/auth/account', {
      method: 'DELETE',
      token,
    });
  }
}

export const authService = new AuthService();
