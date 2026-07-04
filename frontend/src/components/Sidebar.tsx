import { NavLink, useNavigate } from 'react-router-dom';
import {
  Brain,
  Calendar,
  FileText,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Settings,
  UserCircle,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { getNavItemsForRole } from '@/lib/roles';
import { Logo } from '@/components/Logo';
import { useAuthStore } from '@/stores/auth.store';

const ICONS = {
  LayoutDashboard,
  Users,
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
  const navigate = useNavigate();

  const navItems = getNavItemsForRole(user?.role);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white/95 shadow-[0_12px_40px_rgba(15,23,42,0.06)] backdrop-blur-xl transition-transform duration-300',
          'lg:static lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-20 items-center border-b border-slate-200 px-6">
          <Logo variant="dark" size="sm" />
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-5">
          <ul className="space-y-1">
            {navItems.map(({ label, path, icon }) => {
              const Icon = ICONS[icon];
              return (
                <li key={path}>
                  <NavLink
                    to={path}
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-primary-50 text-primary-700 shadow-sm'
                          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900',
                      )
                    }
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    {label}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        {user && (
          <div className="border-t border-slate-200 p-4">
            <div className="flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-3 shadow-sm">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-600 text-sm font-semibold text-white">
                {user.name.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900">{user.name}</p>
                <p className="truncate text-xs capitalize text-slate-500">{user.role}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={isLoading}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" />
              Cerrar sesión
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
