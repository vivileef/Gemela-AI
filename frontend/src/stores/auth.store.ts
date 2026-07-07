import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { invalidateCache } from '@/lib/request-cache';
import { authService } from '@/services/auth.service';
import type { AuthCredentials, AuthResponse, RegisterCredentials, User } from '@/types';

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  isHydrating: boolean;
  hasHydrated: boolean;
  error: string | null;
  login: (credentials: AuthCredentials) => Promise<void>;
  register: (credentials: RegisterCredentials) => Promise<AuthResponse>;
  logout: () => Promise<void>;
  hydrateSession: () => Promise<void>;
  setHasHydrated: (value: boolean) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      refreshToken: null,
      isLoading: false,
      isHydrating: false,
      hasHydrated: false,
      error: null,

      setHasHydrated: (value) => set({ hasHydrated: value }),

      login: async (credentials) => {
        set({ isLoading: true, error: null });
        try {
          const response = await authService.login(credentials);
          invalidateCache('patients:');
          invalidateCache('dashboard:');
          set({
            user: response.user,
            token: response.token,
            refreshToken: response.refreshToken,
            isLoading: false,
          });
        } catch (err) {
          set({
            error: err instanceof Error ? err.message : 'Error al iniciar sesión',
            isLoading: false,
          });
          throw err;
        }
      },

      register: async (credentials) => {
        set({ isLoading: true, error: null });
        try {
          const response = await authService.register(credentials);
          set({
            user: response.emailConfirmationRequired ? null : response.user,
            token: response.token,
            refreshToken: response.refreshToken,
            isLoading: false,
          });
          return response;
        } catch (err) {
          set({
            error: err instanceof Error ? err.message : 'Error al registrarse',
            isLoading: false,
          });
          throw err;
        }
      },

      logout: async () => {
        set({ isLoading: true });
        const token = get().token;
        await authService.logout(token).catch(() => undefined);
        invalidateCache('patients:');
        invalidateCache('dashboard:');
        set({ user: null, token: null, refreshToken: null, isLoading: false, error: null });
      },

      hydrateSession: async () => {
        const { token, refreshToken } = get();

        set({ isHydrating: true });

        if (!token && !refreshToken) {
          set({ isHydrating: false });
          return;
        }

        try {
          if (token) {
            const user = await authService.me(token);
            set({ user, isHydrating: false });
            return;
          }
        } catch {
          // Intentar renovar la sesión con refresh token.
        }

        if (refreshToken) {
          try {
            const response = await authService.refresh(refreshToken);
            set({
              user: response.user,
              token: response.token,
              refreshToken: response.refreshToken,
              isHydrating: false,
            });
            return;
          } catch {
            // Refresh fallido: limpiar sesión.
          }
        }

        set({ user: null, token: null, refreshToken: null, isHydrating: false });
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'gemela-auth',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        refreshToken: state.refreshToken,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
