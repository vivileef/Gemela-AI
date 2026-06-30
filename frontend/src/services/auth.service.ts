import { MOCK_PASSWORDS, MOCK_USERS } from '@/data/mock';
import type { AuthCredentials, AuthResponse } from '@/types';

const AUTH_DELAY_MS = 800;

/**
 * Capa de servicio de autenticación.
 * Fase 1: simula respuestas con datos mock.
 * Fase 2: se reemplazará por llamadas HTTP al backend.
 */
export class AuthService {
  async login(credentials: AuthCredentials): Promise<AuthResponse> {
    await this.simulateNetworkDelay();

    const user = MOCK_USERS.find((u) => u.email === credentials.email);
    const password = MOCK_PASSWORDS[credentials.email];

    if (!user || password !== credentials.password) {
      throw new Error('Credenciales inválidas. Verifica tu email y contraseña.');
    }

    return {
      user,
      token: `mock-jwt-${user.id}-${Date.now()}`,
    };
  }

  async logout(): Promise<void> {
    await this.simulateNetworkDelay(300);
  }

  private simulateNetworkDelay(ms = AUTH_DELAY_MS): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export const authService = new AuthService();
