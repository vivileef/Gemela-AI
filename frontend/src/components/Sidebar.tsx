import { useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Brain,
  Calendar,
  FileText,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Settings,
  UserCircle,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { NAV_LABEL_KEYS } from '@/lib/i18n';
import { useI18n } from '@/hooks/useI18n';
import { getNavItemsForRole } from '@/lib/roles';
import { Logo } from '@/components/Logo';
import { useSidebarKeyboardNav } from '@/hooks/useSidebarKeyboardNav';
import { useAuthStore } from '@/stores/auth.store';
import { useSettingsStore } from '@/stores/settings.store';

const ICONS = {
  LayoutDashboard,
  Users,
  HeartPulse,
  UserCircle,
  Brain,
  FileText,
  Calendar,
  MessageSquare,
  Settings,
} as const;

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const isLoading = useAuthStore((s) => s.isLoading);
  const theme = useSettingsStore((s) => s.settings?.theme ?? 'dark');
  const { t: translate } = useI18n();
  const navigate = useNavigate();
  const navItems = getNavItemsForRole(user?.role);
  const navRef = useRef<HTMLElement>(null);

  useSidebarKeyboardNav(navRef, true);

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={onClose} aria-hidden="true" />
      )}

      <aside
        id="app-sidebar"
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[var(--border)] bg-[var(--surface-elevated)] shadow-[var(--shadow-lg)] transition-transform duration-300 lg:shadow-none',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center border-b border-[var(--border)] px-5">
          <Logo variant={theme === 'dark' ? 'light' : 'dark'} size="sm" />
        </div>

        <nav
          ref={navRef}
          className="flex-1 overflow-y-auto px-3 py-4"
          aria-label={translate('a11y.mainNavigation')}
        >
          <p className="sr-only">{translate('a11y.sidebarKeyboardHint')}</p>
          <ul className="space-y-1">
            {navItems.map(({ path, icon }) => {
              const Icon = ICONS[icon];
              return (
                <li key={path}>
                  <NavLink
                    to={path}
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-primary-600/15 text-primary-300'
                          : 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]',
                      )
                    }
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    {translate(NAV_LABEL_KEYS[path] ?? 'nav.dashboard')}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        {user && (
          <div className="border-t border-[var(--border)] p-3">
            <div className="rounded-xl bg-[var(--surface-muted)] px-3 py-2.5">
              <p className="truncate text-sm font-medium text-[var(--text)]">{user.name}</p>
              <p className="truncate text-xs capitalize text-[var(--text-muted)]">
                {user.role === 'paciente'
                  ? translate('role.paciente')
                  : user.role === 'medico'
                    ? translate('role.medico')
                    : translate('role.admin')}
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/login', { replace: true });
              }}
              disabled={isLoading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-3 py-2 text-sm text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" />
              {translate('exit')}
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
