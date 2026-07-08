import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { MoreHorizontal, Plus, Trash2, UserCheck, Users } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { DropdownDivider, DropdownItem, DropdownMenu } from '@/components/ui/DropdownMenu';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
import { SegmentTabs } from '@/components/ui/SegmentTabs';
import { Skeleton, StatCardSkeleton } from '@/components/ui/Skeleton';
import { formatDate } from '@/lib/utils';
import { WellnessFormFields } from '@/components/wellness/WellnessFormFields';
import { WellnessPanel } from '@/components/wellness/WellnessPanel';
import { useI18n } from '@/hooks/useI18n';
import { usePageHeader } from '@/hooks/usePageHeader';
import { PATIENTS_CHANGED_EVENT, isPatientsChangedStorageEvent, patientsService } from '@/services/patients.service';
import type { HistoryCategory, Patient, PatientRiskLevel, PatientStatus, PatientWellnessProfile } from '@/types';
import { DEFAULT_WELLNESS_PROFILE } from '@/types';

const PatientTwinExplorer = lazy(() =>
  import('@/components/digital-twin').then((m) => ({ default: m.PatientTwinExplorer })),
);
const WellnessHistorySection = lazy(() =>
  import('@/components/wellness/WellnessHistorySection').then((m) => ({ default: m.WellnessHistorySection })),
);

interface PatientFormState {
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
  contactEmail: string;
  wellness: PatientWellnessProfile;
}

interface HistoryFormState {
  date: string;
  category: HistoryCategory;
  title: string;
  notes: string;
}

const fieldClass =
  'w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5 text-sm text-[var(--text)] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20';

const emptyPatientForm = (): PatientFormState => ({
  fullName: '',
  age: '32',
  weightKg: '65',
  heightCm: '165',
  bloodPressure: '118/76 mmHg',
  medicalHistorySummary: '',
  medications: '',
  allergies: '',
  regularCycle: true,
  lastPeriod: '',
  cycleLength: '28',
  pregnancies: '0',
  observations: '',
  contactEmail: '',
  wellness: { ...DEFAULT_WELLNESS_PROFILE },
});

const emptyHistoryForm = (): HistoryFormState => ({
  date: new Date().toISOString().slice(0, 10),
  category: 'observacion',
  title: '',
  notes: '',
});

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

export function PatientsPage() {
  const { t } = useI18n();

  const riskLabel = (level: PatientRiskLevel) =>
    ({ low: t('risk.low'), medium: t('risk.medium'), high: t('risk.high') })[level];

  const statusLabel = (status: PatientStatus) =>
    ({
      stable: t('patientStatus.stable'),
      monitoring: t('patientStatus.monitoring'),
      attention: t('patientStatus.attention'),
    })[status];

  const historyCategoryLabel = (category: HistoryCategory) => t(`history.${category}`);

  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [patientForm, setPatientForm] = useState<PatientFormState>(emptyPatientForm);
  const [historyForm, setHistoryForm] = useState<HistoryFormState>(emptyHistoryForm);
  const [isSaving, setIsSaving] = useState(false);
  const [isHistorySaving, setIsHistorySaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [showPatientModal, setShowPatientModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [isNewPatient, setIsNewPatient] = useState(false);
  const [detailTab, setDetailTab] = useState<'overview' | 'twin' | 'wellness' | 'history'>('overview');
  const [listTab, setListTab] = useState<'active' | 'pending' | 'archived'>('active');
  const [menuOpen, setMenuOpen] = useState(false);
  const [isAccepting, setIsAccepting] = useState(false);

  const filteredPatients = useMemo(() => {
    return patients.filter((patient) => {
      const status = patient.careLinkStatus ?? 'active';

      if (listTab === 'pending') {
        return status === 'pending';
      }

      if (listTab === 'archived') {
        return status === 'archived';
      }

      return status === 'active';
    });
  }, [listTab, patients]);

  usePageHeader({ title: t('page.patients') });

  const loadPatients = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    setError(null);

    try {
      const data = await patientsService.listPatients();
      setPatients(data);
      setSelectedPatientId((current) => current || data[0]?.id || '');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t('patients.loadError'));
    } finally {
      if (showLoading) setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadPatients();

    const refresh = () => {
      void loadPatients(false);
    };

    window.addEventListener(PATIENTS_CHANGED_EVENT, refresh);

    const handleStorage = (event: StorageEvent) => {
      if (isPatientsChangedStorageEvent(event)) {
        refresh();
      }
    };

    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener(PATIENTS_CHANGED_EVENT, refresh);
      window.removeEventListener('storage', handleStorage);
    };
  }, [loadPatients]);

  const selectedPatient = useMemo(
    () => filteredPatients.find((patient) => patient.id === selectedPatientId) ?? patients.find((patient) => patient.id === selectedPatientId) ?? null,
    [filteredPatients, patients, selectedPatientId],
  );

  const metrics = useMemo(() => {
    const activePatients = patients.filter((patient) => (patient.careLinkStatus ?? 'active') === 'active');
    const total = activePatients.length;
    const highRisk = activePatients.filter((patient) => patient.riskLevel === 'high').length;
    const historyEntries = activePatients.reduce((count, patient) => count + patient.history.length, 0);
    const avgBmi = total === 0 ? 0 : activePatients.reduce((sum, patient) => sum + patient.bmi, 0) / total;

    return { total, highRisk, historyEntries, avgBmi };
  }, [patients]);

  function openNewPatientModal() {
    setIsNewPatient(true);
    setPatientForm(emptyPatientForm());
    setShowPatientModal(true);
  }

  function openEditPatientModal() {
    if (!selectedPatient) return;
    setIsNewPatient(false);
    setPatientForm({
      fullName: selectedPatient.fullName,
      age: String(selectedPatient.age),
      weightKg: String(selectedPatient.weightKg),
      heightCm: String(selectedPatient.heightCm),
      bloodPressure: selectedPatient.bloodPressure,
      medicalHistorySummary: selectedPatient.medicalHistorySummary,
      medications: selectedPatient.medications.join(', '),
      allergies: selectedPatient.allergies.join(', '),
      regularCycle: selectedPatient.menstrualCycle.regular,
      lastPeriod: selectedPatient.menstrualCycle.lastPeriod,
      cycleLength: String(selectedPatient.menstrualCycle.cycleLength),
      pregnancies: String(selectedPatient.pregnancies),
      observations: selectedPatient.observations,
      contactEmail: selectedPatient.contactEmail ?? '',
      wellness: selectedPatient.wellnessProfile ?? { ...DEFAULT_WELLNESS_PROFILE },
    });
    setShowPatientModal(true);
  }

  function openHistoryModal() {
    setHistoryForm(emptyHistoryForm());
    setShowHistoryModal(true);
  }

  async function handleSavePatient(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setActionError(null);

    const patientId = isNewPatient ? undefined : selectedPatient?.id;

    try {
      const savedPatient = await patientsService.savePatient(
        {
          fullName: patientForm.fullName.trim(),
          age: Number(patientForm.age),
          weightKg: Number(patientForm.weightKg),
          heightCm: Number(patientForm.heightCm),
          bloodPressure: patientForm.bloodPressure.trim(),
          medicalHistorySummary: patientForm.medicalHistorySummary.trim(),
          medications: splitItems(patientForm.medications),
          allergies: splitItems(patientForm.allergies),
          menstrualCycle: {
            regular: patientForm.regularCycle,
            lastPeriod: patientForm.lastPeriod,
            cycleLength: Number(patientForm.cycleLength),
          },
          pregnancies: Number(patientForm.pregnancies),
          observations: patientForm.observations.trim(),
          contactEmail: patientForm.contactEmail.trim() || undefined,
          wellnessProfile: patientForm.wellness,
        },
        patientId,
      );

      await loadPatients(false);
      setSelectedPatientId(savedPatient.id);
      setShowPatientModal(false);
    } catch (saveError) {
      setActionError(saveError instanceof Error ? saveError.message : t('patients.saveError'));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeletePatient() {
    if (!selectedPatient || isNewPatient) return;

    setActionError(null);

    try {
      await patientsService.deletePatient(selectedPatient.id);
      const remainingPatients = await patientsService.listPatients();
      setPatients(remainingPatients);
      setSelectedPatientId(remainingPatients[0]?.id ?? '');
      setPatientForm(emptyPatientForm());
      setShowPatientModal(false);
    } catch (deleteError) {
      setActionError(deleteError instanceof Error ? deleteError.message : t('patients.deleteError'));
    }
  }

  async function handleAddHistory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedPatient) return;

    setIsHistorySaving(true);
    setActionError(null);

    try {
      await patientsService.addHistoryEntry(selectedPatient.id, historyForm);
      await loadPatients(false);
      setHistoryForm(emptyHistoryForm());
      setShowHistoryModal(false);
    } catch (historyError) {
      setActionError(historyError instanceof Error ? historyError.message : t('patients.historyError'));
    } finally {
      setIsHistorySaving(false);
    }
  }

  async function handleAcceptPatient() {
    if (!selectedPatient) return;

    setIsAccepting(true);
    setActionError(null);

    try {
      const accepted = await patientsService.acceptPatient(selectedPatient.id);
      await loadPatients(false);
      setSelectedPatientId(accepted.id);
      setListTab('active');
    } catch (acceptError) {
      setActionError(acceptError instanceof Error ? acceptError.message : t('patients.acceptError'));
    } finally {
      setIsAccepting(false);
    }
  }

  async function handleArchivePatient() {
    if (!selectedPatient) return;

    setActionError(null);

    try {
      await patientsService.archivePatient(selectedPatient.id);
      await loadPatients(false);
      setSelectedPatientId('');
    } catch (archiveError) {
      setActionError(archiveError instanceof Error ? archiveError.message : t('patients.archiveError'));
    }
  }

  async function handleRestorePatient() {
    if (!selectedPatient) return;

    setActionError(null);

    try {
      const restored = await patientsService.restorePatient(selectedPatient.id);
      await loadPatients(false);
      setSelectedPatientId(restored.id);
      setListTab('active');
    } catch (restoreError) {
      setActionError(restoreError instanceof Error ? restoreError.message : t('patients.restoreError'));
    }
  }

  return (
    <>
      <PageErrorBanner error={error ?? actionError} onRetry={() => void loadPatients()} />

      <div className="mb-4 flex flex-wrap gap-2">
        <Button size="sm" onClick={openNewPatientModal}>
          <Plus className="h-4 w-4" />
          {t('patients.newPatient')}
        </Button>
        {selectedPatient && (
          <>
            <Button size="sm" variant="secondary" onClick={openEditPatientModal}>
              {t('patients.editPatient')}
            </Button>
            <Button size="sm" variant="outline" onClick={openHistoryModal}>
              {t('patients.registerHistory')}
            </Button>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isLoading ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[var(--text-muted)]">{t('dashboard.patients')}</p>
                  <p className="mt-1 text-2xl font-semibold text-[var(--text)]">{metrics.total}</p>
                </div>
                <Users className="h-5 w-5 text-primary-500" />
              </div>
            </Card>
            <Card>
              <div>
                <p className="text-sm text-[var(--text-muted)]">{t('patients.avgBmi')}</p>
                <p className="mt-1 text-2xl font-semibold text-[var(--text)]">{metrics.avgBmi.toFixed(1)}</p>
              </div>
            </Card>
            <Card>
              <div>
                <p className="text-sm text-[var(--text-muted)]">{t('patients.histories')}</p>
                <p className="mt-1 text-2xl font-semibold text-[var(--text)]">{metrics.historyEntries}</p>
              </div>
            </Card>
            <Card>
              <div>
                <p className="text-sm text-[var(--text-muted)]">{t('patients.highRisk')}</p>
                <p className="mt-1 text-2xl font-semibold text-[var(--text)]">{metrics.highRisk}</p>
              </div>
            </Card>
          </>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <Card padding="lg" className="h-fit">
          <CardHeader title={t('patients.registry')} subtitle={t('patients.registrySub')} />
          <SegmentTabs
            className="mb-4"
            tabs={[
              { id: 'active', label: t('patients.activeList') },
              { id: 'pending', label: t('patients.pendingList') },
              { id: 'archived', label: t('patients.archivedList') },
            ]}
            activeId={listTab}
            onChange={(id) => {
              setListTab(id as typeof listTab);
              setSelectedPatientId('');
            }}
          />
          <div className="space-y-3">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-24 w-full rounded-2xl" />
              ))
            ) : filteredPatients.length ? (
              filteredPatients.map((patient) => (
                <button
                  key={patient.id}
                  type="button"
                  onClick={() => setSelectedPatientId(patient.id)}
                  className={`w-full rounded-2xl border px-4 py-3 text-left transition-colors ${
                    selectedPatient?.id === patient.id
                      ? 'border-primary-500/50 bg-primary-500/10'
                      : 'border-[var(--border)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-[var(--text)]">{patient.fullName}</p>
                      <p className="mt-0.5 text-sm text-[var(--text-muted)]">
                        {patient.age} {t('patients.years')} · {t('patients.bmiLabel')} {patient.bmi.toFixed(1)}
                      </p>
                    </div>
                    <Badge variant={riskVariant(patient.riskLevel)}>{riskLabel(patient.riskLevel)}</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Badge variant={statusVariant(patient.status)}>{statusLabel(patient.status)}</Badge>
                    {(patient.careLinkStatus ?? 'active') === 'pending' && (
                      <Badge variant="warning">{t('patients.pendingBadge')}</Badge>
                    )}
                    <Badge variant="neutral">{formatDate(patient.updatedAt)}</Badge>
                  </div>
                </button>
              ))
            ) : (
              <p className="text-sm text-[var(--text-muted)]">
                {listTab === 'pending' ? t('patients.noPending') : listTab === 'archived' ? t('patients.noArchived') : t('patients.noPatients')}
              </p>
            )}
          </div>
        </Card>

        {selectedPatient ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-[var(--text)]">{selectedPatient.fullName}</h2>
                <p className="text-sm text-[var(--text-muted)]">{selectedPatient.contactEmail ?? t('patients.noEmail')}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(selectedPatient.careLinkStatus ?? 'active') === 'pending' && (
                  <Button size="sm" onClick={() => void handleAcceptPatient()} isLoading={isAccepting}>
                    <UserCheck className="h-4 w-4" />
                    {t('patients.acceptPatient')}
                  </Button>
                )}
                {(selectedPatient.careLinkStatus ?? 'active') === 'active' && (
                  <Button size="sm" variant="outline" onClick={() => void handleArchivePatient()}>
                    {t('patients.removePatient')}
                  </Button>
                )}
                {(selectedPatient.careLinkStatus ?? 'active') === 'archived' && (
                  <Button size="sm" variant="secondary" onClick={() => void handleRestorePatient()}>
                    {t('patients.restorePatient')}
                  </Button>
                )}
                <DropdownMenu
                  open={menuOpen}
                  onClose={() => setMenuOpen(false)}
                  trigger={
                    <Button size="sm" variant="outline" onClick={() => setMenuOpen((current) => !current)}>
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  }
                >
                  <DropdownItem onClick={openEditPatientModal}>{t('patients.editPatient')}</DropdownItem>
                  <DropdownItem onClick={openHistoryModal}>{t('patients.registerHistory')}</DropdownItem>
                  <DropdownDivider />
                  <DropdownItem destructive onClick={() => void handleDeletePatient()}>
                    {t('patients.deletePatient')}
                  </DropdownItem>
                </DropdownMenu>
              </div>
            </div>

            <SegmentTabs
              tabs={[
                { id: 'overview', label: t('tabs.overview') },
                { id: 'twin', label: t('tabs.twin') },
                { id: 'wellness', label: t('tabs.wellness') },
                { id: 'history', label: t('tabs.history') },
              ]}
              activeId={detailTab}
              onChange={(id) => setDetailTab(id as typeof detailTab)}
            />

            {detailTab === 'overview' && (
              <WellnessPanel
                profile={selectedPatient.wellnessProfile ?? DEFAULT_WELLNESS_PROFILE}
                menstrualCycle={selectedPatient.menstrualCycle}
              />
            )}

            {detailTab === 'twin' && (
              <Card padding="lg" className="overflow-hidden">
                <CardHeader title={t('patients.digitalTwin')} subtitle={t('patients.digitalTwinSub')} />
                <Suspense fallback={<Skeleton className="h-80 w-full rounded-2xl" />}>
                  <PatientTwinExplorer patient={selectedPatient} size="lg" embedded />
                </Suspense>
              </Card>
            )}

            {detailTab === 'wellness' && (
              <Suspense fallback={<Skeleton className="h-64 w-full rounded-2xl" />}>
                <WellnessHistorySection
                  patientId={selectedPatient.id}
                  readonly
                  defaultProfile={selectedPatient.wellnessProfile ?? DEFAULT_WELLNESS_PROFILE}
                />
              </Suspense>
            )}

            {detailTab === 'history' && (
              <Card padding="lg" className="overflow-hidden">
                <CardHeader title={t('patients.medicalHistory')} subtitle={t('patients.medicalHistorySub')} />
                <div className="max-h-[min(60vh,520px)] space-y-3 overflow-y-auto pr-1">
                  {selectedPatient.history.map((entry) => (
                    <div key={entry.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="info">{historyCategoryLabel(entry.category)}</Badge>
                        <span className="text-xs text-[var(--text-muted)]">{formatDate(entry.date)}</span>
                      </div>
                      <p className="mt-2 font-medium text-[var(--text)]">{entry.title}</p>
                      <p className="mt-1 text-sm text-[var(--text-muted)]">{entry.notes}</p>
                    </div>
                  ))}
                  {!selectedPatient.history.length && (
                    <p className="text-sm text-[var(--text-muted)]">{t('patients.noHistory')}</p>
                  )}
                </div>
              </Card>
            )}
          </div>
        ) : (
          <Card padding="lg">
            <CardHeader title={t('patients.noSelection')} subtitle={t('patients.noSelectionSub')} />
          </Card>
        )}
      </div>

      <Modal
        open={showPatientModal}
        title={isNewPatient ? t('patients.newPatient') : t('patients.editPatient')}
        onClose={() => setShowPatientModal(false)}
        className="max-w-3xl"
      >
        <form id="patient-form" className="grid grid-cols-1 gap-4 md:grid-cols-2" onSubmit={handleSavePatient}>
          <Input label={t('form.fullName')} value={patientForm.fullName} onChange={(e) => setPatientForm({ ...patientForm, fullName: e.target.value })} required />
          <Input label={t('form.contactEmail')} type="email" value={patientForm.contactEmail} onChange={(e) => setPatientForm({ ...patientForm, contactEmail: e.target.value })} placeholder="paciente@email.com" />
          <Input label={t('form.age')} type="number" min="0" value={patientForm.age} onChange={(e) => setPatientForm({ ...patientForm, age: e.target.value })} required />
          <Input label={t('form.weightKg')} type="number" min="0" step="0.1" value={patientForm.weightKg} onChange={(e) => setPatientForm({ ...patientForm, weightKg: e.target.value })} required />
          <Input label={t('form.heightCm')} type="number" min="0" step="0.1" value={patientForm.heightCm} onChange={(e) => setPatientForm({ ...patientForm, heightCm: e.target.value })} required />
          <Input label={t('form.bloodPressure')} value={patientForm.bloodPressure} onChange={(e) => setPatientForm({ ...patientForm, bloodPressure: e.target.value })} placeholder="118/76 mmHg" required />
          <Input label={t('form.lastPeriod')} type="date" value={patientForm.lastPeriod} onChange={(e) => setPatientForm({ ...patientForm, lastPeriod: e.target.value })} />
          <Input label={t('form.cycleLength')} type="number" min="0" value={patientForm.cycleLength} onChange={(e) => setPatientForm({ ...patientForm, cycleLength: e.target.value })} required />
          <Input label={t('form.pregnancies')} type="number" min="0" value={patientForm.pregnancies} onChange={(e) => setPatientForm({ ...patientForm, pregnancies: e.target.value })} required />
          <label className="flex items-center gap-3 rounded-xl border border-[var(--border)] px-4 py-3 text-sm text-[var(--text)] md:col-span-2">
            <input type="checkbox" checked={patientForm.regularCycle} onChange={(e) => setPatientForm({ ...patientForm, regularCycle: e.target.checked })} className="h-4 w-4 rounded" />
            {t('form.regularCycle')}
          </label>
          <label className="md:col-span-2">
            <span className="mb-1.5 block text-sm font-medium text-[var(--text-muted)]">{t('form.medicalHistorySummary')}</span>
            <textarea value={patientForm.medicalHistorySummary} onChange={(e) => setPatientForm({ ...patientForm, medicalHistorySummary: e.target.value })} rows={3} className={fieldClass} placeholder="Antecedentes relevantes, observaciones y seguimiento clínico" />
          </label>
          <Input label={t('form.medications')} className="md:col-span-2" value={patientForm.medications} onChange={(e) => setPatientForm({ ...patientForm, medications: e.target.value })} placeholder={t('form.separatedByComma')} />
          <Input label={t('form.allergies')} className="md:col-span-2" value={patientForm.allergies} onChange={(e) => setPatientForm({ ...patientForm, allergies: e.target.value })} placeholder={t('form.separatedByCommaF')} />
          <label className="md:col-span-2">
            <span className="mb-1.5 block text-sm font-medium text-[var(--text-muted)]">{t('form.observations')}</span>
            <textarea value={patientForm.observations} onChange={(e) => setPatientForm({ ...patientForm, observations: e.target.value })} rows={3} className={fieldClass} placeholder="Recomendaciones preventivas y notas de seguimiento" />
          </label>
          <WellnessFormFields
            value={patientForm.wellness}
            onChange={(wellness) => setPatientForm({ ...patientForm, wellness })}
          />
        </form>
        <div className="mt-4 flex flex-wrap justify-between gap-3">
          {!isNewPatient && selectedPatient && (
            <Button type="button" variant="ghost" className="text-red-500" onClick={() => void handleDeletePatient()}>
              <Trash2 className="h-4 w-4" />
              {t('patients.deletePatient')}
            </Button>
          )}
          <div className="ml-auto flex gap-2">
            {!isNewPatient && (
              <Button type="button" variant="outline" onClick={() => setPatientForm(emptyPatientForm())}>
                {t('patients.clearForm')}
              </Button>
            )}
            <Button variant="ghost" onClick={() => setShowPatientModal(false)}>{t('cancel')}</Button>
            <Button type="submit" form="patient-form" isLoading={isSaving}>
              {isNewPatient ? t('patients.createPatient') : t('patients.saveChanges')}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={showHistoryModal} title={t('patients.registerHistory')} onClose={() => setShowHistoryModal(false)} className="max-w-xl">
        <form id="history-form" className="space-y-4" onSubmit={handleAddHistory}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input label={t('form.date')} type="date" value={historyForm.date} onChange={(e) => setHistoryForm({ ...historyForm, date: e.target.value })} />
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-[var(--text-muted)]">{t('form.category')}</span>
              <select value={historyForm.category} onChange={(e) => setHistoryForm({ ...historyForm, category: e.target.value as HistoryCategory })} className={fieldClass}>
                <option value="consulta">{t('history.consulta')}</option>
                <option value="laboratorio">{t('history.laboratorio')}</option>
                <option value="tratamiento">{t('history.tratamiento')}</option>
                <option value="observacion">{t('history.observacion')}</option>
              </select>
            </label>
          </div>
          <Input label={t('form.title')} value={historyForm.title} onChange={(e) => setHistoryForm({ ...historyForm, title: e.target.value })} required />
          <label>
            <span className="mb-1.5 block text-sm font-medium text-[var(--text-muted)]">{t('form.notes')}</span>
            <textarea value={historyForm.notes} onChange={(e) => setHistoryForm({ ...historyForm, notes: e.target.value })} rows={4} className={fieldClass} />
          </label>
        </form>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setShowHistoryModal(false)}>{t('cancel')}</Button>
          <Button type="submit" form="history-form" isLoading={isHistorySaving}>{t('patients.registerHistory')}</Button>
        </div>
      </Modal>
    </>
  );
}
