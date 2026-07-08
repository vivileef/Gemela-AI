export async function withRetries<T>(
  operation: () => Promise<T>,
  options: {
    attempts?: number;
    delayMs?: number;
    label?: string;
  } = {},
): Promise<T> {
  const attempts = options.attempts ?? 4;
  const delayMs = options.delayMs ?? 750;
  const label = options.label ?? 'operation';

  let lastError: unknown;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;

      if (attempt === attempts) {
        break;
      }

      const waitMs = delayMs * attempt;
      console.warn(
        `${label} falló (intento ${attempt}/${attempts}). Reintentando en ${waitMs}ms...`,
        error instanceof Error ? error.message : error,
      );
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }

  throw lastError;
}

export function describeConnectionError(error: unknown): string {
  if (!(error instanceof Error)) {
    return 'Error desconocido al conectar con Supabase.';
  }

  const cause = error.cause;
  const causeCode =
    typeof cause === 'object' && cause !== null && 'code' in cause
      ? String((cause as { code?: string }).code ?? '')
      : '';
  const message = `${error.message} ${causeCode}`.toLowerCase();

  if (message.includes('fetch failed') || causeCode === 'ENOTFOUND' || causeCode === 'EAI_AGAIN') {
    return [
      'No se pudo conectar con Supabase (fetch failed).',
      'Revisa tu conexión a internet, que SUPABASE_URL en backend/.env sea correcta',
      'y que el proyecto no esté pausado en el dashboard de Supabase.',
      'Ejecuta: npm run setup:check && npm run db:ping --prefix backend',
    ].join(' ');
  }

  if (causeCode === 'ECONNREFUSED' || causeCode === 'ETIMEDOUT') {
    return 'Supabase no respondió a tiempo. Verifica firewall, VPN o proxy corporativo.';
  }

  return error.message;
}
