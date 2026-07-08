import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  Globe,
  LogOut,
  Moon,
  Settings,
  Sun,
  Trash2,
  User,
} from 'lucide-react';
import { DropdownDivider, DropdownItem, DropdownLabel, DropdownMenu } from '@/components/ui/DropdownMenu';
import {
  dismissNotificationIds,
  filterUndismissed,
} from '@/lib/dismissed-notifications';
import { t } from '@/lib/i18n';
import { notificationsService } from '@/services/notifications.service';
import type { AppNotification } from '@/services/notifications.service';
import { useAuthStore } from '@/stores/auth.store';
import { useSettingsStore } from '@/stores/settings.store';
import { showToast } from '@/stores/toast.store';
import type { AppLanguage } from '@/types';

export function NotificationsMenu() {
  const [open, setOpen] = useState(false);
  const [unreadItems, setUnreadItems] = useState<AppNotification[]>([]);
  const [panelItems, setPanelItems] = useState<AppNotification[]>([]);
  const navigate = useNavigate();
  const language = useSettingsStore((state) => state.settings?.language ?? 'es');
  const notificationsEnabled = useSettingsStore((state) => state.settings?.notifications ?? true);
  const token = useAuthStore((state) => state.token);
  const previousNotificationIdsRef = useRef<Set<string>>(new Set());
  const notificationsInitializedRef = useRef(false);

  const loadNotifications = useCallback(async () => {
    if (!token || !notificationsEnabled) {
      setUnreadItems([]);
      return;
    }

    try {
      const nextItems = filterUndismissed(await notificationsService.list());

      if (notificationsInitializedRef.current) {
        for (const item of nextItems) {
          if (!previousNotificationIdsRef.current.has(item.id)) {
            showToast(`${item.title}: ${item.body}`, 'info');
          }
        }
      }

      previousNotificationIdsRef.current = new Set(nextItems.map((item) => item.id));
      notificationsInitializedRef.current = true;
      setUnreadItems(nextItems);
    } catch {
      setUnreadItems([]);
    }
  }, [token, notificationsEnabled]);

  useEffect(() => {
    void loadNotifications();
    const interval = window.setInterval(() => {
      void loadNotifications();
    }, 30000);

    return () => {
      window.clearInterval(interval);
    };
  }, [loadNotifications]);

  useEffect(() => {
    if (open) {
      setPanelItems(unreadItems);
    } else {
      setPanelItems([]);
    }
  }, [open, unreadItems]);

  async function handleNotificationClick(item: AppNotification) {
    try {
      await notificationsService.dismiss([item.id]);
    } catch {
      dismissNotificationIds([item.id]);
    }

    previousNotificationIdsRef.current.delete(item.id);
    setUnreadItems((current) => current.filter((entry) => entry.id !== item.id));
    setPanelItems((current) => current.filter((entry) => entry.id !== item.id));
    setOpen(false);
    navigate(item.href);
  }

  const unreadCount = unreadItems.length;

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
          aria-label={t('notifications', language)}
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
        {panelItems.length ? (
          panelItems.map((item) => (
            <DropdownItem key={item.id} onClick={() => handleNotificationClick(item)}>
              <span>
                <span className="block font-medium">{item.title}</span>
                <span className="mt-0.5 block text-xs text-[var(--text-muted)]">{item.body}</span>
              </span>
            </DropdownItem>
          ))
        ) : (
          <p className="px-4 py-3 text-sm text-[var(--text-muted)]">{t('noNotifications', language)}</p>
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
  const setLanguageLocally = useSettingsStore((state) => state.setLanguageLocally);
  const language = settings?.language ?? 'es';
  const theme = settings?.theme ?? 'dark';

  if (!user) return null;

  function changeLanguage(nextLanguage: AppLanguage) {
    setLanguageLocally(nextLanguage);
    void updateSettings({ language: nextLanguage });
  }

  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    void updateSettings({ theme: nextTheme });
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
            onClick={() => changeLanguage(option)}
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

      <DropdownItem icon={<Globe className="h-4 w-4" />} onClick={() => toggleTheme()}>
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
        {t('profile.edit', language)}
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
        icon={<Trash2 className="h-4 w-4" />}
        destructive
        onClick={() => {
          setOpen(false);
          navigate('/settings#delete-account');
        }}
      >
        {t('settings.deleteAccountAction', language)}
      </DropdownItem>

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
