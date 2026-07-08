import { useCallback, useEffect, useState } from 'react';
import { Download, HeartPulse, MessageSquare, Pencil, ShieldCheck, Stethoscope } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
import { SegmentTabs } from '@/components/ui/SegmentTabs';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatDate } from '@/lib/utils';
import { WellnessFormFields } from '@/components/wellness/WellnessFormFields';
import { WellnessHistorySection } from '@/components/wellness/WellnessHistorySection';
import { WellnessPanel } from '@/components/wellness/WellnessPanel';
import { PatientCareCard } from '@/components/patient/PatientCareCard';
import { PatientCareLayout } from '@/components/patient/PatientCareLayout';
import { showToast } from '@/stores/toast.store';
import { useI18n } from '@/hooks/useI18n';
import { usePageHeader } from '@/hooks/usePageHeader';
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

function riskVariant(level: PatientRiskLevel) {
  return { low: 'success' as const, medium: 'warning' as const, high: 'danger' as const }[level];
}

function statusVariant(status: PatientStatus) {
  return { stable: 'success' as const, monitoring: 'info' as const, attention: 'warning' as const }[status];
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
  const { t } = useI18n();
  const [patient, setPatient] = useState<PatientSelfProfile | null>(null);
  const [form, setForm] = useState<HealthFormState | null>(null);
  const [activeTab, setActiveTab] = useState<'summary' | 'wellness' | 'history' | 'record'>('summary');

  usePageHeader({ title: t('page.myHealth') });
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isConsentSaving, setIsConsentSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setError(null);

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

  function openProfileModal() {
    if (patient) {
      setForm(patientToForm(patient));
    }
    setShowProfileModal(true);
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form) {
      return;
    }

    setIsSaving(true);
    setError(null);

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
      showToast(t('toast.profileSaved'), 'warm');
      setShowProfileModal(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'No fue posible guardar los cambios.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAcceptConsent() {
    setIsConsentSaving(true);
    setError(null);

    try {
      const updated = await patientsService.updateMyConsent(true);
      setPatient(updated);
      showToast(t('toast.consentSaved'), 'success');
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
      showToast(t('toast.exportReady'), 'info');
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : 'No fue posible exportar tu expediente.');
    } finally {
      setIsExporting(false);
    }
  }

  const historyCategoryLabel = (category: Patient['history'][number]['category']) => t(`history.${category}`);

  return (
    <PatientCareLayout
      hero={{
        subtitle: t('patientCare.myHealthSubtitle'),
        careMessage: t('patientCare.myHealthCare'),
      }}
    >
      <PatientCareCard
        title={t('patientCare.myHealthSupportTitle')}
        description={t('patientCare.myHealthSupportDesc')}
        icon={HeartPulse}
        tone="calm"
      />

      <PageErrorBanner error={error} onRetry={() => void loadProfile()} />

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      ) : patient && form ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SegmentTabs
              tabs={[
                { id: 'summary', label: t('health.summary') },
                { id: 'wellness', label: t('health.wellness') },
                { id: 'history', label: t('health.history') },
                { id: 'record', label: t('health.record') },
              ]}
              activeId={activeTab}
              onChange={(id) => setActiveTab(id as typeof activeTab)}
            />
            <Button size="sm" onClick={openProfileModal}>
              <Pencil className="h-4 w-4" />
              {t('health.editProfile')}
            </Button>
          </div>

          {activeTab === 'summary' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <WellnessPanel profile={patient.wellnessProfile ?? DEFAULT_WELLNESS_PROFILE} menstrualCycle={patient.menstrualCycle} />
              <Card padding="lg">
                <CardHeader title={t('health.indicators')} />
                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between rounded-xl border border-[var(--border)] px-3 py-2">
                    <span className="text-[var(--text-muted)]">{t('health.bmi')}</span>
                    <span className="font-medium text-[var(--text)]">{patient.bmi.toFixed(1)}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-[var(--border)] px-3 py-2">
                    <span className="text-[var(--text-muted)]">{t('health.risk')}</span>
                    <Badge variant={riskVariant(patient.riskLevel)}>{t(`risk.${patient.riskLevel}`)}</Badge>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-[var(--border)] px-3 py-2">
                    <span className="text-[var(--text-muted)]">{t('health.status')}</span>
                    <Badge variant={statusVariant(patient.status)}>{t(`patientStatus.${patient.status}`)}</Badge>
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">
                    {t('health.lastUpdate')}: {formatDate(patient.updatedAt)}
                  </p>
                </div>
              </Card>
              <Card padding="lg" className="lg:col-span-2">
                <CardHeader title={t('health.careTeam')} subtitle={t('health.careTeamSub')} />
                {patient.careTeam ? (
                  <div className="space-y-3 text-sm">
                    <div className="flex items-start gap-3 rounded-xl border border-[var(--border)] px-3 py-3">
                      <span className="rounded-xl bg-primary-50 p-2 text-primary-600 dark:bg-primary-500/15 dark:text-primary-300">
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
                      className="inline-flex items-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-700 dark:text-primary-300 dark:hover:text-primary-200"
                    >
                      <MessageSquare className="h-4 w-4" />
                      {t('health.sendMessage')}
                    </Link>
                  </div>
                ) : patient.careLinkStatus === 'pending' ? (
                  <p className="text-sm text-[var(--text-muted)]">{t('health.pendingCareTeam')}</p>
                ) : (
                  <p className="text-sm text-[var(--text-muted)]">{t('health.noCareTeam')}</p>
                )}
              </Card>
            </div>
          )}

          {activeTab === 'wellness' && (
            <WellnessHistorySection defaultProfile={patient.wellnessProfile ?? DEFAULT_WELLNESS_PROFILE} />
          )}

          {activeTab === 'history' && (
            <Card padding="lg">
              <CardHeader title={t('health.history')} subtitle={t('health.historySub')} />
              <div className="max-h-[min(60vh,520px)] space-y-2 overflow-y-auto pr-1">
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
                  <p className="text-sm text-[var(--text-muted)]">{t('health.noHistory')}</p>
                )}
              </div>
            </Card>
          )}

          {activeTab === 'record' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card padding="lg">
                <CardHeader title={t('health.consent')} subtitle={t('health.consentSub')} />
                <div className="space-y-3 text-sm">
                  <p className="text-[var(--text-muted)]">
                    {t('health.consentText')} {patient.healthDataConsentVersion}.
                  </p>
                  {patient.healthDataConsent ? (
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-emerald-700 dark:text-emerald-300">
                      <div className="flex items-center gap-2 font-medium">
                        <ShieldCheck className="h-4 w-4" />
                        {t('health.consentAccepted')}
                      </div>
                      {patient.healthDataConsentAt ? (
                        <p className="mt-1 text-xs">{formatDate(patient.healthDataConsentAt)}</p>
                      ) : null}
                    </div>
                  ) : (
                    <Button type="button" onClick={() => void handleAcceptConsent()} isLoading={isConsentSaving}>
                      <ShieldCheck className="h-4 w-4" />
                      {t('health.acceptConsent')}
                    </Button>
                  )}
                </div>
              </Card>

              <Card padding="lg">
                <CardHeader title={t('health.export')} subtitle={t('health.exportSub')} />
                <p className="mb-4 text-sm text-[var(--text-muted)]">{t('health.exportHint')}</p>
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
                  <p className="mt-3 text-xs text-amber-600 dark:text-amber-300">{t('health.exportConsentRequired')}</p>
                ) : null}
              </Card>
            </div>
          )}
        </div>
      ) : (
        <Card padding="lg">
          <div className="flex flex-col items-center py-10 text-center text-[var(--text-muted)]">
            <HeartPulse className="mb-3 h-10 w-10 text-primary-500" />
            <p className="text-sm">{t('health.noRecord')}</p>
            <p className="mt-1 text-xs">{t('health.noRecordSub')}</p>
          </div>
        </Card>
      )}

      <Modal
        open={showProfileModal}
        title={t('health.editProfile')}
        onClose={() => setShowProfileModal(false)}
        className="max-w-3xl"
      >
        {form && (
          <>
            <form id="health-profile-form" className="grid grid-cols-1 gap-4 md:grid-cols-2" onSubmit={(event) => void handleSave(event)}>
              <Input label={t('form.fullName')} value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} required />
              <Input label={t('form.age')} type="number" min="0" value={form.age} onChange={(event) => setForm({ ...form, age: event.target.value })} required />
              <Input label={t('form.weightKg')} type="number" min="0" step="0.1" value={form.weightKg} onChange={(event) => setForm({ ...form, weightKg: event.target.value })} required />
              <Input label={t('form.heightCm')} type="number" min="0" step="0.1" value={form.heightCm} onChange={(event) => setForm({ ...form, heightCm: event.target.value })} required />
              <Input label={t('form.bloodPressure')} value={form.bloodPressure} onChange={(event) => setForm({ ...form, bloodPressure: event.target.value })} placeholder="118/76 mmHg" required />
              <Input label={t('form.lastPeriod')} type="date" value={form.lastPeriod} onChange={(event) => setForm({ ...form, lastPeriod: event.target.value })} />
              <Input label={t('form.cycleLength')} type="number" min="0" value={form.cycleLength} onChange={(event) => setForm({ ...form, cycleLength: event.target.value })} required />
              <Input label={t('form.pregnancies')} type="number" min="0" value={form.pregnancies} onChange={(event) => setForm({ ...form, pregnancies: event.target.value })} required />
              <label className="flex items-center gap-3 rounded-xl border border-[var(--border)] px-4 py-3 text-sm text-[var(--text)] md:col-span-2">
                <input type="checkbox" checked={form.regularCycle} onChange={(event) => setForm({ ...form, regularCycle: event.target.checked })} className="h-4 w-4 rounded" />
                {t('health.regularCycle')}
              </label>
              <label className="md:col-span-2">
                <span className="mb-1.5 block text-sm font-medium text-[var(--text-muted)]">{t('form.medicalHistorySummary')}</span>
                <textarea value={form.medicalHistorySummary} onChange={(event) => setForm({ ...form, medicalHistorySummary: event.target.value })} rows={3} className={fieldClass} required />
              </label>
              <Input label={t('form.medications')} className="md:col-span-2" value={form.medications} onChange={(event) => setForm({ ...form, medications: event.target.value })} placeholder={t('form.separatedByComma')} />
              <Input label={t('form.allergies')} className="md:col-span-2" value={form.allergies} onChange={(event) => setForm({ ...form, allergies: event.target.value })} placeholder={t('form.separatedByCommaF')} />
              <label className="md:col-span-2">
                <span className="mb-1.5 block text-sm font-medium text-[var(--text-muted)]">{t('form.observations')}</span>
                <textarea value={form.observations} onChange={(event) => setForm({ ...form, observations: event.target.value })} rows={3} className={fieldClass} />
              </label>
              <WellnessFormFields value={form.wellness} onChange={(wellness) => setForm({ ...form, wellness })} />
            </form>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setShowProfileModal(false)}>{t('cancel')}</Button>
              <Button type="submit" form="health-profile-form" isLoading={isSaving}>
                {t('health.saveProfile')}
              </Button>
            </div>
          </>
        )}
      </Modal>
    </PatientCareLayout>
  );
}
