import { Activity, Heart, Moon, Shield } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { useI18n } from '@/hooks/useI18n';
import type { PatientWellnessProfile } from '@/types';

interface WellnessPanelProps {
  profile: PatientWellnessProfile;
  menstrualCycle?: {
    regular: boolean;
    lastPeriod: string;
    cycleLength: number;
  };
}

export function WellnessPanel({ profile, menstrualCycle }: WellnessPanelProps) {
  const { t } = useI18n();

  return (
    <Card padding="lg">
      <CardHeader title={t('wellness.title')} subtitle={t('wellness.subtitle')} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-[var(--text)]">
            <Moon className="h-4 w-4 text-primary-500" />
            {t('wellness.sleepHours')}
          </div>
          <p className="mt-2 text-2xl font-semibold text-[var(--text)]">{profile.sleepHours}h</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {t('wellness.sleepQuality')}: {t(`wellness.sleep.${profile.sleepQuality}`)}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-[var(--text)]">
            <Heart className="h-4 w-4 text-primary-500" />
            {t('wellness.wellbeingScore')}
          </div>
          <p className="mt-2 text-2xl font-semibold text-[var(--text)]">{profile.wellbeingScore}/10</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {t('wellness.emotionalState')}: {t(`wellness.emotional.${profile.emotionalState}`)}
          </p>
        </div>

        {menstrualCycle ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 sm:col-span-2">
            <div className="flex items-center gap-2 text-sm font-medium text-[var(--text)]">
              <Activity className="h-4 w-4 text-primary-500" />
              {t('wellness.menstrualCycle')}
            </div>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              {menstrualCycle.regular ? t('wellness.menstrualRegular') : t('wellness.menstrualIrregular')} ·{' '}
              {menstrualCycle.cycleLength} {t('wellness.days')} · {t('wellness.lastPeriod')}: {menstrualCycle.lastPeriod}
            </p>
          </div>
        ) : null}

        {profile.hormonalHealth ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 sm:col-span-2">
            <div className="flex items-center gap-2 text-sm font-medium text-[var(--text)]">
              <Activity className="h-4 w-4 text-primary-500" />
              {t('wellness.hormonalHealth')}
            </div>
            <p className="mt-2 text-sm text-[var(--text-muted)]">{profile.hormonalHealth}</p>
          </div>
        ) : null}

        {profile.preventionPlan ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 sm:col-span-2">
            <div className="flex items-center gap-2 text-sm font-medium text-[var(--text)]">
              <Shield className="h-4 w-4 text-primary-500" />
              {t('wellness.preventionPlan')}
            </div>
            <p className="mt-2 text-sm text-[var(--text-muted)]">{profile.preventionPlan}</p>
          </div>
        ) : null}

        {profile.biomarkers.length ? (
          <div className="sm:col-span-2">
            <p className="mb-2 text-sm font-medium text-[var(--text)]">{t('wellness.biomarkers')}</p>
            <div className="space-y-2">
              {profile.biomarkers.map((marker, index) => (
                <div
                  key={`${marker.label}-${index}`}
                  className="flex items-center justify-between rounded-xl border border-[var(--border)] px-3 py-2 text-sm"
                >
                  <span className="text-[var(--text)]">{marker.label}</span>
                  <span className="font-medium text-[var(--text)]">
                    {marker.value}
                    {marker.unit ? ` ${marker.unit}` : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
