import { type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { useI18n } from '@/hooks/useI18n';
import { useSidebar } from '@/hooks/useSidebar';
import { PAGE_TITLE_KEYS } from '@/lib/i18n';
import { useSettingsStore } from '@/stores/settings.store';
import { cn } from '@/lib/utils';

interface AppLayoutProps {
  title?: string;
  children: ReactNode;
  actions?: ReactNode;
}

export function AppLayout({ title, children, actions }: AppLayoutProps) {
  const { isOpen: sidebarOpen, toggleSidebar, closeSidebar } = useSidebar();
  const location = useLocation();
  const { t } = useI18n();
  const compactMode = useSettingsStore((state) => state.settings?.compactMode ?? false);
  const resolvedTitle = title ?? t(PAGE_TITLE_KEYS[location.pathname] ?? 'page.dashboard');

  return (
    <div className="relative flex h-screen overflow-hidden bg-[var(--app-bg)]">
      <Sidebar isOpen={sidebarOpen} onClose={closeSidebar} />

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header title={resolvedTitle} onMenuClick={toggleSidebar} isMenuOpen={sidebarOpen} actions={actions} />
        <main
          className={cn(
            'flex-1 overflow-y-auto',
            compactMode ? 'px-3 pb-4 pt-3 sm:px-4 lg:px-6' : 'px-4 pb-6 pt-4 sm:px-6 lg:px-8',
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
