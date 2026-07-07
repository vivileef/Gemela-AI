import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
import { useI18n } from '@/hooks/useI18n';
import { usePageHeader } from '@/hooks/usePageHeader';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';
import { useSettingsStore } from '@/stores/settings.store';
import type { AppLanguage, AppTheme, UserSettings } from '@/types';

export function SettingsPage() {
  const { t } = useI18n();
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const logout = useAuthStore((state) => state.logout);
  const isLoadingAuth = useAuthStore((state) => state.isLoading);
  const storedSettings = useSettingsStore((state) => state.settings);
  const updateSettings = useSettingsStore((state) => state.updateSettings);
  const loadSettings = useSettingsStore((state) => state.loadSettings);
  const setLanguageLocally = useSettingsStore((state) => state.setLanguageLocally);
  const navigate = useNavigate();
  const location = useLocation();
  const [settings, setSettings] = useState<UserSettings | null>(storedSettings);
  const [isSaving, setIsSaving] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '', confirm: '' });
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  usePageHeader({ title: t('settings') });

  const refresh = useCallback(async () => {
    setError(null);
    try {
      await loadSettings();
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Error al cargar');
    }
  }, [loadSettings]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (storedSettings) {
      setSettings(storedSettings);
    }
  }, [storedSettings]);

  useEffect(() => {
    if (location.hash === '#delete-account') {
      document.getElementById('delete-account')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash, settings]);

  async function save(patch?: Partial<UserSettings>) {
    if (!settings) {
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const next = { ...settings, ...patch };
      const { email: _email, ...persistable } = next;
      await updateSettings({ ...persistable, email: settings.email });
      setSettings(next);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Error al guardar');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleChangePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordSuccess(null);
    setError(null);

    if (passwordForm.next !== passwordForm.confirm) {
      setError(t('auth.passwordMismatch'));
      return;
    }

    setIsChangingPassword(true);

    try {
      if (!token) {
        throw new Error('No hay sesión activa.');
      }
      await authService.changePassword(passwordForm.current, passwordForm.next, token);
      setPasswordForm({ current: '', next: '', confirm: '' });
      setPasswordSuccess(t('auth.passwordChanged'));
    } catch (changeError) {
      setError(changeError instanceof Error ? changeError.message : t('auth.forgotPasswordError'));
    } finally {
      setIsChangingPassword(false);
    }
  }

  if (!settings) {
    return <p className="text-sm text-[var(--text-muted)]">{t('loading')}</p>;
  }

  async function handleDeleteAccount() {
    if (!deleteConfirm) {
      setError(t('settings.deleteAccountConfirmRequired'));
      return;
    }

    if (!token) {
      setError(t('settings.deleteAccountError'));
      return;
    }

    setIsDeletingAccount(true);
    setError(null);

    try {
      await authService.deleteAccount(token);
      await logout();
      navigate('/login', { replace: true });
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : t('settings.deleteAccountError'));
    } finally {
      setIsDeletingAccount(false);
    }
  }

  return (
    <>
      <PageErrorBanner error={error} onRetry={() => void refresh()} />

      <div className="mx-auto grid max-w-3xl grid-cols-1 gap-4">
        <Card padding="lg">
          <CardHeader title={t('appearance')} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm text-[var(--text-muted)]">{t('language')}</span>
              <select
                value={settings.language}
                onChange={(event) => {
                  const value = event.target.value as AppLanguage;
                  setSettings({ ...settings, language: value });
                  setLanguageLocally(value);
                  void save({ language: value });
                }}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm text-[var(--text)]"
              >
                <option value="es">Español</option>
                <option value="en">English</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm text-[var(--text-muted)]">Tema</span>
              <select
                value={settings.theme}
                onChange={(event) => {
                  const value = event.target.value as AppTheme;
                  setSettings({ ...settings, theme: value });
                  void save({ theme: value });
                }}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm text-[var(--text)]"
              >
                <option value="dark">{t('darkTheme')}</option>
                <option value="light">{t('lightTheme')}</option>
              </select>
            </label>
          </div>
        </Card>

        <Card padding="lg">
          <CardHeader title={t('notifications')} />
          <div className="space-y-3">
            <label className="flex items-center justify-between rounded-xl border border-[var(--border)] px-4 py-3">
              <span className="text-sm text-[var(--text)]">{t('enableNotifications')}</span>
              <input
                type="checkbox"
                checked={settings.notifications}
                onChange={(event) => {
                  setSettings({ ...settings, notifications: event.target.checked });
                  void save({ notifications: event.target.checked });
                }}
                className="h-4 w-4 rounded"
              />
            </label>
            <label className="flex items-center justify-between rounded-xl border border-[var(--border)] px-4 py-3">
              <span className="text-sm text-[var(--text)]">{t('emailUpdates')}</span>
              <input
                type="checkbox"
                checked={settings.emailUpdates}
                onChange={(event) => {
                  setSettings({ ...settings, emailUpdates: event.target.checked });
                  void save({ emailUpdates: event.target.checked });
                }}
                className="h-4 w-4 rounded"
              />
            </label>
            <label className="flex items-center justify-between rounded-xl border border-[var(--border)] px-4 py-3">
              <span className="text-sm text-[var(--text)]">{t('compactMode')}</span>
              <input
                type="checkbox"
                checked={settings.compactMode}
                onChange={(event) => {
                  setSettings({ ...settings, compactMode: event.target.checked });
                  void save({ compactMode: event.target.checked });
                }}
                className="h-4 w-4 rounded"
              />
            </label>
          </div>
        </Card>

        <Card padding="lg">
          <CardHeader title={t('account')} />
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
            <Input
              label="Nombre"
              value={settings.displayName}
              onChange={(event) => setSettings({ ...settings, displayName: event.target.value })}
            />
            <Input
              label="Email"
              type="email"
              value={settings.email}
              readOnly
              className="cursor-not-allowed opacity-70"
            />
            <p className="text-xs text-[var(--text-muted)]">{t('auth.emailReadOnly')}</p>
            <Button type="submit" isLoading={isSaving}>
              {t('save')}
            </Button>
          </form>

          <form className="mt-6 space-y-3 border-t border-[var(--border)] pt-6" onSubmit={(event) => void handleChangePassword(event)}>
            <CardHeader title={t('auth.changePassword')} />
            <Input
              label={t('auth.currentPassword')}
              type="password"
              value={passwordForm.current}
              onChange={(event) => setPasswordForm({ ...passwordForm, current: event.target.value })}
              required
            />
            <Input
              label={t('auth.newPassword')}
              type="password"
              value={passwordForm.next}
              onChange={(event) => setPasswordForm({ ...passwordForm, next: event.target.value })}
              required
            />
            <Input
              label={t('auth.confirmPassword')}
              type="password"
              value={passwordForm.confirm}
              onChange={(event) => setPasswordForm({ ...passwordForm, confirm: event.target.value })}
              required
            />
            {passwordSuccess && (
              <p className="text-sm text-emerald-600">{passwordSuccess}</p>
            )}
            <Button type="submit" variant="secondary" isLoading={isChangingPassword}>
              {t('auth.changePassword')}
            </Button>
          </form>
          <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
            <p className="text-sm text-[var(--text-muted)]">{user?.email}</p>
            <p className="mt-1 font-medium text-[var(--text)]">{user?.name ?? settings.displayName}</p>
            <Button
              type="button"
              variant="outline"
              className="mt-4 w-full"
              isLoading={isLoadingAuth}
              onClick={async () => {
                await logout();
                navigate('/login', { replace: true });
              }}
            >
              {t('logout')}
            </Button>
          </div>
        </Card>

        <Card id="delete-account" padding="lg" className="border-red-500/30">
          <CardHeader title={t('settings.deleteAccountTitle')} subtitle={t('settings.deleteAccountDesc')} />
          <label className="mt-4 flex items-start gap-3 text-sm text-[var(--text)]">
            <input
              type="checkbox"
              checked={deleteConfirm}
              onChange={(event) => setDeleteConfirm(event.target.checked)}
              className="mt-1 h-4 w-4 rounded"
            />
            {t('settings.deleteAccountConfirm')}
          </label>
          <Button
            type="button"
            variant="ghost"
            className="mt-4 text-red-500"
            isLoading={isDeletingAccount}
            onClick={() => void handleDeleteAccount()}
          >
            {t('settings.deleteAccountAction')}
          </Button>
        </Card>
      </div>
    </>
  );
}
