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
}): AuthResponse {
  if (!dto.accessToken) {
    throw new Error('El servidor no devolvió un token de acceso. Confirma tu correo e intenta de nuevo.');
  }

  return {
    user: mapUser(dto.user),
    token: dto.accessToken,
    refreshToken: dto.refreshToken,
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
    }>('/api/auth/login', {
      method: 'POST',
      body: {
        email: credentials.email,
        password: credentials.password,
      },
    });

    return mapAuthResponse(data);
  }

  async register(credentials: RegisterCredentials): Promise<AuthResponse> {
    const data = await apiFetch<{
      user: AuthUserDto;
      accessToken: string | null;
      refreshToken: string | null;
    }>('/api/auth/register', {
      method: 'POST',
      body: credentials,
    });

    return mapAuthResponse(data);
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
    }>('/api/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
    });

    return mapAuthResponse(data);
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
}

export const authService = new AuthService();
