import { useCallback, useEffect, useState } from 'react';
import { Download, HeartPulse, MessageSquare, Save, ShieldCheck, Stethoscope } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatDate } from '@/lib/utils';
import { WellnessFormFields } from '@/components/wellness/WellnessFormFields';
import { WellnessPanel } from '@/components/wellness/WellnessPanel';
import { patientsService } from '@/services/patients.service';
import type {
  Patient,
  PatientRiskLevel,
  PatientSelfProfile,
  PatientStatus,
  PatientWellnessProfile,
} from '@/types';
import { DEFAULT_WELLNESS_PROFILE } from '@/types';

interface HealthFormState {
  fullName: string;
  age: string;
  weightKg: string;
  heightCm: string;
  bloodPressure: string;
  medicalHistorySummary: string;
  medications: string;
  allergies: string;
  regularCycle: boolean;
  lastPeriod: string;
  cycleLength: string;
  pregnancies: string;
  observations: string;
  wellness: PatientWellnessProfile;
}

const fieldClass =
  'w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5 text-sm text-[var(--text)] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20';

function splitItems(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function riskLabel(level: PatientRiskLevel): string {
  return { low: 'Bajo', medium: 'Moderado', high: 'Alto' }[level];
}

function statusLabel(status: PatientStatus): string {
  return { stable: 'Estable', monitoring: 'En monitoreo', attention: 'Requiere atención' }[status];
}

function riskVariant(level: PatientRiskLevel) {
  return { low: 'success' as const, medium: 'warning' as const, high: 'danger' as const }[level];
}

function statusVariant(status: PatientStatus) {
  return { stable: 'success' as const, monitoring: 'info' as const, attention: 'warning' as const }[status];
}

function historyCategoryLabel(category: Patient['history'][number]['category']): string {
  return {
    consulta: 'Consulta',
    laboratorio: 'Laboratorio',
    tratamiento: 'Tratamiento',
    observacion: 'Observación',
  }[category];
}

function patientToForm(patient: Patient): HealthFormState {
  return {
    fullName: patient.fullName,
    age: String(patient.age),
    weightKg: String(patient.weightKg),
    heightCm: String(patient.heightCm),
    bloodPressure: patient.bloodPressure,
    medicalHistorySummary: patient.medicalHistorySummary,
    medications: patient.medications.join(', '),
    allergies: patient.allergies.join(', '),
    regularCycle: patient.menstrualCycle.regular,
    lastPeriod: patient.menstrualCycle.lastPeriod,
    cycleLength: String(patient.menstrualCycle.cycleLength),
    pregnancies: String(patient.pregnancies),
    observations: patient.observations,
    wellness: patient.wellnessProfile ?? DEFAULT_WELLNESS_PROFILE,
  };
}

export function MyHealthPage() {
  const [patient, setPatient] = useState<PatientSelfProfile | null>(null);
  const [form, setForm] = useState<HealthFormState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isConsentSaving, setIsConsentSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const profile = await patientsService.getMyProfile();
      setPatient(profile);
      setForm(patientToForm(profile));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'No fue posible cargar tu perfil clínico.');
      setPatient(null);
      setForm(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form) {
      return;
    }

    setIsSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const updated = await patientsService.updateMyProfile({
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
        observations: form.observations.trim(),
        wellnessProfile: form.wellness,
      });

      setPatient(updated);
      setForm(patientToForm(updated));
      setSuccess('Tu perfil clínico se actualizó correctamente.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'No fue posible guardar los cambios.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAcceptConsent() {
    setIsConsentSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const updated = await patientsService.updateMyConsent(true);
      setPatient(updated);
      setSuccess('Consentimiento de datos de salud registrado correctamente.');
    } catch (consentError) {
      setError(consentError instanceof Error ? consentError.message : 'No fue posible registrar el consentimiento.');
    } finally {
      setIsConsentSaving(false);
    }
  }

  async function handleExport(format: 'json' | 'pdf' | 'xlsx') {
    setIsExporting(true);
    setError(null);

    try {
      await patientsService.downloadMyRecordExport(format);
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : 'No fue posible exportar tu expediente.');
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <AppLayout>
      <PageErrorBanner error={error} onRetry={() => void loadProfile()} />

      {success && (
        <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      ) : patient && form ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Card padding="lg">
            <CardHeader
              title="Perfil clínico"
              subtitle="Actualiza tus datos de salud. Los indicadores de riesgo los recalcula el sistema."
            />
            <form className="grid grid-cols-1 gap-4 md:grid-cols-2" onSubmit={(event) => void handleSave(event)}>
              <Input
                label="Nombre completo"
                value={form.fullName}
                onChange={(event) => setForm({ ...form, fullName: event.target.value })}
                required
              />
              <Input
                label="Edad"
                type="number"
                min="0"
                value={form.age}
                onChange={(event) => setForm({ ...form, age: event.target.value })}
                required
              />
              <Input
                label="Peso (kg)"
                type="number"
                min="0"
                step="0.1"
                value={form.weightKg}
                onChange={(event) => setForm({ ...form, weightKg: event.target.value })}
                required
              />
              <Input
                label="Altura (cm)"
                type="number"
                min="0"
                step="0.1"
                value={form.heightCm}
                onChange={(event) => setForm({ ...form, heightCm: event.target.value })}
                required
              />
              <Input
                label="Presión arterial"
                value={form.bloodPressure}
                onChange={(event) => setForm({ ...form, bloodPressure: event.target.value })}
                placeholder="118/76 mmHg"
                required
              />
              <Input
                label="Última menstruación"
                type="date"
                value={form.lastPeriod}
                onChange={(event) => setForm({ ...form, lastPeriod: event.target.value })}
              />
              <Input
                label="Ciclo menstrual (días)"
                type="number"
                min="0"
                value={form.cycleLength}
                onChange={(event) => setForm({ ...form, cycleLength: event.target.value })}
                required
              />
              <Input
                label="Embarazos"
                type="number"
                min="0"
                value={form.pregnancies}
                onChange={(event) => setForm({ ...form, pregnancies: event.target.value })}
                required
              />
              <label className="flex items-center gap-3 rounded-xl border border-[var(--border)] px-4 py-3 text-sm text-[var(--text)] md:col-span-2">
                <input
                  type="checkbox"
                  checked={form.regularCycle}
                  onChange={(event) => setForm({ ...form, regularCycle: event.target.checked })}
                  className="h-4 w-4 rounded"
                />
                Ciclo menstrual regular
              </label>
              <label className="md:col-span-2">
                <span className="mb-1.5 block text-sm font-medium text-[var(--text-muted)]">Antecedentes médicos</span>
                <textarea
                  value={form.medicalHistorySummary}
                  onChange={(event) => setForm({ ...form, medicalHistorySummary: event.target.value })}
                  rows={3}
                  className={fieldClass}
                  required
                />
              </label>
              <Input
                label="Medicamentos"
                className="md:col-span-2"
                value={form.medications}
                onChange={(event) => setForm({ ...form, medications: event.target.value })}
                placeholder="Separados por coma"
              />
              <Input
                label="Alergias"
                className="md:col-span-2"
                value={form.allergies}
                onChange={(event) => setForm({ ...form, allergies: event.target.value })}
                placeholder="Separadas por coma"
              />
              <label className="md:col-span-2">
                <span className="mb-1.5 block text-sm font-medium text-[var(--text-muted)]">Observaciones</span>
                <textarea
                  value={form.observations}
                  onChange={(event) => setForm({ ...form, observations: event.target.value })}
                  rows={3}
                  className={fieldClass}
                />
              </label>
              <WellnessFormFields
                value={form.wellness}
                onChange={(wellness) => setForm({ ...form, wellness })}
              />
              <div className="md:col-span-2">
                <Button type="submit" isLoading={isSaving}>
                  <Save className="h-4 w-4" />
                  Guardar perfil
                </Button>
              </div>
            </form>
          </Card>

          <div className="space-y-4">
            <Card padding="lg">
              <CardHeader title="Equipo médico" subtitle="Profesional responsable de tu expediente" />
              {patient.careTeam ? (
                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-3 rounded-xl border border-[var(--border)] px-3 py-3">
                    <span className="rounded-xl bg-primary-50 p-2 text-primary-600">
                      <Stethoscope className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="font-medium text-[var(--text)]">{patient.careTeam.name}</p>
                      <p className="text-[var(--text-muted)]">{patient.careTeam.roleLabel}</p>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">{patient.careTeam.email}</p>
                    </div>
                  </div>
                  <Link
                    to="/messages"
                    className="inline-flex items-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-700"
                  >
                    <MessageSquare className="h-4 w-4" />
                    Enviar mensaje
                  </Link>
                </div>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">
                  Tu expediente aún no está vinculado a un médico. Puedes completar tu perfil y contactar al equipo por mensajes.
                </p>
              )}
            </Card>

            <Card padding="lg">
              <CardHeader title="Consentimiento de datos" subtitle="Privacidad de tu información de salud" />
              <div className="space-y-3 text-sm">
                <p className="text-[var(--text-muted)]">
                  Autorizo el tratamiento de mis datos clínicos en GemelaAI para seguimiento médico, análisis IA y
                  comunicación con mi equipo de salud. Versión {patient.healthDataConsentVersion}.
                </p>
                {patient.healthDataConsent ? (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-emerald-700">
                    <div className="flex items-center gap-2 font-medium">
                      <ShieldCheck className="h-4 w-4" />
                      Consentimiento aceptado
                    </div>
                    {patient.healthDataConsentAt ? (
                      <p className="mt-1 text-xs">
                        Registrado el {formatDate(patient.healthDataConsentAt)}
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <Button type="button" onClick={() => void handleAcceptConsent()} isLoading={isConsentSaving}>
                    <ShieldCheck className="h-4 w-4" />
                    Aceptar consentimiento
                  </Button>
                )}
              </div>
            </Card>

            <Card padding="lg">
              <CardHeader title="Exportar expediente" subtitle="Descarga completa de tu ficha clínica" />
              <p className="mb-4 text-sm text-[var(--text-muted)]">
                Incluye perfil, historial, equipo médico y resumen de reportes IA.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={!patient.healthDataConsent || isExporting}
                  onClick={() => void handleExport('pdf')}
                >
                  <Download className="h-4 w-4" />
                  PDF
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={!patient.healthDataConsent || isExporting}
                  onClick={() => void handleExport('xlsx')}
                >
                  <Download className="h-4 w-4" />
                  Excel
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={!patient.healthDataConsent || isExporting}
                  onClick={() => void handleExport('json')}
                >
                  <Download className="h-4 w-4" />
                  JSON
                </Button>
              </div>
              {!patient.healthDataConsent ? (
                <p className="mt-3 text-xs text-amber-600">
                  Debes aceptar el consentimiento para exportar tu expediente.
                </p>
              ) : null}
            </Card>

            <WellnessPanel profile={patient.wellnessProfile ?? DEFAULT_WELLNESS_PROFILE} menstrualCycle={patient.menstrualCycle} />

            <Card padding="lg">
              <CardHeader title="Indicadores" />
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between rounded-xl border border-[var(--border)] px-3 py-2">
                  <span className="text-[var(--text-muted)]">IMC</span>
                  <span className="font-medium text-[var(--text)]">{patient.bmi.toFixed(1)}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[var(--border)] px-3 py-2">
                  <span className="text-[var(--text-muted)]">Riesgo</span>
                  <Badge variant={riskVariant(patient.riskLevel)}>{riskLabel(patient.riskLevel)}</Badge>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[var(--border)] px-3 py-2">
                  <span className="text-[var(--text-muted)]">Estado</span>
                  <Badge variant={statusVariant(patient.status)}>{statusLabel(patient.status)}</Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  Última actualización: {formatDate(patient.updatedAt)}
                </p>
              </div>
            </Card>

            <Card padding="lg">
              <CardHeader title="Historial médico" subtitle="Registrado por tu equipo médico" />
              <div className="space-y-2">
                {patient.history.length ? (
                  patient.history.map((entry) => (
                    <div key={entry.id} className="rounded-xl border border-[var(--border)] px-3 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-[var(--text)]">{entry.title}</p>
                        <Badge variant="info">{historyCategoryLabel(entry.category)}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">{formatDate(entry.date)}</p>
                      <p className="mt-1 text-sm text-[var(--text-muted)]">{entry.notes}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-[var(--text-muted)]">Aún no hay entradas en tu historial.</p>
                )}
              </div>
            </Card>
          </div>
        </div>
      ) : (
        <Card padding="lg">
          <div className="flex flex-col items-center py-10 text-center text-[var(--text-muted)]">
            <HeartPulse className="mb-3 h-10 w-10 text-primary-500" />
            <p className="text-sm">No tienes una ficha clínica vinculada todavía.</p>
            <p className="mt-1 text-xs">Tu médico puede vincular tu cuenta o puedes completar el registro.</p>
          </div>
        </Card>
      )}
    </AppLayout>
  );
}
