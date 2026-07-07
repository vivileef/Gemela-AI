import { describe, expect, it } from 'vitest';
import { isMissingArchiveTableError } from './archive-table';

describe('isMissingArchiveTableError', () => {
  it('detecta cuando Supabase no encuentra la tabla en el schema cache', () => {
    expect(
      isMissingArchiveTableError({
        message: "Could not find the table 'public.doctor_archived_patients' in the schema cache",
      }),
    ).toBe(true);
  });

  it('ignora otros errores de base de datos', () => {
    expect(
      isMissingArchiveTableError({
        message: 'permission denied for table doctor_archived_patients',
      }),
    ).toBe(false);
  });
});
