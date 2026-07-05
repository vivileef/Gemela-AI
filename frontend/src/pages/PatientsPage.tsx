import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, Users } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
import { Skeleton, StatCardSkeleton } from '@/components/ui/Skeleton';
import { formatDate } from '@/lib/utils';
import { PatientTwinExplorer } from '@/components/digital-twin';
import { WellnessFormFields } from '@/components/wellness/WellnessFormFields';
import { WellnessPanel } from '@/components/wellness/WellnessPanel';
import { PATIENTS_CHANGED_EVENT, patientsService } from '@/services/patients.service';
import type { HistoryCategory, Patient, PatientRiskLevel, PatientStatus, PatientWellnessProfile } from '@/types';
import { DEFAULT_WELLNESS_PROFILE } from '@/types';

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

export function PatientsPage() {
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

  useEffect(() => {
    void loadPatients();

    const refresh = () => {
      void loadPatients(false);
    };

    window.addEventListener(PATIENTS_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(PATIENTS_CHANGED_EVENT, refresh);
  }, []);

  const selectedPatient = useMemo(
    () => patients.find((patient) => patient.id === selectedPatientId) ?? null,
    [patients, selectedPatientId],
  );

  const metrics = useMemo(() => {
    const total = patients.length;
    const highRisk = patients.filter((patient) => patient.riskLevel === 'high').length;
    const historyEntries = patients.reduce((count, patient) => count + patient.history.length, 0);
    const avgBmi = total === 0 ? 0 : patients.reduce((sum, patient) => sum + patient.bmi, 0) / total;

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

  async function loadPatients(showLoading = true) {
    if (showLoading) setIsLoading(true);
    setError(null);

    try {
      const data = await patientsService.listPatients();
      setPatients(data);
      if (!selectedPatientId && data[0]) {
        setSelectedPatientId(data[0].id);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'No fue posible cargar los pacientes.');
    } finally {
      if (showLoading) setIsLoading(false);
    }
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
      setActionError(saveError instanceof Error ? saveError.message : 'No fue posible guardar el paciente.');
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
      setActionError(deleteError instanceof Error ? deleteError.message : 'No fue posible eliminar el paciente.');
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
      setActionError(historyError instanceof Error ? historyError.message : 'No fue posible registrar el historial.');
    } finally {
      setIsHistorySaving(false);
    }
  }

  return (
    <AppLayout>
      <PageErrorBanner error={error ?? actionError} onRetry={() => void loadPatients()} />

      <div className="mb-4 flex flex-wrap gap-2">
        <Button size="sm" onClick={openNewPatientModal}>
          <Plus className="h-4 w-4" />
          Nuevo paciente
        </Button>
        {selectedPatient && (
          <>
            <Button size="sm" variant="secondary" onClick={openEditPatientModal}>
              Editar paciente
            </Button>
            <Button size="sm" variant="outline" onClick={openHistoryModal}>
              Registrar historial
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
                  <p className="text-sm text-[var(--text-muted)]">Pacientes</p>
                  <p className="mt-1 text-2xl font-semibold text-[var(--text)]">{metrics.total}</p>
                </div>
                <Users className="h-5 w-5 text-primary-500" />
              </div>
            </Card>
            <Card>
              <div>
                <p className="text-sm text-[var(--text-muted)]">IMC promedio</p>
                <p className="mt-1 text-2xl font-semibold text-[var(--text)]">{metrics.avgBmi.toFixed(1)}</p>
              </div>
            </Card>
            <Card>
              <div>
                <p className="text-sm text-[var(--text-muted)]">Historiales</p>
                <p className="mt-1 text-2xl font-semibold text-[var(--text)]">{metrics.historyEntries}</p>
              </div>
            </Card>
            <Card>
              <div>
                <p className="text-sm text-[var(--text-muted)]">Riesgo alto</p>
                <p className="mt-1 text-2xl font-semibold text-[var(--text)]">{metrics.highRisk}</p>
              </div>
            </Card>
          </>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <Card padding="lg" className="h-fit">
          <CardHeader title="Registro de pacientes" subtitle="Selecciona una paciente." />
          <div className="space-y-3">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-24 w-full rounded-2xl" />
              ))
            ) : patients.length ? (
              patients.map((patient) => (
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
                        {patient.age} años · IMC {patient.bmi.toFixed(1)}
                      </p>
                    </div>
                    <Badge variant={riskVariant(patient.riskLevel)}>{riskLabel(patient.riskLevel)}</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Badge variant={statusVariant(patient.status)}>{statusLabel(patient.status)}</Badge>
                    <Badge variant="neutral">{formatDate(patient.updatedAt)}</Badge>
                  </div>
                </button>
              ))
            ) : (
              <p className="text-sm text-[var(--text-muted)]">No hay pacientes registrados.</p>
            )}
          </div>
        </Card>

        {selectedPatient ? (
          <div className="space-y-6">
            <WellnessPanel
              profile={selectedPatient.wellnessProfile ?? DEFAULT_WELLNESS_PROFILE}
              menstrualCycle={selectedPatient.menstrualCycle}
            />

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
            <Card padding="lg" className="overflow-hidden">
              <CardHeader
                title="Gemela digital"
                subtitle="Explora las zonas críticas. Los datos clínicos están a la derecha."
              />
              <PatientTwinExplorer patient={selectedPatient} size="lg" embedded />
            </Card>

            <Card padding="lg" className="overflow-hidden">
              <CardHeader
                title="Historial médico"
                subtitle="Consultas, laboratorios, tratamientos u observaciones."
              />
              <div className="max-h-[min(72vh,640px)] space-y-3 overflow-y-auto pr-1">
                {selectedPatient.history.map((entry) => (
                  <div key={entry.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="info">{entry.category}</Badge>
                      <span className="text-xs text-[var(--text-muted)]">{formatDate(entry.date)}</span>
                    </div>
                    <p className="mt-2 font-medium text-[var(--text)]">{entry.title}</p>
                    <p className="mt-1 text-sm text-[var(--text-muted)]">{entry.notes}</p>
                  </div>
                ))}
                {!selectedPatient.history.length && (
                  <p className="text-sm text-[var(--text-muted)]">Sin entradas de historial.</p>
                )}
              </div>
            </Card>
          </div>
          </div>
        ) : (
          <Card padding="lg">
            <CardHeader title="Sin paciente seleccionada" subtitle="Elige una paciente de la lista o crea una nueva." />
          </Card>
        )}
      </div>

      <Modal
        open={showPatientModal}
        title={isNewPatient ? 'Nuevo paciente' : 'Editar paciente'}
        onClose={() => setShowPatientModal(false)}
        className="max-w-3xl"
      >
        <form id="patient-form" className="grid grid-cols-1 gap-4 md:grid-cols-2" onSubmit={handleSavePatient}>
          <Input label="Nombre completo" value={patientForm.fullName} onChange={(e) => setPatientForm({ ...patientForm, fullName: e.target.value })} required />
          <Input label="Email de contacto" type="email" value={patientForm.contactEmail} onChange={(e) => setPatientForm({ ...patientForm, contactEmail: e.target.value })} placeholder="paciente@email.com" />
          <Input label="Edad" type="number" min="0" value={patientForm.age} onChange={(e) => setPatientForm({ ...patientForm, age: e.target.value })} required />
          <Input label="Peso (kg)" type="number" min="0" step="0.1" value={patientForm.weightKg} onChange={(e) => setPatientForm({ ...patientForm, weightKg: e.target.value })} required />
          <Input label="Altura (cm)" type="number" min="0" step="0.1" value={patientForm.heightCm} onChange={(e) => setPatientForm({ ...patientForm, heightCm: e.target.value })} required />
          <Input label="Presión arterial" value={patientForm.bloodPressure} onChange={(e) => setPatientForm({ ...patientForm, bloodPressure: e.target.value })} placeholder="118/76 mmHg" required />
          <Input label="Última menstruación" type="date" value={patientForm.lastPeriod} onChange={(e) => setPatientForm({ ...patientForm, lastPeriod: e.target.value })} />
          <Input label="Ciclo menstrual" type="number" min="0" value={patientForm.cycleLength} onChange={(e) => setPatientForm({ ...patientForm, cycleLength: e.target.value })} required />
          <Input label="Embarazos" type="number" min="0" value={patientForm.pregnancies} onChange={(e) => setPatientForm({ ...patientForm, pregnancies: e.target.value })} required />
          <label className="flex items-center gap-3 rounded-xl border border-[var(--border)] px-4 py-3 text-sm text-[var(--text)] md:col-span-2">
            <input type="checkbox" checked={patientForm.regularCycle} onChange={(e) => setPatientForm({ ...patientForm, regularCycle: e.target.checked })} className="h-4 w-4 rounded" />
            Ciclo menstrual regular
          </label>
          <label className="md:col-span-2">
            <span className="mb-1.5 block text-sm font-medium text-[var(--text-muted)]">Historial médico resumido</span>
            <textarea value={patientForm.medicalHistorySummary} onChange={(e) => setPatientForm({ ...patientForm, medicalHistorySummary: e.target.value })} rows={3} className={fieldClass} placeholder="Antecedentes relevantes, observaciones y seguimiento clínico" />
          </label>
          <Input label="Medicamentos" className="md:col-span-2" value={patientForm.medications} onChange={(e) => setPatientForm({ ...patientForm, medications: e.target.value })} placeholder="Separados por coma" />
          <Input label="Alergias" className="md:col-span-2" value={patientForm.allergies} onChange={(e) => setPatientForm({ ...patientForm, allergies: e.target.value })} placeholder="Separadas por coma" />
          <label className="md:col-span-2">
            <span className="mb-1.5 block text-sm font-medium text-[var(--text-muted)]">Observaciones</span>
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
              Eliminar paciente
            </Button>
          )}
          <div className="ml-auto flex gap-2">
            {!isNewPatient && (
              <Button type="button" variant="outline" onClick={() => setPatientForm(emptyPatientForm())}>
                Limpiar formulario
              </Button>
            )}
            <Button variant="ghost" onClick={() => setShowPatientModal(false)}>Cancelar</Button>
            <Button type="submit" form="patient-form" isLoading={isSaving}>
              {isNewPatient ? 'Crear paciente' : 'Guardar cambios'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={showHistoryModal} title="Registrar historial" onClose={() => setShowHistoryModal(false)} className="max-w-xl">
        <form id="history-form" className="space-y-4" onSubmit={handleAddHistory}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input label="Fecha" type="date" value={historyForm.date} onChange={(e) => setHistoryForm({ ...historyForm, date: e.target.value })} />
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-[var(--text-muted)]">Categoría</span>
              <select value={historyForm.category} onChange={(e) => setHistoryForm({ ...historyForm, category: e.target.value as HistoryCategory })} className={fieldClass}>
                <option value="consulta">Consulta</option>
                <option value="laboratorio">Laboratorio</option>
                <option value="tratamiento">Tratamiento</option>
                <option value="observacion">Observación</option>
              </select>
            </label>
          </div>
          <Input label="Título" value={historyForm.title} onChange={(e) => setHistoryForm({ ...historyForm, title: e.target.value })} required />
          <label>
            <span className="mb-1.5 block text-sm font-medium text-[var(--text-muted)]">Notas</span>
            <textarea value={historyForm.notes} onChange={(e) => setHistoryForm({ ...historyForm, notes: e.target.value })} rows={4} className={fieldClass} />
          </label>
        </form>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setShowHistoryModal(false)}>Cancelar</Button>
          <Button type="submit" form="history-form" isLoading={isHistorySaving}>Registrar historial</Button>
        </div>
      </Modal>
    </AppLayout>
  );
}
