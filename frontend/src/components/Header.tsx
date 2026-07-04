import { Menu } from 'lucide-react';
import { NotificationsMenu, ProfileMenu } from '@/components/HeaderMenus';
import { useSettingsStore } from '@/stores/settings.store';

interface HeaderProps {
  title: string;
  onMenuClick: () => void;
  actions?: React.ReactNode;
}

export function Header({ title, onMenuClick, actions }: HeaderProps) {
  const notificationsEnabled = useSettingsStore((s) => s.settings?.notifications ?? true);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-[var(--border)] bg-[var(--surface-elevated)]/95 px-4 backdrop-blur-xl sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-xl border border-[var(--border)] p-2 text-[var(--text-muted)] hover:bg-[var(--surface-muted)] lg:hidden"
          aria-label="Abrir menú"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="truncate text-lg font-semibold text-[var(--text)]">{title}</h1>
      </div>

      <div className="flex items-center gap-2">
        {actions}
        {notificationsEnabled && <NotificationsMenu />}
        <ProfileMenu />
      </div>
    </header>
  );
}
