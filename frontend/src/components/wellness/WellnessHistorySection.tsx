import { useCallback, useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { WellnessHistoryChart } from '@/components/wellness/WellnessHistoryChart';
import { useI18n } from '@/hooks/useI18n';
import { formatDate } from '@/lib/utils';
import {
  isPatientsChangedStorageEvent,
  PATIENTS_CHANGED_EVENT,
  patientsService,
} from '@/services/patients.service';
import type { EmotionalState, PatientWellnessProfile, SleepQuality, WellnessLog } from '@/types';
import { DEFAULT_WELLNESS_PROFILE } from '@/types';

interface DailyLogForm {
  sleepHours: number;
  sleepQuality: SleepQuality;
  wellbeingScore: number;
  emotionalState: EmotionalState;
  cycleDay: string;
  cycleSymptoms: string;
  stressLevel: string;
  notes: string;
}

interface WellnessHistorySectionProps {
  patientId?: string;
  readonly?: boolean;
  defaultProfile?: PatientWellnessProfile;
}

const fieldClass =
  'w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm text-[var(--text)] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20';

function profileToForm(profile: PatientWellnessProfile): DailyLogForm {
  return {
    sleepHours: profile.sleepHours,
    sleepQuality: profile.sleepQuality,
    wellbeingScore: profile.wellbeingScore,
    emotionalState: profile.emotionalState,
    cycleDay: '',
    cycleSymptoms: '',
    stressLevel: '5',
    notes: '',
  };
}

export function WellnessHistorySection({
  patientId,
  readonly = false,
  defaultProfile = DEFAULT_WELLNESS_PROFILE,
}: WellnessHistorySectionProps) {
  const { t } = useI18n();
  const [logs, setLogs] = useState<WellnessLog[]>([]);
  const [form, setForm] = useState<DailyLogForm>(() => profileToForm(defaultProfile));
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = readonly && patientId
        ? await patientsService.listPatientWellnessLogs(patientId)
        : await patientsService.listMyWellnessLogs();
      setLogs(data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'No fue posible cargar el historial.');
      setLogs([]);
    } finally {
      setIsLoading(false);
    }
  }, [patientId, readonly]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    const refresh = () => {
      void loadLogs();
    };

    const handleStorage = (event: StorageEvent) => {
      if (isPatientsChangedStorageEvent(event)) {
        refresh();
      }
    };

    window.addEventListener(PATIENTS_CHANGED_EVENT, refresh);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener(PATIENTS_CHANGED_EVENT, refresh);
      window.removeEventListener('storage', handleStorage);
    };
  }, [loadLogs]);

  useEffect(() => {
    setForm(profileToForm(defaultProfile));
  }, [defaultProfile]);

  async function handleSaveLog(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError(null);
    setSuccess(null);

    try {
      await patientsService.addMyWellnessLog({
        sleepHours: form.sleepHours,
        sleepQuality: form.sleepQuality,
        wellbeingScore: form.wellbeingScore,
        emotionalState: form.emotionalState,
        cycleDay: form.cycleDay ? Number(form.cycleDay) : null,
        cycleSymptoms: form.cycleSymptoms.trim(),
        stressLevel: form.stressLevel ? Number(form.stressLevel) : null,
        notes: form.notes.trim(),
      });

      setSuccess(t('wellness.history.saved'));
      await loadLogs();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'No fue posible guardar el registro.');
    } finally {
      setIsSaving(false);
    }
  }

  const recentLogs = [...logs].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt)).slice(0, 7);

  return (
    <Card padding="lg">
      <CardHeader title={t('wellness.history.title')} subtitle={t('wellness.history.subtitle')} />

      {error ? <p className="mb-4 text-sm text-red-600 dark:text-red-300">{error}</p> : null}
      {success ? <p className="mb-4 text-sm text-emerald-600 dark:text-emerald-300">{success}</p> : null}

      {isLoading ? (
        <p className="text-sm text-[var(--text-muted)]">...</p>
      ) : logs.length ? (
        <div className="mb-6">
          <WellnessHistoryChart logs={logs} />
        </div>
      ) : (
        <p className="mb-6 text-sm text-[var(--text-muted)]">{t('wellness.history.empty')}</p>
      )}

      {!readonly ? (
        <form className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-2" onSubmit={(event) => void handleSaveLog(event)}>
          <h3 className="text-sm font-semibold text-[var(--text)] md:col-span-2">{t('wellness.history.dailyLog')}</h3>

          <label className="flex flex-col gap-1">
            <span className="text-sm text-[var(--text-muted)]">{t('wellness.sleepHours')}</span>
            <input
              type="number"
              min="0"
              max="24"
              step="0.5"
              className={fieldClass}
              value={form.sleepHours}
              onChange={(event) => setForm({ ...form, sleepHours: Number(event.target.value) })}
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm text-[var(--text-muted)]">{t('wellness.sleepQuality')}</span>
            <select
              className={fieldClass}
              value={form.sleepQuality}
              onChange={(event) => setForm({ ...form, sleepQuality: event.target.value as SleepQuality })}
            >
              {(['poor', 'fair', 'good', 'excellent'] as const).map((option) => (
                <option key={option} value={option}>
                  {t(`wellness.sleep.${option}`)}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm text-[var(--text-muted)]">{t('wellness.wellbeingScore')}</span>
            <input
              type="range"
              min="1"
              max="10"
              className="w-full"
              value={form.wellbeingScore}
              onChange={(event) => setForm({ ...form, wellbeingScore: Number(event.target.value) })}
            />
            <span className="text-xs text-[var(--text-muted)]">{form.wellbeingScore}/10</span>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm text-[var(--text-muted)]">{t('wellness.emotionalState')}</span>
            <select
              className={fieldClass}
              value={form.emotionalState}
              onChange={(event) => setForm({ ...form, emotionalState: event.target.value as EmotionalState })}
            >
              {(['low', 'balanced', 'elevated'] as const).map((option) => (
                <option key={option} value={option}>
                  {t(`wellness.emotional.${option}`)}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm text-[var(--text-muted)]">{t('wellness.history.cycleDay')}</span>
            <input
              type="number"
              min="1"
              max="45"
              className={fieldClass}
              value={form.cycleDay}
              onChange={(event) => setForm({ ...form, cycleDay: event.target.value })}
              placeholder="—"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-sm text-[var(--text-muted)]">{t('wellness.history.stressLevel')}</span>
            <input
              type="range"
              min="1"
              max="10"
              className="w-full"
              value={form.stressLevel}
              onChange={(event) => setForm({ ...form, stressLevel: event.target.value })}
            />
            <span className="text-xs text-[var(--text-muted)]">{form.stressLevel}/10</span>
          </label>

          <label className="flex flex-col gap-1 md:col-span-2">
            <span className="text-sm text-[var(--text-muted)]">{t('wellness.history.cycleSymptoms')}</span>
            <input
              type="text"
              className={fieldClass}
              value={form.cycleSymptoms}
              onChange={(event) => setForm({ ...form, cycleSymptoms: event.target.value })}
              placeholder="cólicos, hinchazón..."
            />
          </label>

          <label className="flex flex-col gap-1 md:col-span-2">
            <span className="text-sm text-[var(--text-muted)]">{t('wellness.history.notes')}</span>
            <textarea
              className={`${fieldClass} min-h-[72px]`}
              value={form.notes}
              onChange={(event) => setForm({ ...form, notes: event.target.value })}
            />
          </label>

          <div className="md:col-span-2">
            <Button type="submit" disabled={isSaving}>
              <Save className="h-4 w-4" />
              {t('wellness.history.saveLog')}
            </Button>
          </div>
        </form>
      ) : null}

      <div>
        <h3 className="mb-3 text-sm font-semibold text-[var(--text)]">{t('wellness.history.recent')}</h3>
        <div className="space-y-2">
          {recentLogs.length ? (
            recentLogs.map((log) => (
              <div key={log.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-[var(--text)]">{formatDate(log.recordedAt)}</span>
                  <span className="text-xs text-[var(--text-muted)]">
                    {log.sleepHours}h · {log.wellbeingScore}/10
                    {log.stressLevel ? ` · ${t('wellness.history.chart.stress')} ${log.stressLevel}` : ''}
                  </span>
                </div>
                {log.cycleDay ? (
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {t('wellness.history.cycleDay')}: {log.cycleDay}
                    {log.cycleSymptoms ? ` · ${log.cycleSymptoms}` : ''}
                  </p>
                ) : null}
                {log.notes ? <p className="mt-1 text-[var(--text-muted)]">{log.notes}</p> : null}
              </div>
            ))
          ) : (
            <p className="text-sm text-[var(--text-muted)]">{t('wellness.history.empty')}</p>
          )}
        </div>
      </div>
    </Card>
  );
}
