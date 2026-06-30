import { Bell, Menu, Moon, Search, Sun } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '@/stores/auth.store';
import { getGreeting } from '@/lib/utils';

interface HeaderProps {
  title: string;
  onMenuClick: () => void;
}

export function Header({ title, onMenuClick }: HeaderProps) {
  const user = useAuthStore((s) => s.user);
  const [isDark, setIsDark] = useState(false);

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="rounded-2xl border border-slate-200 bg-white p-2.5 text-slate-500 shadow-sm hover:bg-slate-50 lg:hidden"
          aria-label="Abrir menú"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.24em] text-slate-400">GemelaAI</p>
          <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
          {user && (
            <p className="text-sm text-slate-500">
              {getGreeting()}, {user.name.split(' ')[user.name.startsWith('Dra.') ? 1 : 0]}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-2 py-1 shadow-sm">
        <button
          className="hidden rounded-full p-2 text-slate-500 hover:bg-slate-100 sm:block"
          aria-label="Buscar"
        >
          <Search className="h-5 w-5" />
        </button>
        <button
          className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100"
          aria-label="Notificaciones"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary-500" />
        </button>
        <button
          onClick={() => setIsDark(!isDark)}
          className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
          aria-label="Cambiar tema"
        >
          {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>
        {user && (
          <div className="ml-1 flex h-9 w-9 items-center justify-center rounded-full bg-primary-600 text-xs font-semibold text-white shadow-sm">
            {user.name.charAt(0)}
          </div>
        )}
      </div>
    </header>
  );
}
