import { useCallback, useState } from 'react';

const SIDEBAR_STORAGE_KEY = 'gemela-sidebar-open';

function readSidebarOpen(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  const stored = localStorage.getItem(SIDEBAR_STORAGE_KEY);
  if (stored !== null) {
    return stored !== 'false';
  }

  return window.matchMedia('(min-width: 1024px)').matches;
}

function persistSidebarOpen(open: boolean): void {
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, String(open));
  } catch {
    // Ignorar bloqueos de almacenamiento local.
  }
}

export function useSidebar() {
  const [isOpen, setIsOpen] = useState(readSidebarOpen);

  const openSidebar = useCallback(() => {
    setIsOpen(true);
    persistSidebarOpen(true);
  }, []);

  const closeSidebar = useCallback(() => {
    setIsOpen(false);
    persistSidebarOpen(false);
  }, []);

  const toggleSidebar = useCallback(() => {
    setIsOpen((current) => {
      const next = !current;
      persistSidebarOpen(next);
      return next;
    });
  }, []);

  return { isOpen, openSidebar, closeSidebar, toggleSidebar };
}
