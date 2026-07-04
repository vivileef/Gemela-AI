import { useState, type ReactNode } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { useSettingsStore } from '@/stores/settings.store';
import { cn } from '@/lib/utils';

interface AppLayoutProps {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}

export function AppLayout({ title, children, actions }: AppLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const compactMode = useSettingsStore((state) => state.settings?.compactMode ?? false);

  return (
    <div className="relative flex h-screen overflow-hidden bg-[var(--app-bg)]">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header title={title} onMenuClick={() => setSidebarOpen(true)} actions={actions} />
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
