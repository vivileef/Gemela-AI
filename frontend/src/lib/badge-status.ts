import type { BadgeVariant } from '@/components/ui/Badge';
import { t, type TranslationKey } from '@/lib/i18n';
import type { AppLanguage } from '@/types';

export function statusToBadgeVariant(
  status: 'completed' | 'pending' | 'in_progress',
): BadgeVariant {
  const map = {
    completed: 'success' as const,
    pending: 'warning' as const,
    in_progress: 'info' as const,
  };
  return map[status];
}

export function statusToLabel(
  status: 'completed' | 'pending' | 'in_progress',
  language: AppLanguage = 'es',
): string {
  const key = `status.${status}` as TranslationKey;
  return t(key, language);
}
