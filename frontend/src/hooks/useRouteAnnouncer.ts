import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useI18n } from '@/hooks/useI18n';
import { PAGE_TITLE_KEYS } from '@/lib/i18n';
import { announce } from '@/stores/live-announcer.store';

export function useRouteAnnouncer() {
  const location = useLocation();
  const { t } = useI18n();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const titleKey = PAGE_TITLE_KEYS[location.pathname];
    const pageTitle = titleKey ? t(titleKey) : t('page.dashboard');
    announce(`${t('a11y.navigatedToPrefix')} ${pageTitle}`);
  }, [location.pathname, t]);
}
