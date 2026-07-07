import { type ReactNode, useEffect } from 'react';
import { usePageHeaderStore } from '@/stores/page-header.store';

interface PageHeaderOptions {
  title?: string;
  actions?: ReactNode;
}

export function usePageHeader({ title, actions }: PageHeaderOptions = {}) {
  const setHeader = usePageHeaderStore((state) => state.setHeader);
  const clearHeader = usePageHeaderStore((state) => state.clearHeader);

  useEffect(() => {
    setHeader({ title, actions });

    return () => {
      clearHeader();
    };
  }, [actions, clearHeader, setHeader, title]);
}
