import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, HeartPulse, Sparkles } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
import { patientsService } from '@/services/patients.service';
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

const fieldClass =
  'w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5 text-sm text-[var(--text)] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20';

const STEPS = [
  { id: 'welcome', title: 'Bienvenida' },
  { id: 'basics', title: 'Datos básicos' },
  { id: 'cycle', title: 'Ciclo menstrual' },
  { id: 'history', title: 'Antecedentes' },
  { id: 'review', title: 'Confirmación' },
] as const;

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

export function OnboardingPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const [stepIndex, setStepIndex] = useState(0);
  const [form, setForm] = useState<OnboardingFormState>(() => emptyForm(user?.name ?? ''));
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const step = STEPS[stepIndex];
  const progress = ((stepIndex + 1) / STEPS.length) * 100;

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
    switch (step.id) {
      case 'welcome':
        return null;
      case 'basics':
        if (!form.fullName.trim()) return 'Indica tu nombre completo.';
        if (!form.age || Number(form.age) <= 0) return 'Indica tu edad.';
        if (!form.weightKg || Number(form.weightKg) <= 0) return 'Indica tu peso.';
        if (!form.heightCm || Number(form.heightCm) <= 0) return 'Indica tu altura.';
        if (!form.bloodPressure.trim()) return 'Indica tu presión arterial.';
        return null;
      case 'cycle':
        if (!form.lastPeriod) return 'Indica la fecha de tu última menstruación.';
        if (!form.cycleLength || Number(form.cycleLength) <= 0) return 'Indica la duración del ciclo.';
        if (form.pregnancies === '' || Number(form.pregnancies) < 0) return 'Indica el número de embarazos.';
        return null;
      case 'history':
        if (!form.medicalHistorySummary.trim()) return 'Describe brevemente tus antecedentes médicos.';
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
    setStepIndex((current) => Math.min(current + 1, STEPS.length - 1));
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

      navigate('/my-health', { replace: true });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'No fue posible guardar tu perfil.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AuthLayout>
      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span>
            Paso {stepIndex + 1} de {STEPS.length}
          </span>
          <span>{step.title}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-muted)]">
          <div className="h-full rounded-full bg-primary-500 transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <PageErrorBanner error={error} />

      <Card padding="lg">
        {step.id === 'welcome' && (
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-500/10 text-primary-500">
              <HeartPulse className="h-7 w-7" />
            </div>
            <h1 className="text-2xl font-bold text-[var(--text)]">Completa tu perfil de salud</h1>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              En unos minutos configurarás tu ficha clínica para activar tu gemela digital y tus reportes personalizados.
            </p>
            <ul className="mt-6 space-y-2 text-left text-sm text-[var(--text-muted)]">
              <li>• Datos básicos de salud</li>
              <li>• Ciclo menstrual</li>
              <li>• Antecedentes y alergias</li>
            </ul>
          </div>
        )}

        {step.id === 'basics' && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--text)]">Datos básicos</h2>
            <Input
              label="Nombre completo"
              value={form.fullName}
              onChange={(event) => setForm({ ...form, fullName: event.target.value })}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Edad" type="number" min="0" value={form.age} onChange={(event) => setForm({ ...form, age: event.target.value })} />
              <Input label="Presión arterial" value={form.bloodPressure} onChange={(event) => setForm({ ...form, bloodPressure: event.target.value })} placeholder="120/80 mmHg" />
              <Input label="Peso (kg)" type="number" min="0" step="0.1" value={form.weightKg} onChange={(event) => setForm({ ...form, weightKg: event.target.value })} />
              <Input label="Altura (cm)" type="number" min="0" step="0.1" value={form.heightCm} onChange={(event) => setForm({ ...form, heightCm: event.target.value })} />
            </div>
            {previewBmi && (
              <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-sm text-[var(--text-muted)]">
                IMC estimado: <span className="font-medium text-[var(--text)]">{previewBmi}</span>
              </p>
            )}
          </div>
        )}

        {step.id === 'cycle' && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--text)]">Ciclo menstrual</h2>
            <Input label="Última menstruación" type="date" value={form.lastPeriod} onChange={(event) => setForm({ ...form, lastPeriod: event.target.value })} />
            <Input label="Duración del ciclo (días)" type="number" min="0" value={form.cycleLength} onChange={(event) => setForm({ ...form, cycleLength: event.target.value })} />
            <Input label="Embarazos" type="number" min="0" value={form.pregnancies} onChange={(event) => setForm({ ...form, pregnancies: event.target.value })} />
            <label className="flex items-center gap-3 rounded-xl border border-[var(--border)] px-4 py-3 text-sm text-[var(--text)]">
              <input
                type="checkbox"
                checked={form.regularCycle}
                onChange={(event) => setForm({ ...form, regularCycle: event.target.checked })}
                className="h-4 w-4 rounded"
              />
              Ciclo menstrual regular
            </label>
          </div>
        )}

        {step.id === 'history' && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-[var(--text)]">Antecedentes y salud</h2>
            <label>
              <span className="mb-1.5 block text-sm font-medium text-[var(--text-muted)]">Antecedentes médicos</span>
              <textarea
                value={form.medicalHistorySummary}
                onChange={(event) => setForm({ ...form, medicalHistorySummary: event.target.value })}
                rows={4}
                className={fieldClass}
                placeholder="Cirugías, condiciones crónicas, antecedentes familiares..."
              />
            </label>
            <Input label="Medicamentos actuales" value={form.medications} onChange={(event) => setForm({ ...form, medications: event.target.value })} placeholder="Separados por coma" />
            <Input label="Alergias" value={form.allergies} onChange={(event) => setForm({ ...form, allergies: event.target.value })} placeholder="Separadas por coma" />
            <label>
              <span className="mb-1.5 block text-sm font-medium text-[var(--text-muted)]">Observaciones adicionales</span>
              <textarea
                value={form.observations}
                onChange={(event) => setForm({ ...form, observations: event.target.value })}
                rows={3}
                className={fieldClass}
                placeholder="Síntomas, hábitos o notas que quieras compartir con tu médico"
              />
            </label>
          </div>
        )}

        {step.id === 'review' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-lg font-semibold text-[var(--text)]">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              Revisa tu información
            </div>
            <div className="space-y-2 rounded-xl border border-[var(--border)] p-4 text-sm">
              <p><span className="text-[var(--text-muted)]">Nombre:</span> {form.fullName}</p>
              <p><span className="text-[var(--text-muted)]">Edad:</span> {form.age} años</p>
              <p><span className="text-[var(--text-muted)]">Peso / Altura:</span> {form.weightKg} kg · {form.heightCm} cm</p>
              <p><span className="text-[var(--text-muted)]">Presión:</span> {form.bloodPressure}</p>
              <p><span className="text-[var(--text-muted)]">Ciclo:</span> {form.regularCycle ? 'Regular' : 'Irregular'} · {form.cycleLength} días</p>
              <p><span className="text-[var(--text-muted)]">Antecedentes:</span> {form.medicalHistorySummary}</p>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Podrás actualizar estos datos después desde Mi salud.
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-between gap-3">
          <Button type="button" variant="ghost" onClick={goBack} disabled={stepIndex === 0 || isSaving}>
            <ArrowLeft className="h-4 w-4" />
            Atrás
          </Button>

          {step.id === 'review' ? (
            <Button type="button" isLoading={isSaving} onClick={() => void completeOnboarding()}>
              <Sparkles className="h-4 w-4" />
              Activar mi perfil
            </Button>
          ) : (
            <Button type="button" onClick={goNext}>
              Siguiente
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </Card>
    </AuthLayout>
  );
}
