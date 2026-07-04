import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
import { t } from '@/lib/i18n';
import { useAuthStore } from '@/stores/auth.store';
import { useSettingsStore } from '@/stores/settings.store';
import type { AppLanguage, AppTheme, UserSettings } from '@/types';

export function SettingsPage() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const isLoadingAuth = useAuthStore((state) => state.isLoading);
  const storedSettings = useSettingsStore((state) => state.settings);
  const updateSettings = useSettingsStore((state) => state.updateSettings);
  const loadSettings = useSettingsStore((state) => state.loadSettings);
  const navigate = useNavigate();
  const [settings, setSettings] = useState<UserSettings | null>(storedSettings);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const language = settings?.language ?? 'es';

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

  async function save(patch?: Partial<UserSettings>) {
    if (!settings) {
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const next = { ...settings, ...patch };
      await updateSettings(next);
      setSettings(next);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Error al guardar');
    } finally {
      setIsSaving(false);
    }
  }

  if (!settings) {
    return (
      <AppLayout title={t('settings', language)}>
        <p className="text-sm text-[var(--text-muted)]">{t('loading', language)}</p>
      </AppLayout>
    );
  }

  return (
    <AppLayout title={t('settings', language)}>
      <PageErrorBanner error={error} onRetry={() => void refresh()} />

      <div className="mx-auto grid max-w-3xl grid-cols-1 gap-4">
        <Card padding="lg">
          <CardHeader title={t('appearance', language)} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm text-[var(--text-muted)]">{t('language', language)}</span>
              <select
                value={settings.language}
                onChange={(event) => {
                  const value = event.target.value as AppLanguage;
                  setSettings({ ...settings, language: value });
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
                <option value="dark">{t('darkTheme', language)}</option>
                <option value="light">{t('lightTheme', language)}</option>
              </select>
            </label>
          </div>
        </Card>

        <Card padding="lg">
          <CardHeader title={t('notifications', language)} />
          <div className="space-y-3">
            <label className="flex items-center justify-between rounded-xl border border-[var(--border)] px-4 py-3">
              <span className="text-sm text-[var(--text)]">{t('enableNotifications', language)}</span>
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
              <span className="text-sm text-[var(--text)]">{t('emailUpdates', language)}</span>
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
              <span className="text-sm text-[var(--text)]">{t('compactMode', language)}</span>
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
          <CardHeader title={t('account', language)} />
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
              onChange={(event) => setSettings({ ...settings, email: event.target.value })}
            />
            <Button type="submit" isLoading={isSaving}>
              {t('save', language)}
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
              {t('logout', language)}
            </Button>
          </div>
        </Card>
      </div>
    </AppLayout>
  );
}
