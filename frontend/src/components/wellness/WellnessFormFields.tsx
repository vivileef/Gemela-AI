import { useI18n } from '@/hooks/useI18n';
import type { EmotionalState, PatientBiomarker, PatientWellnessProfile, SleepQuality } from '@/types';

const fieldClass =
  'w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5 text-sm text-[var(--text)] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20';

interface WellnessFormFieldsProps {
  value: PatientWellnessProfile;
  onChange: (next: PatientWellnessProfile) => void;
}

export function WellnessFormFields({ value, onChange }: WellnessFormFieldsProps) {
  const { t } = useI18n();

  function updateBiomarker(index: number, patch: Partial<PatientBiomarker>) {
    const biomarkers = value.biomarkers.map((marker, markerIndex) =>
      markerIndex === index ? { ...marker, ...patch } : marker,
    );
    onChange({ ...value, biomarkers });
  }

  function addBiomarker() {
    onChange({
      ...value,
      biomarkers: [...value.biomarkers, { label: '', value: '', unit: '', measuredAt: '' }],
    });
  }

  function removeBiomarker(index: number) {
    onChange({
      ...value,
      biomarkers: value.biomarkers.filter((_, markerIndex) => markerIndex !== index),
    });
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:col-span-2 md:grid-cols-2">
      <h3 className="text-sm font-semibold text-[var(--text)] md:col-span-2">{t('wellness.title')}</h3>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-[var(--text-muted)]">{t('wellness.sleepHours')}</span>
        <input
          type="number"
          min="0"
          max="24"
          step="0.5"
          value={value.sleepHours}
          onChange={(event) => onChange({ ...value, sleepHours: Number(event.target.value) })}
          className={fieldClass}
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-[var(--text-muted)]">{t('wellness.sleepQuality')}</span>
        <select
          value={value.sleepQuality}
          onChange={(event) => onChange({ ...value, sleepQuality: event.target.value as SleepQuality })}
          className={fieldClass}
        >
          {(['poor', 'fair', 'good', 'excellent'] as SleepQuality[]).map((option) => (
            <option key={option} value={option}>
              {t(`wellness.sleep.${option}`)}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-[var(--text-muted)]">{t('wellness.wellbeingScore')}</span>
        <input
          type="number"
          min="1"
          max="10"
          value={value.wellbeingScore}
          onChange={(event) => onChange({ ...value, wellbeingScore: Number(event.target.value) })}
          className={fieldClass}
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-[var(--text-muted)]">{t('wellness.emotionalState')}</span>
        <select
          value={value.emotionalState}
          onChange={(event) => onChange({ ...value, emotionalState: event.target.value as EmotionalState })}
          className={fieldClass}
        >
          {(['low', 'balanced', 'elevated'] as EmotionalState[]).map((option) => (
            <option key={option} value={option}>
              {t(`wellness.emotional.${option}`)}
            </option>
          ))}
        </select>
      </label>

      <label className="md:col-span-2">
        <span className="mb-1.5 block text-sm font-medium text-[var(--text-muted)]">{t('wellness.hormonalHealth')}</span>
        <textarea
          value={value.hormonalHealth}
          onChange={(event) => onChange({ ...value, hormonalHealth: event.target.value })}
          rows={2}
          className={fieldClass}
        />
      </label>

      <label className="md:col-span-2">
        <span className="mb-1.5 block text-sm font-medium text-[var(--text-muted)]">{t('wellness.preventionPlan')}</span>
        <textarea
          value={value.preventionPlan}
          onChange={(event) => onChange({ ...value, preventionPlan: event.target.value })}
          rows={2}
          className={fieldClass}
        />
      </label>

      <div className="md:col-span-2">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-medium text-[var(--text-muted)]">{t('wellness.biomarkers')}</span>
          <button
            type="button"
            onClick={addBiomarker}
            className="text-xs font-medium text-primary-500 hover:text-primary-600"
          >
            + {t('add')}
          </button>
        </div>
        <div className="space-y-2">
          {value.biomarkers.map((marker, index) => (
            <div key={index} className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border)] p-3 sm:grid-cols-4">
              <input
                placeholder="Nombre"
                value={marker.label}
                onChange={(event) => updateBiomarker(index, { label: event.target.value })}
                className={fieldClass}
              />
              <input
                placeholder="Valor"
                value={marker.value}
                onChange={(event) => updateBiomarker(index, { value: event.target.value })}
                className={fieldClass}
              />
              <input
                placeholder="Unidad"
                value={marker.unit ?? ''}
                onChange={(event) => updateBiomarker(index, { unit: event.target.value })}
                className={fieldClass}
              />
              <div className="flex gap-2">
                <input
                  type="date"
                  value={marker.measuredAt ?? ''}
                  onChange={(event) => updateBiomarker(index, { measuredAt: event.target.value })}
                  className={fieldClass}
                />
                <button
                  type="button"
                  onClick={() => removeBiomarker(index)}
                  className="shrink-0 rounded-xl border border-[var(--border)] px-3 text-xs text-red-500 hover:bg-[var(--surface-muted)]"
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
