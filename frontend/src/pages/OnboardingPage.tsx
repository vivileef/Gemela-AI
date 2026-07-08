import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Heart, Sparkles } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
import { useI18n } from '@/hooks/useI18n';
import type { TranslationKey } from '@/lib/i18n';
import { patientsService } from '@/services/patients.service';
import { showToast } from '@/stores/toast.store';
import { useAuthStore } from '@/stores/auth.store';

interface OnboardingFormState {
  fullName: string;
  age: string;
  weightKg: string;
  heightCm: string;
  bloodPressure: string;
  regularCycle: boolean;
  lastPeriod: string;
  cycleLength: string;
  pregnancies: string;
  medicalHistorySummary: string;
  medications: string;
  allergies: string;
  observations: string;
}

const STEP_IDS = ['welcome', 'basics', 'cycle', 'history', 'review'] as const;
type StepId = (typeof STEP_IDS)[number];

const STEP_TITLE_KEYS: Record<StepId, TranslationKey> = {
  welcome: 'onboarding.step.welcome',
  basics: 'onboarding.step.basics',
  cycle: 'onboarding.step.cycle',
  history: 'onboarding.step.history',
  review: 'onboarding.step.review',
};

const fieldClass =
  'w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5 text-sm text-[var(--text)] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20';

function splitItems(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function emptyForm(fullName: string): OnboardingFormState {
  return {
    fullName,
    age: '',
    weightKg: '',
    heightCm: '',
    bloodPressure: '120/80 mmHg',
    regularCycle: true,
    lastPeriod: new Date().toISOString().slice(0, 10),
    cycleLength: '28',
    pregnancies: '0',
    medicalHistorySummary: '',
    medications: '',
    allergies: '',
    observations: '',
  };
}

function formFromProfile(profile: Awaited<ReturnType<typeof patientsService.getMyProfile>>): OnboardingFormState {
  return {
    fullName: profile.fullName,
    age: profile.age > 0 ? String(profile.age) : '',
    weightKg: profile.weightKg > 0 ? String(profile.weightKg) : '',
    heightCm: profile.heightCm > 0 ? String(profile.heightCm) : '',
    bloodPressure: profile.bloodPressure,
    regularCycle: profile.menstrualCycle.regular,
    lastPeriod: profile.menstrualCycle.lastPeriod,
    cycleLength: String(profile.menstrualCycle.cycleLength),
    pregnancies: String(profile.pregnancies),
    medicalHistorySummary: profile.medicalHistorySummary,
    medications: profile.medications.join(', '),
    allergies: profile.allergies.join(', '),
    observations: profile.observations,
  };
}

export function OnboardingPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const [stepIndex, setStepIndex] = useState(0);
  const [form, setForm] = useState<OnboardingFormState>(() => emptyForm(user?.name ?? ''));
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadExistingProfile() {
      try {
        const profile = await patientsService.getMyProfile();
        if (!cancelled) {
          setForm(formFromProfile(profile));
        }
      } catch {
        // Si no hay ficha previa, se mantiene el formulario inicial.
      } finally {
        if (!cancelled) {
          setIsLoadingProfile(false);
        }
      }
    }

    void loadExistingProfile();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const stepId = STEP_IDS[stepIndex];
  const progress = ((stepIndex + 1) / STEP_IDS.length) * 100;

  const previewBmi = useMemo(() => {
    const weight = Number(form.weightKg);
    const height = Number(form.heightCm);

    if (!weight || !height) {
      return null;
    }

    const heightM = height / 100;
    return (weight / (heightM * heightM)).toFixed(1);
  }, [form.weightKg, form.heightCm]);

  function validateCurrentStep(): string | null {
    switch (stepId) {
      case 'welcome':
        return null;
      case 'basics':
        if (!form.fullName.trim()) return t('onboarding.validation.name');
        if (!form.age || Number(form.age) <= 0) return t('onboarding.validation.age');
        if (!form.weightKg || Number(form.weightKg) <= 0) return t('onboarding.validation.weight');
        if (!form.heightCm || Number(form.heightCm) <= 0) return t('onboarding.validation.height');
        if (!form.bloodPressure.trim()) return t('onboarding.validation.bloodPressure');
        return null;
      case 'cycle':
        if (!form.lastPeriod) return t('onboarding.validation.lastPeriod');
        if (!form.cycleLength || Number(form.cycleLength) <= 0) return t('onboarding.validation.cycleLength');
        if (form.pregnancies === '' || Number(form.pregnancies) < 0) return t('onboarding.validation.pregnancies');
        return null;
      case 'history':
        if (!form.medicalHistorySummary.trim()) return t('onboarding.validation.history');
        return null;
      default:
        return null;
    }
  }

  function goNext() {
    const validationError = validateCurrentStep();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setStepIndex((current) => Math.min(current + 1, STEP_IDS.length - 1));
  }

  function goBack() {
    setError(null);
    setStepIndex((current) => Math.max(current - 1, 0));
  }

  async function completeOnboarding() {
    const validationError = validateCurrentStep();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      await patientsService.updateMyProfile({
        fullName: form.fullName.trim(),
        age: Number(form.age),
        weightKg: Number(form.weightKg),
        heightCm: Number(form.heightCm),
        bloodPressure: form.bloodPressure.trim(),
        medicalHistorySummary: form.medicalHistorySummary.trim(),
        medications: splitItems(form.medications),
        allergies: splitItems(form.allergies),
        menstrualCycle: {
          regular: form.regularCycle,
          lastPeriod: form.lastPeriod,
          cycleLength: Number(form.cycleLength),
        },
        pregnancies: Number(form.pregnancies),
        observations: form.observations.trim() || 'Perfil completado durante el onboarding.',
        profileCompleted: true,
      });

      showToast(t('toast.onboardingComplete'), 'warm');
      navigate('/my-health', { replace: true });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : t('onboarding.saveError'));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AuthLayout>
      <div className="onboarding-care-shell" data-patient-care="true">
      {isLoadingProfile ? (
        <p className="text-sm text-[var(--text-muted)]">{t('loading')}</p>
      ) : (
        <>
      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span>
            {t('onboarding.step')} {stepIndex + 1} {t('onboarding.of')} {STEP_IDS.length}
          </span>
          <span>{t(STEP_TITLE_KEYS[stepId])}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-muted)]">
          <div className="patient-care-fade-in h-full rounded-full bg-gradient-to-r from-rose-400 to-primary-500 transition-all" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">{t('patientCare.onboardingHint')}</p>
      </div>

      <PageErrorBanner error={error} />

      <Card padding="lg" className="onboarding-care-card patient-care-fade-in">
        {stepId === 'welcome' && (
          <div className="text-center">
            <div className="patient-soft-pop mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-[24px] bg-[var(--patient-icon-bg)] text-[var(--patient-heart)]">
              <Heart className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-bold text-[var(--text)]">{t('patientCare.onboardingWelcomeTitle')}</h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">{t('patientCare.onboardingWelcomeSub')}</p>
            <ul className="mt-6 space-y-3 text-left text-sm text-[var(--text-muted)]">
              <li className="rounded-xl border border-[var(--patient-border)] bg-[var(--patient-chip-bg)] px-4 py-3">• {t('onboarding.welcomeItem1')}</li>
              <li className="rounded-xl border border-[var(--patient-border)] bg-[var(--patient-chip-bg)] px-4 py-3">• {t('onboarding.welcomeItem2')}</li>
              <li className="rounded-xl border border-[var(--patient-border)] bg-[var(--patient-chip-bg)] px-4 py-3">• {t('onboarding.welcomeItem3')}</li>
            </ul>
          </div>
        )}

        {stepId === 'basics' && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--text)]">{t('onboarding.basicsTitle')}</h2>
            <Input label={t('form.fullName')} value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label={t('form.age')} type="number" min="0" value={form.age} onChange={(event) => setForm({ ...form, age: event.target.value })} />
              <Input label={t('form.bloodPressure')} value={form.bloodPressure} onChange={(event) => setForm({ ...form, bloodPressure: event.target.value })} placeholder="120/80 mmHg" />
              <Input label={t('form.weightKg')} type="number" min="0" step="0.1" value={form.weightKg} onChange={(event) => setForm({ ...form, weightKg: event.target.value })} />
              <Input label={t('form.heightCm')} type="number" min="0" step="0.1" value={form.heightCm} onChange={(event) => setForm({ ...form, heightCm: event.target.value })} />
            </div>
            {previewBmi && (
              <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-sm text-[var(--text-muted)]">
                {t('onboarding.estimatedBmi')}: <span className="font-medium text-[var(--text)]">{previewBmi}</span>
              </p>
            )}
          </div>
        )}

        {stepId === 'cycle' && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--text)]">{t('onboarding.cycleTitle')}</h2>
            <Input label={t('form.lastPeriod')} type="date" value={form.lastPeriod} onChange={(event) => setForm({ ...form, lastPeriod: event.target.value })} />
            <Input label={t('form.cycleLengthDays')} type="number" min="0" value={form.cycleLength} onChange={(event) => setForm({ ...form, cycleLength: event.target.value })} />
            <Input label={t('form.pregnancies')} type="number" min="0" value={form.pregnancies} onChange={(event) => setForm({ ...form, pregnancies: event.target.value })} />
            <label className="flex items-center gap-3 rounded-xl border border-[var(--border)] px-4 py-3 text-sm text-[var(--text)]">
              <input
                type="checkbox"
                checked={form.regularCycle}
                onChange={(event) => setForm({ ...form, regularCycle: event.target.checked })}
                className="h-4 w-4 rounded"
              />
              {t('form.regularCycle')}
            </label>
          </div>
        )}

        {stepId === 'history' && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--text)]">{t('onboarding.historyTitle')}</h2>
            <label>
              <span className="mb-1.5 block text-sm font-medium text-[var(--text-muted)]">{t('onboarding.medicalHistory')}</span>
              <textarea
                value={form.medicalHistorySummary}
                onChange={(event) => setForm({ ...form, medicalHistorySummary: event.target.value })}
                rows={4}
                className={fieldClass}
                placeholder={t('onboarding.medicalHistoryPlaceholder')}
              />
            </label>
            <Input label={t('onboarding.currentMedications')} value={form.medications} onChange={(event) => setForm({ ...form, medications: event.target.value })} placeholder={t('form.separatedByComma')} />
            <Input label={t('form.allergies')} value={form.allergies} onChange={(event) => setForm({ ...form, allergies: event.target.value })} placeholder={t('form.separatedByCommaF')} />
            <label>
              <span className="mb-1.5 block text-sm font-medium text-[var(--text-muted)]">{t('onboarding.additionalNotes')}</span>
              <textarea
                value={form.observations}
                onChange={(event) => setForm({ ...form, observations: event.target.value })}
                rows={3}
                className={fieldClass}
                placeholder={t('onboarding.additionalNotesPlaceholder')}
              />
            </label>
          </div>
        )}

        {stepId === 'review' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-lg font-semibold text-[var(--text)]">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              {t('onboarding.reviewTitle')}
            </div>
            <div className="space-y-2 rounded-xl border border-[var(--border)] p-4 text-sm">
              <p><span className="text-[var(--text-muted)]">{t('onboarding.review.name')}:</span> {form.fullName}</p>
              <p><span className="text-[var(--text-muted)]">{t('onboarding.review.age')}:</span> {form.age} {t('patients.years')}</p>
              <p><span className="text-[var(--text-muted)]">{t('onboarding.review.weightHeight')}:</span> {form.weightKg} kg · {form.heightCm} cm</p>
              <p><span className="text-[var(--text-muted)]">{t('onboarding.review.pressure')}:</span> {form.bloodPressure}</p>
              <p>
                <span className="text-[var(--text-muted)]">{t('onboarding.review.cycle')}:</span>{' '}
                {form.regularCycle ? t('wellness.menstrualRegular') : t('wellness.menstrualIrregular')} · {form.cycleLength} {t('wellness.days')}
              </p>
              <p><span className="text-[var(--text-muted)]">{t('onboarding.review.history')}:</span> {form.medicalHistorySummary}</p>
            </div>
            <p className="text-xs text-[var(--text-muted)]">{t('onboarding.reviewHint')}</p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-between gap-3">
          <Button type="button" variant="ghost" onClick={goBack} disabled={stepIndex === 0 || isSaving}>
            <ArrowLeft className="h-4 w-4" />
            {t('onboarding.back')}
          </Button>

          {stepId === 'review' ? (
            <Button type="button" isLoading={isSaving} onClick={() => void completeOnboarding()}>
              <Sparkles className="h-4 w-4" />
              {t('onboarding.activate')}
            </Button>
          ) : (
            <Button type="button" onClick={goNext}>
              {t('onboarding.next')}
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </Card>
        </>
      )}
      </div>
    </AuthLayout>
  );
}
