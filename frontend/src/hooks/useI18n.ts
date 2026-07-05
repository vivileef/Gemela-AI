import { useSettingsStore } from '@/stores/settings.store';
import { t, type TranslationKey } from '@/lib/i18n';

export function useI18n() {
  const language = useSettingsStore((state) => state.settings?.language ?? 'es');

  return {
    language,
    t: (key: TranslationKey) => t(key, language),
  };
}
