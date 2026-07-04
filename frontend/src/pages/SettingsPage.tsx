import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, BellRing, Palette, UserCog } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
import { productivityService } from '@/services/productivity.service';
import { useAuthStore } from '@/stores/auth.store';
import type { UserSettings } from '@/types';

const defaultSettings: UserSettings = {
  displayName: '',
  roleLabel: 'Usuario',
  email: '',
  notifications: true,
  emailUpdates: true,
  compactMode: false,
  accent: 'purple',
};

export function SettingsPage() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const isLoadingAuth = useAuthStore((state) => state.isLoading);
  const navigate = useNavigate();
  const [settings, setSettings] = useState<UserSettings>(defaultSettings);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const nextSettings = await productivityService.getSettings();
      setSettings(nextSettings);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'No fue posible cargar la configuración.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError(null);
    setSaveMessage(null);

    try {
      const savedSettings = await productivityService.saveSettings(settings);
      setSettings(savedSettings);
      setSaveMessage('Configuración guardada correctamente.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'No fue posible guardar la configuración.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <AppLayout title="Configuración">
      <PageErrorBanner error={error} onRetry={() => void loadSettings()} />

      {saveMessage && (
        <div className="mb-4 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {saveMessage}
        </div>
      )}

      {isLoading ? (
        <div className="rounded-2xl border border-slate-100 bg-white px-6 py-12 text-center text-sm text-slate-500">
          Cargando configuración...
        </div>
      ) : (
        <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Perfil</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{settings.displayName}</p>
            </div>
            <UserCog className="h-5 w-5 text-primary-600" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Rol activo</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{settings.roleLabel}</p>
            </div>
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Notificaciones</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{settings.notifications ? 'Activas' : 'Off'}</p>
            </div>
            <BellRing className="h-5 w-5 text-amber-600" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Estilo</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900 capitalize">{settings.accent}</p>
            </div>
            <Palette className="h-5 w-5 text-fuchsia-600" />
          </div>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <Card padding="lg" className="h-fit">
          <CardHeader title="Cuenta" subtitle="Ajusta el perfil visible en la aplicación." />

          <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
            <Input
              label="Nombre visible"
              value={settings.displayName}
              onChange={(event) => setSettings({ ...settings, displayName: event.target.value })}
              required
            />
            <Input
              label="Correo"
              type="email"
              value={settings.email}
              onChange={(event) => setSettings({ ...settings, email: event.target.value })}
              required
            />
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-slate-700">Rol activo</span>
              <select
                value={settings.roleLabel}
                onChange={(event) => setSettings({ ...settings, roleLabel: event.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              >
                <option value="Médico">Médico</option>
                <option value="Paciente">Paciente</option>
                <option value="Administrador">Administrador</option>
              </select>
            </label>

            <Button type="submit" className="w-full" isLoading={isSaving} disabled={isSaving}>
              Guardar cambios
            </Button>
          </form>
        </Card>

        <Card padding="lg">
          <CardHeader title="Preferencias" subtitle="Panel de acceso, notificaciones y apariencia." />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-4">
              <span>
                <span className="block text-sm font-medium text-slate-900">Notificaciones</span>
                <span className="block text-xs text-slate-500">Recibe alertas del sistema</span>
              </span>
              <input
                type="checkbox"
                checked={settings.notifications}
                onChange={(event) => setSettings({ ...settings, notifications: event.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
              />
            </label>

            <label className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-4">
              <span>
                <span className="block text-sm font-medium text-slate-900">Actualizaciones por email</span>
                <span className="block text-xs text-slate-500">Resumen semanal de actividad</span>
              </span>
              <input
                type="checkbox"
                checked={settings.emailUpdates}
                onChange={(event) => setSettings({ ...settings, emailUpdates: event.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
              />
            </label>

            <label className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-4">
              <span>
                <span className="block text-sm font-medium text-slate-900">Modo compacto</span>
                <span className="block text-xs text-slate-500">Más información por pantalla</span>
              </span>
              <input
                type="checkbox"
                checked={settings.compactMode}
                onChange={(event) => setSettings({ ...settings, compactMode: event.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
              />
            </label>

            <label className="flex flex-col gap-1.5 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-4">
              <span className="text-sm font-medium text-slate-900">Acento visual</span>
              <select
                value={settings.accent}
                onChange={(event) => setSettings({ ...settings, accent: event.target.value as UserSettings['accent'] })}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              >
                <option value="purple">Morado</option>
                <option value="violet">Violeta</option>
              </select>
            </label>
          </div>

          <div className="mt-6 rounded-3xl bg-gradient-to-br from-primary-600 via-primary-500 to-fuchsia-500 p-6 text-white">
            <p className="text-sm text-primary-100">Sesión actual</p>
            <p className="mt-2 text-2xl font-semibold">{user?.name ?? settings.displayName}</p>
            <p className="mt-1 text-sm text-primary-50">{user?.email ?? settings.email}</p>
            <Badge variant="neutral" className="mt-4 bg-white/15 text-white ring-white/25">
              {user?.role ?? settings.roleLabel}
            </Badge>
            <Button
              type="button"
              variant="secondary"
              className="mt-6 w-full border-white/20 bg-white/10 text-white hover:bg-white/20"
              isLoading={isLoadingAuth}
              onClick={() => void handleLogout()}
            >
              Cerrar sesión
            </Button>
          </div>
        </Card>
      </div>
        </>
      )}
    </AppLayout>
  );
}
