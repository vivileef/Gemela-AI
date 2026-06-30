import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Plus, Trash2, Users } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { formatDate } from '@/lib/utils';
import { patientsService } from '@/services/patients.service';
import type { HistoryCategory, Patient, PatientRiskLevel, PatientStatus } from '@/types';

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
}

interface HistoryFormState {
  date: string;
  category: HistoryCategory;
  title: string;
  notes: string;
}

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
  return {
    low: 'Bajo',
    medium: 'Moderado',
    high: 'Alto',
  }[level];
}

function statusLabel(status: PatientStatus): string {
  return {
    stable: 'Estable',
    monitoring: 'En monitoreo',
    attention: 'Requiere atención',
  }[status];
}

function riskVariant(level: PatientRiskLevel) {
  return {
    low: 'success' as const,
    medium: 'warning' as const,
    high: 'danger' as const,
  }[level];
}

function statusVariant(status: PatientStatus) {
  return {
    stable: 'success' as const,
    monitoring: 'info' as const,
    attention: 'warning' as const,
  }[status];
}

export function PatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [patientForm, setPatientForm] = useState<PatientFormState>(emptyPatientForm);
  const [historyForm, setHistoryForm] = useState<HistoryFormState>(emptyHistoryForm);
  const [isSaving, setIsSaving] = useState(false);
  const [isHistorySaving, setIsHistorySaving] = useState(false);

  useEffect(() => {
    void loadPatients();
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

  useEffect(() => {
    if (!selectedPatient) {
      return;
    }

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
    });

    setHistoryForm(emptyHistoryForm());
  }, [selectedPatient]);

  async function loadPatients() {
    const data = await patientsService.listPatients();
    setPatients(data);

    if (!selectedPatientId && data[0]) {
      setSelectedPatientId(data[0].id);
    }
  }

  async function handleSavePatient(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);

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
        },
        selectedPatient?.id,
      );

      await loadPatients();
      setSelectedPatientId(savedPatient.id);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeletePatient() {
    if (!selectedPatient) {
      return;
    }

    await patientsService.deletePatient(selectedPatient.id);
    const remainingPatients = await patientsService.listPatients();
    setPatients(remainingPatients);
    setSelectedPatientId(remainingPatients[0]?.id ?? '');
    setPatientForm(emptyPatientForm());
  }

  async function handleAddHistory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedPatient) {
      return;
    }

    setIsHistorySaving(true);

    try {
      await patientsService.addHistoryEntry(selectedPatient.id, historyForm);
      await loadPatients();
      setHistoryForm(emptyHistoryForm());
    } finally {
      setIsHistorySaving(false);
    }
  }

  return (
    <AppLayout title="Pacientes">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Pacientes</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{metrics.total}</p>
            </div>
            <Users className="h-5 w-5 text-primary-600" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">IMC promedio</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{metrics.avgBmi.toFixed(1)}</p>
            </div>
            <AlertTriangle className="h-5 w-5 text-amber-600" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Historiales</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{metrics.historyEntries}</p>
            </div>
            <Plus className="h-5 w-5 text-emerald-600" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Riesgo alto</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{metrics.highRisk}</p>
            </div>
            <AlertTriangle className="h-5 w-5 text-red-600" />
          </div>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <Card padding="lg" className="h-fit">
          <CardHeader title="Registro de pacientes" subtitle="Selecciona, crea, edita o elimina un paciente." />

          <div className="space-y-3">
            {patients.map((patient) => (
              <button
                key={patient.id}
                type="button"
                onClick={() => setSelectedPatientId(patient.id)}
                className={`w-full rounded-2xl border px-4 py-3 text-left transition-colors ${
                  selectedPatient?.id === patient.id
                    ? 'border-primary-200 bg-primary-50/70'
                    : 'border-slate-100 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-slate-900">{patient.fullName}</p>
                    <p className="mt-0.5 text-sm text-slate-500">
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
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <Card padding="lg">
            <CardHeader
              title={selectedPatient ? 'Editar paciente' : 'Nuevo paciente'}
              subtitle="Datos clínicos y administrativos base para la gemela digital."
            />

            <form className="grid grid-cols-1 gap-4 md:grid-cols-2" onSubmit={handleSavePatient}>
              <Input
                label="Nombre completo"
                value={patientForm.fullName}
                onChange={(event) => setPatientForm({ ...patientForm, fullName: event.target.value })}
                required
              />
              <Input
                label="Edad"
                type="number"
                min="0"
                value={patientForm.age}
                onChange={(event) => setPatientForm({ ...patientForm, age: event.target.value })}
                required
              />
              <Input
                label="Peso (kg)"
                type="number"
                min="0"
                step="0.1"
                value={patientForm.weightKg}
                onChange={(event) => setPatientForm({ ...patientForm, weightKg: event.target.value })}
                required
              />
              <Input
                label="Altura (cm)"
                type="number"
                min="0"
                step="0.1"
                value={patientForm.heightCm}
                onChange={(event) => setPatientForm({ ...patientForm, heightCm: event.target.value })}
                required
              />
              <Input
                label="Presión arterial"
                value={patientForm.bloodPressure}
                onChange={(event) => setPatientForm({ ...patientForm, bloodPressure: event.target.value })}
                placeholder="118/76 mmHg"
                required
              />
              <Input
                label="Última menstruación"
                type="date"
                value={patientForm.lastPeriod}
                onChange={(event) => setPatientForm({ ...patientForm, lastPeriod: event.target.value })}
              />
              <Input
                label="Ciclo menstrual"
                type="number"
                min="0"
                value={patientForm.cycleLength}
                onChange={(event) => setPatientForm({ ...patientForm, cycleLength: event.target.value })}
                required
              />
              <Input
                label="Embarazos"
                type="number"
                min="0"
                value={patientForm.pregnancies}
                onChange={(event) => setPatientForm({ ...patientForm, pregnancies: event.target.value })}
                required
              />
              <label className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700 md:mt-6">
                <input
                  type="checkbox"
                  checked={patientForm.regularCycle}
                  onChange={(event) => setPatientForm({ ...patientForm, regularCycle: event.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                />
                Ciclo menstrual regular
              </label>
              <label className="md:col-span-2">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">
                  Historial médico resumido
                </span>
                <textarea
                  value={patientForm.medicalHistorySummary}
                  onChange={(event) =>
                    setPatientForm({ ...patientForm, medicalHistorySummary: event.target.value })
                  }
                  rows={3}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 transition-colors placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                  placeholder="Antecedentes relevantes, observaciones y seguimiento clínico"
                />
              </label>
              <Input
                label="Medicamentos"
                className="md:col-span-2"
                value={patientForm.medications}
                onChange={(event) => setPatientForm({ ...patientForm, medications: event.target.value })}
                placeholder="Separados por coma"
              />
              <Input
                label="Alergias"
                className="md:col-span-2"
                value={patientForm.allergies}
                onChange={(event) => setPatientForm({ ...patientForm, allergies: event.target.value })}
                placeholder="Separadas por coma"
              />
              <label className="md:col-span-2">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Observaciones</span>
                <textarea
                  value={patientForm.observations}
                  onChange={(event) => setPatientForm({ ...patientForm, observations: event.target.value })}
                  rows={3}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 transition-colors placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                  placeholder="Recomendaciones preventivas y notas de seguimiento"
                />
              </label>

              <div className="md:col-span-2 flex flex-wrap gap-3">
                <Button type="submit" isLoading={isSaving}>
                  {selectedPatient ? 'Guardar cambios' : 'Crear paciente'}
                </Button>
                <Button type="button" variant="outline" onClick={() => setPatientForm(emptyPatientForm())}>
                  Limpiar formulario
                </Button>
                {selectedPatient && (
                  <Button type="button" variant="ghost" className="text-red-600 hover:bg-red-50" onClick={handleDeletePatient}>
                    <Trash2 className="h-4 w-4" />
                    Eliminar paciente
                  </Button>
                )}
              </div>
            </form>
          </Card>

          {selectedPatient && (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <Card padding="lg">
                <CardHeader
                  title="Historial médico"
                  subtitle="Registra consultas, laboratorios, tratamientos u observaciones."
                />

                <form className="space-y-4" onSubmit={handleAddHistory}>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Input
                      label="Fecha"
                      type="date"
                      value={historyForm.date}
                      onChange={(event) => setHistoryForm({ ...historyForm, date: event.target.value })}
                    />
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm font-medium text-slate-700">Categoría</span>
                      <select
                        value={historyForm.category}
                        onChange={(event) =>
                          setHistoryForm({
                            ...historyForm,
                            category: event.target.value as HistoryCategory,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                      >
                        <option value="consulta">Consulta</option>
                        <option value="laboratorio">Laboratorio</option>
                        <option value="tratamiento">Tratamiento</option>
                        <option value="observacion">Observación</option>
                      </select>
                    </label>
                  </div>

                  <Input
                    label="Título"
                    value={historyForm.title}
                    onChange={(event) => setHistoryForm({ ...historyForm, title: event.target.value })}
                    required
                  />
                  <label>
                    <span className="mb-1.5 block text-sm font-medium text-slate-700">Notas</span>
                    <textarea
                      value={historyForm.notes}
                      onChange={(event) => setHistoryForm({ ...historyForm, notes: event.target.value })}
                      rows={4}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 transition-colors placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                    />
                  </label>

                  <Button type="submit" isLoading={isHistorySaving}>
                    Registrar historial
                  </Button>
                </form>

                <div className="mt-5 space-y-3">
                  {selectedPatient.history.map((entry) => (
                    <div key={entry.id} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="info">{entry.category}</Badge>
                        <span className="text-xs text-slate-500">{formatDate(entry.date)}</span>
                      </div>
                      <p className="mt-2 font-medium text-slate-900">{entry.title}</p>
                      <p className="mt-1 text-sm text-slate-600">{entry.notes}</p>
                    </div>
                  ))}
                </div>
              </Card>

              <Card padding="lg">
                <CardHeader
                  title="Gemela digital"
                  subtitle="Resumen informativo generado a partir de los datos del paciente."
                />

                <div className="space-y-4">
                  <div className="rounded-3xl bg-gradient-to-br from-primary-600 via-primary-500 to-fuchsia-500 p-5 text-white shadow-sm">
                    <p className="text-sm/6 text-primary-100">{selectedPatient.fullName}</p>
                    <p className="mt-2 text-3xl font-semibold">IMC {selectedPatient.bmi.toFixed(1)}</p>
                    <p className="mt-2 max-w-md text-sm text-primary-50">
                      {selectedPatient.observations || 'Sin observaciones adicionales.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl bg-slate-50 p-4">
                      <p className="text-xs uppercase tracking-wide text-slate-500">Estado</p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">{statusLabel(selectedPatient.status)}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-4">
                      <p className="text-xs uppercase tracking-wide text-slate-500">Riesgo</p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">{riskLabel(selectedPatient.riskLevel)}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-4">
                      <p className="text-xs uppercase tracking-wide text-slate-500">Historial</p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">{selectedPatient.history.length} eventos</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-slate-900">Indicadores clave</p>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-2xl border border-slate-100 p-4">
                        <p className="text-xs text-slate-500">Presión arterial</p>
                        <p className="mt-1 text-lg font-semibold text-slate-900">{selectedPatient.bloodPressure}</p>
                      </div>
                      <div className="rounded-2xl border border-slate-100 p-4">
                        <p className="text-xs text-slate-500">Ciclo menstrual</p>
                        <p className="mt-1 text-lg font-semibold text-slate-900">
                          {selectedPatient.menstrualCycle.regular ? 'Regular' : 'Irregular'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-slate-900">Recomendaciones preventivas</p>
                    <ul className="mt-3 space-y-2 text-sm text-slate-600">
                      <li>• Mantener controles periódicos y registrar cambios en síntomas o hábitos.</li>
                      <li>• Priorizar descanso, hidratación y seguimiento del ciclo menstrual.</li>
                      <li>• Revisar el IMC y la presión arterial en cada control preventivo.</li>
                    </ul>
                  </div>

                  <p className="rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    Esta representación es informativa y no sustituye la atención médica profesional.
                  </p>
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}