interface SupabaseLikeError {
  code?: string;
  message?: string;
}

export function isMissingOptionalTableError(
  error: SupabaseLikeError | null | undefined,
  tableName: string,
): boolean {
  if (!error?.message) {
    return false;
  }

  const message = error.message.toLowerCase();
  const normalizedTable = tableName.toLowerCase();

  return (
    error.code === 'PGRST205' ||
    error.code === '42P01' ||
    (message.includes(normalizedTable) &&
      (message.includes('schema cache') ||
        message.includes('does not exist') ||
        message.includes('could not find the table')))
  );
}

export function buildOptionalTableHint(tableName: string): string {
  return `Crea la tabla ${tableName} en el SQL Editor de Supabase (Dashboard → SQL Editor).`;
}
