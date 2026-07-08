import { Heart, Sparkles, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/useI18n';
import { getGreeting } from '@/lib/utils';

interface PatientWelcomeHeroProps {
  name?: string;
  subtitle?: string;
  careMessage?: string;
  className?: string;
}

export function PatientWelcomeHero({ name, subtitle, careMessage, className }: PatientWelcomeHeroProps) {
  const { t } = useI18n();
  const firstName = name?.split(' ')[0] ?? t('patientCare.defaultName');
  const greeting = getGreeting();

  return (
    <section
      className={cn(
        'patient-welcome-hero relative overflow-hidden rounded-[28px] border border-[var(--patient-border)] bg-[var(--patient-hero-bg)] p-5 shadow-[var(--patient-shadow)] sm:p-7',
        className,
      )}
    >
      <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-[var(--patient-glow)] blur-2xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-10 left-8 h-24 w-24 rounded-full bg-[var(--patient-glow-soft)] blur-2xl" aria-hidden="true" />

      <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--patient-border)] bg-[var(--patient-chip-bg)] px-3 py-1 text-xs font-medium text-[var(--patient-accent-text)]">
            <Sun className="h-3.5 w-3.5" />
            {t('patientCare.heroBadge')}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
            {greeting}, {firstName}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
            {subtitle ?? t('patientCare.heroSubtitle')}
          </p>
          {careMessage ? (
            <p className="mt-3 inline-flex items-start gap-2 rounded-2xl border border-[var(--patient-border)] bg-[var(--patient-chip-bg)] px-4 py-3 text-sm leading-relaxed text-[var(--patient-accent-text)]">
              <Heart className="mt-0.5 h-4 w-4 shrink-0 text-[var(--patient-heart)]" aria-hidden="true" />
              {careMessage}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-3 self-start rounded-2xl border border-[var(--patient-border)] bg-[var(--patient-card-bg)] px-4 py-3">
          <span className="rounded-xl bg-[var(--patient-icon-bg)] p-2.5 text-[var(--patient-accent-text)]">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
              {t('patientCare.heroCompanion')}
            </p>
            <p className="text-sm font-semibold text-[var(--text)]">{t('patientCare.heroCompanionDesc')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
