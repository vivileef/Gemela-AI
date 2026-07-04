import { X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  riskBadgeVariant,
  riskLabel,
  type BodyZoneData,
} from '@/components/digital-twin/digitalTwinZones';

interface ZoneCriticalPanelProps {
  zone: BodyZoneData;
  onClose: () => void;
}

export function ZoneCriticalPanel({ zone, onClose }: ZoneCriticalPanelProps) {
  const isCritical = zone.riskLevel === 'high' || zone.riskLevel === 'medium';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="zone-critical-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
        aria-label="Cerrar panel"
        onClick={onClose}
      />

      <div className="relative w-full max-w-md animate-in fade-in slide-in-from-bottom-4 rounded-[24px] border border-slate-200/80 bg-white p-6 shadow-[0_20px_60px_rgba(15,23,42,0.15)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary-600">
              {isCritical ? 'Zona crítica' : 'Zona de seguimiento'}
            </p>
            <h3 id="zone-critical-title" className="mt-1 text-lg font-semibold text-slate-900">
              {zone.label}
            </h3>
          </div>
          <Button type="button" variant="ghost" size="sm" className="shrink-0 px-2" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Badge variant={riskBadgeVariant(zone.riskLevel)}>
            Riesgo {riskLabel(zone.riskLevel)}
          </Badge>
          {isCritical && <Badge variant="danger">Requiere revisión</Badge>}
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-600">{zone.summary}</p>

        {zone.metrics.length > 0 && (
          <dl className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {zone.metrics.map((metric) => (
              <div key={metric.label} className="rounded-2xl bg-slate-50 px-4 py-3">
                <dt className="text-xs text-slate-500">{metric.label}</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900">{metric.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {zone.notes.length > 0 && (
          <ul className="mt-4 space-y-2">
            {zone.notes.map((note) => (
              <li key={note} className="rounded-2xl border border-slate-100 bg-primary-50/40 px-4 py-3 text-sm text-slate-600">
                {note}
              </li>
            ))}
          </ul>
        )}

        <p className="mt-4 text-xs text-slate-400">
          Datos vinculados: {zone.sourceFields.join(', ')}
        </p>
      </div>
    </div>
  );
}
