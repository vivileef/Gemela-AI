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

export function DigitalTwinPanel({ patient, summary, activeZone }: DigitalTwinPanelProps) {
  const healthScore = summary?.healthScore ?? estimateScore(patient);

  return (
    <div className="flex max-h-[min(72vh,640px)] flex-col gap-4 overflow-hidden">
      <div className="shrink-0 rounded-2xl bg-gradient-to-br from-primary-700 via-primary-600 to-fuchsia-600 p-4 text-white shadow-[var(--accent-glow)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-primary-100">Estado general</p>
            <p className="mt-1 text-3xl font-semibold">{healthScore}/100</p>
          </div>
          <div className="flex flex-wrap justify-end gap-1.5">
            <Badge variant="neutral" className="bg-white/15 text-white ring-white/25">
              {patientStatusLabel(patient.status)}
            </Badge>
            <Badge variant="neutral" className="bg-white/15 text-white ring-white/25">
              Riesgo {patient.riskLevel}
            </Badge>
          </div>
        </div>
        <p className="mt-2 line-clamp-2 text-sm text-primary-50">
          {summary?.state ?? 'Resumen clínico basado en los datos registrados.'}
        </p>
      </div>

      <div className="grid shrink-0 grid-cols-2 gap-2">
        <CompactStat label="Edad" value={`${patient.age} años`} />
        <CompactStat label="IMC" value={patient.bmi.toFixed(1)} />
        <CompactStat label="Presión" value={patient.bloodPressure} />
        <CompactStat
          label="Ciclo"
          value={patient.menstrualCycle.regular ? 'Regular' : 'Irregular'}
        />
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
        <div className="grid grid-cols-2 gap-2">
          <IndicatorCard
            icon={Scale}
            label="Peso / altura"
            value={`${patient.weightKg} kg`}
            note={`${patient.heightCm} cm`}
          />
          <IndicatorCard
            icon={HeartPulse}
            label="Historial"
            value={`${patient.history.length}`}
            note="Eventos clínicos"
          />
          <IndicatorCard
            icon={Activity}
            label="Estado"
            value={patientStatusLabel(patient.status)}
            note="Seguimiento actual"
          />
          <IndicatorCard
            icon={Droplets}
            label="Ciclo"
            value={`${patient.menstrualCycle.cycleLength} días`}
            note="Duración promedio"
          />
        </div>

        {patient.observations && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Observaciones
            </p>
            <p className="mt-1 line-clamp-3 text-sm text-[var(--text-muted)]">{patient.observations}</p>
          </div>
        )}

        <div className="rounded-xl border border-primary-500/20 bg-[var(--accent-soft)] px-3 py-3">
          <div className="flex items-start gap-2">
            <Stethoscope className="mt-0.5 h-4 w-4 shrink-0 text-primary-400" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-[var(--text)]">{activeZone.label}</p>
                <Badge variant={riskBadgeVariant(activeZone.riskLevel)}>
                  {riskLabel(activeZone.riskLevel)}
                </Badge>
              </div>
              <p className="mt-1 line-clamp-3 text-sm text-[var(--text-muted)]">{activeZone.summary}</p>

              {activeZone.metrics.length > 0 && (
                <dl className="mt-2 grid grid-cols-2 gap-2">
                  {activeZone.metrics.map((metric) => (
                    <div key={metric.label} className="rounded-lg bg-[var(--surface)]/60 px-2.5 py-2">
                      <dt className="text-[10px] text-[var(--text-muted)]">{metric.label}</dt>
                      <dd className="text-xs font-medium text-[var(--text)]">{metric.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        </div>

        {summary && summary.indicators.length > 0 && (
          <div className="space-y-2">
            {summary.indicators.slice(0, 2).map((indicator) => (
              <div key={indicator.label} className="rounded-xl border border-[var(--border)] px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] uppercase tracking-wide text-[var(--text-muted)]">
                    {indicator.label}
                  </p>
                  <Badge variant={riskVariantMap[summary.riskLevel]}>{indicator.trend}</Badge>
                </div>
                <p className="mt-1 text-sm font-semibold text-[var(--text)]">{indicator.value}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CompactStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2">
      <p className="text-[10px] uppercase tracking-wide text-[var(--text-muted)]">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-[var(--text)]">{value}</p>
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
    <div className="rounded-xl border border-[var(--border)] p-3">
      <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
        <Icon className="h-3.5 w-3.5" />
        <p className="text-[10px] uppercase tracking-wide">{label}</p>
      </div>
      <p className="mt-1 text-sm font-semibold text-[var(--text)]">{value}</p>
      <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{note}</p>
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
