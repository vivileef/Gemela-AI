import { ApiError } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';

export function getAuthToken(): string | null {
  return useAuthStore.getState().token;
}

export function mapServiceError<T extends Error>(
  error: unknown,
  fallback: string,
  ErrorCtor: new (message: string) => T,
): never {
  if (error instanceof ApiError) {
    throw new ErrorCtor(error.message);
  }

  if (error instanceof Error) {
    throw new ErrorCtor(error.message);
  }

  throw new ErrorCtor(fallback);
}
