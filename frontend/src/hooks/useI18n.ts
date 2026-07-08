import { useCallback } from 'react';
import { useSettingsStore } from '@/stores/settings.store';
import { readStoredLanguage, t, type TranslationKey } from '@/lib/i18n';

export function useI18n() {
  const storeLanguage = useSettingsStore((state) => state.settings?.language);
  const language = storeLanguage ?? readStoredLanguage();

  const translate = useCallback((key: TranslationKey) => t(key, language), [language]);

  return {
    language,
    t: translate,
  };
}
