import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  Globe,
  LogOut,
  Moon,
  Settings,
  Sun,
  User,
} from 'lucide-react';
import { DropdownDivider, DropdownItem, DropdownLabel, DropdownMenu } from '@/components/ui/DropdownMenu';
import { t } from '@/lib/i18n';
import { patientsService } from '@/services/patients.service';
import { productivityService } from '@/services/productivity.service';
import { useAuthStore } from '@/stores/auth.store';
import { useSettingsStore } from '@/stores/settings.store';
import type { AppLanguage } from '@/types';

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  href: string;
}

export function NotificationsMenu() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const language = useSettingsStore((state) => state.settings?.language ?? 'es');

  useEffect(() => {
    if (!open) return;

    async function loadNotifications() {
      setIsLoading(true);
      try {
        const [patients, conversations] = await Promise.all([
          patientsService.listPatients(),
          productivityService.listConversations(),
        ]);

        const nextItems: NotificationItem[] = [];

        for (const patient of patients.filter((entry) => entry.riskLevel === 'high').slice(0, 3)) {
          nextItems.push({
            id: `risk-${patient.id}`,
            title: 'Alerta clínica',
            body: `${patient.fullName} requiere revisión prioritaria.`,
            href: '/digital-twins',
          });
        }

        for (const conversation of conversations.filter((entry) => entry.unread > 0).slice(0, 3)) {
          nextItems.push({
            id: `msg-${conversation.id}`,
            title: 'Mensaje nuevo',
            body: `${conversation.name}: ${conversation.unread} sin leer`,
            href: '/messages',
          });
        }

        if (!nextItems.length) {
          nextItems.push({
            id: 'empty',
            title: 'Sin alertas',
            body: 'No hay notificaciones pendientes por ahora.',
            href: '/dashboard',
          });
        }

        setItems(nextItems);
      } catch {
        setItems([
          {
            id: 'error',
            title: 'Notificaciones',
            body: 'No fue posible cargar las alertas.',
            href: '/dashboard',
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    }

    void loadNotifications();
  }, [open]);

  const unreadCount = items.filter((item) => item.id !== 'empty' && item.id !== 'error').length;

  return (
    <DropdownMenu
      open={open}
      onClose={() => setOpen(false)}
      className="w-80"
      trigger={
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="relative rounded-xl p-2 text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
          aria-label="Notificaciones"
          aria-expanded={open}
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary-500 px-1 text-[10px] font-semibold text-white">
              {unreadCount}
            </span>
          )}
        </button>
      }
    >
      <div className="border-b border-[var(--border)] px-4 py-3">
        <p className="text-sm font-semibold text-[var(--text)]">{t('notifications', language)}</p>
      </div>
      <div className="max-h-80 overflow-y-auto py-1">
        {isLoading ? (
          <p className="px-4 py-3 text-sm text-[var(--text-muted)]">{t('loading', language)}</p>
        ) : (
          items.map((item) => (
            <DropdownItem
              key={item.id}
              onClick={() => {
                setOpen(false);
                navigate(item.href);
              }}
            >
              <span>
                <span className="block font-medium">{item.title}</span>
                <span className="mt-0.5 block text-xs text-[var(--text-muted)]">{item.body}</span>
              </span>
            </DropdownItem>
          ))
        )}
      </div>
    </DropdownMenu>
  );
}

export function ProfileMenu() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const settings = useSettingsStore((state) => state.settings);
  const updateSettings = useSettingsStore((state) => state.updateSettings);
  const language = settings?.language ?? 'es';
  const theme = settings?.theme ?? 'dark';

  if (!user) return null;

  async function changeLanguage(nextLanguage: AppLanguage) {
    await updateSettings({ language: nextLanguage });
  }

  async function toggleTheme() {
    await updateSettings({ theme: theme === 'dark' ? 'light' : 'dark' });
  }

  return (
    <DropdownMenu
      open={open}
      onClose={() => setOpen(false)}
      className="w-72"
      trigger={
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="ml-1 flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] py-1 pl-1 pr-2 transition-colors hover:bg-[var(--surface)]"
          aria-label="Menú de perfil"
          aria-expanded={open}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-primary-700 text-xs font-semibold text-white">
            {user.name.charAt(0)}
          </span>
          <span className="hidden max-w-[120px] truncate text-sm font-medium text-[var(--text)] sm:block">
            {user.name.split(' ')[0]}
          </span>
          <ChevronDown className="hidden h-4 w-4 text-[var(--text-muted)] sm:block" />
        </button>
      }
    >
      <div className="border-b border-[var(--border)] px-4 py-3">
        <p className="truncate text-sm font-semibold text-[var(--text)]">{user.name}</p>
        <p className="truncate text-xs text-[var(--text-muted)]">{user.email}</p>
      </div>

      <DropdownLabel>{t('language', language)}</DropdownLabel>
      <div className="grid grid-cols-2 gap-2 px-3 pb-2">
        {(['es', 'en'] as AppLanguage[]).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => void changeLanguage(option)}
            className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
              language === option
                ? 'border-primary-500/50 bg-primary-500/15 text-primary-300'
                : 'border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)]'
            }`}
          >
            {option === 'es' ? 'Español' : 'English'}
          </button>
        ))}
      </div>

      <DropdownDivider />

      <DropdownItem icon={<Globe className="h-4 w-4" />} onClick={() => void toggleTheme()}>
        <span className="flex w-full items-center justify-between">
          {theme === 'dark' ? t('lightTheme', language) : t('darkTheme', language)}
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </span>
      </DropdownItem>

      <DropdownItem
        icon={<User className="h-4 w-4" />}
        onClick={() => {
          setOpen(false);
          navigate(user.role === 'paciente' ? '/my-health' : '/settings');
        }}
      >
        Editar perfil
      </DropdownItem>

      <DropdownItem
        icon={<Settings className="h-4 w-4" />}
        onClick={() => {
          setOpen(false);
          navigate('/settings');
        }}
      >
        {t('settings', language)}
      </DropdownItem>

      <DropdownDivider />

      <DropdownItem
        icon={<LogOut className="h-4 w-4" />}
        destructive
        onClick={async () => {
          setOpen(false);
          await logout();
          navigate('/login', { replace: true });
        }}
      >
        {t('logout', language)}
      </DropdownItem>
    </DropdownMenu>
  );
}
