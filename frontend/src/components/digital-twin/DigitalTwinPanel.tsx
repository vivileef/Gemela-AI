import { Activity, Droplets, HeartPulse, Scale, Stethoscope } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import {
  patientStatusLabel,
  riskBadgeVariant,
  riskLabel,
  type BodyZoneData,
} from '@/components/digital-twin/digitalTwinZones';
import type { DigitalTwinSummary, Patient } from '@/types';

interface DigitalTwinPanelProps {
  patient: Patient;
  summary: DigitalTwinSummary | null;
  activeZone: BodyZoneData;
}

const riskVariantMap = {
  low: 'success' as const,
  medium: 'warning' as const,
  high: 'danger' as const,
};

function statusVariant(status: Patient['status']) {
  return {
    stable: 'success' as const,
    monitoring: 'info' as const,
    attention: 'warning' as const,
  }[status];
}

export function DigitalTwinPanel({ patient, summary, activeZone }: DigitalTwinPanelProps) {
  const healthScore = summary?.healthScore ?? estimateScore(patient);

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-gradient-to-br from-primary-600 via-primary-500 to-fuchsia-500 p-5 text-white">
        <p className="text-sm text-primary-100">Estado general</p>
        <p className="mt-1 text-3xl font-semibold">{healthScore}/100</p>
        <p className="mt-2 text-sm text-primary-50">
          {summary?.state ?? 'Resumen clínico basado en los datos registrados.'}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge variant="neutral" className="bg-white/15 text-white ring-white/25">
            {patientStatusLabel(patient.status)}
          </Badge>
          <Badge variant="neutral" className="bg-white/15 text-white ring-white/25">
            Riesgo {patient.riskLevel}
          </Badge>
        </div>
      </div>

      <div>
        <p className="text-sm font-semibold text-slate-900">Datos de la paciente</p>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between gap-4 rounded-2xl bg-slate-50 px-4 py-3">
            <dt className="text-slate-500">Nombre</dt>
            <dd className="font-medium text-slate-900">{patient.fullName}</dd>
          </div>
          <div className="flex justify-between gap-4 rounded-2xl bg-slate-50 px-4 py-3">
            <dt className="text-slate-500">Edad</dt>
            <dd className="font-medium text-slate-900">{patient.age} años</dd>
          </div>
          <div className="flex justify-between gap-4 rounded-2xl bg-slate-50 px-4 py-3">
            <dt className="text-slate-500">Estado</dt>
            <dd>
              <Badge variant={statusVariant(patient.status)}>
                {patientStatusLabel(patient.status)}
              </Badge>
            </dd>
          </div>
        </dl>
      </div>

      <div>
        <p className="text-sm font-semibold text-slate-900">Indicadores clave</p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <IndicatorCard
            icon={Scale}
            label="IMC"
            value={patient.bmi.toFixed(1)}
            note={`${patient.weightKg} kg · ${patient.heightCm} cm`}
          />
          <IndicatorCard
            icon={HeartPulse}
            label="Presión arterial"
            value={patient.bloodPressure}
            note="Última lectura registrada"
          />
          <IndicatorCard
            icon={Activity}
            label="Historial"
            value={`${patient.history.length} eventos`}
            note="Consultas, laboratorio y observaciones"
          />
          <IndicatorCard
            icon={Droplets}
            label="Ciclo menstrual"
            value={patient.menstrualCycle.regular ? 'Regular' : 'Irregular'}
            note={`Duración: ${patient.menstrualCycle.cycleLength} días`}
          />
        </div>
      </div>

      {patient.observations && (
        <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Observaciones</p>
          <p className="mt-2 text-sm text-slate-600">{patient.observations}</p>
        </div>
      )}

      {summary && summary.indicators.length > 0 && (
        <div>
          <p className="text-sm font-semibold text-slate-900">Indicadores del resumen</p>
          <div className="mt-3 space-y-2">
            {summary.indicators.map((indicator) => (
              <div key={indicator.label} className="rounded-2xl border border-slate-100 px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs uppercase tracking-wide text-slate-500">{indicator.label}</p>
                  <Badge variant={riskVariantMap[summary.riskLevel]}>{indicator.trend}</Badge>
                </div>
                <p className="mt-1 font-semibold text-slate-900">{indicator.value}</p>
                <p className="mt-1 text-sm text-slate-500">{indicator.note}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-primary-100 bg-primary-50/60 px-4 py-4">
        <div className="flex items-start gap-3">
          <Stethoscope className="mt-0.5 h-5 w-5 shrink-0 text-primary-600" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold text-slate-900">{activeZone.label}</p>
              <Badge variant={riskBadgeVariant(activeZone.riskLevel)}>
                Riesgo {riskLabel(activeZone.riskLevel)}
              </Badge>
            </div>
            <p className="mt-2 text-sm text-slate-600">{activeZone.summary}</p>

            {activeZone.metrics.length > 0 && (
              <dl className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {activeZone.metrics.map((metric) => (
                  <div key={metric.label} className="rounded-xl bg-white/80 px-3 py-2">
                    <dt className="text-xs text-slate-500">{metric.label}</dt>
                    <dd className="text-sm font-medium text-slate-900">{metric.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {activeZone.notes.length > 0 && (
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                {activeZone.notes.map((note) => (
                  <li key={note} className="rounded-xl bg-white/70 px-3 py-2">
                    {note}
                  </li>
                ))}
              </ul>
            )}

            <p className="mt-3 text-xs text-slate-400">
              Campos vinculados: {activeZone.sourceFields.join(', ')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

interface IndicatorCardProps {
  icon: typeof Scale;
  label: string;
  value: string;
  note: string;
}

function IndicatorCard({ icon: Icon, label, value, note }: IndicatorCardProps) {
  return (
    <div className="rounded-2xl border border-slate-100 p-4">
      <div className="flex items-center gap-2 text-slate-500">
        <Icon className="h-4 w-4" />
        <p className="text-xs uppercase tracking-wide">{label}</p>
      </div>
      <p className="mt-2 text-lg font-semibold text-slate-900">{value}</p>
      <p className="mt-1 text-sm text-slate-500">{note}</p>
    </div>
  );
}

function estimateScore(patient: Patient): number {
  const base = {
    low: 88,
    medium: 76,
    high: 60,
  }[patient.riskLevel];

  return Math.max(40, base - Math.min(patient.history.length, 5));
}
