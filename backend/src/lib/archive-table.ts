interface SupabaseLikeError {
  code?: string;
  message?: string;
}

export function isMissingArchiveTableError(error: SupabaseLikeError | null | undefined): boolean {
  if (!error?.message) {
    return false;
  }

  const message = error.message.toLowerCase();

  return (
    error.code === 'PGRST205' ||
    error.code === '42P01' ||
    (message.includes('doctor_archived_patients') &&
      (message.includes('schema cache') ||
        message.includes('does not exist') ||
        message.includes('could not find the table')))
  );
}

export const ARCHIVE_TABLE_SETUP_HINT =
  'Crea la tabla doctor_archived_patients en el SQL Editor de Supabase (Dashboard → SQL Editor).';
