import { useEffect, useMemo, useState } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { DigitalTwinPanel } from '@/components/digital-twin/DigitalTwinPanel';
import { HumanBodyFigure } from '@/components/digital-twin/HumanBodyFigure';
import {
  buildDigitalTwinZones,
  getPriorityZoneId,
  riskBadgeVariant,
  riskLabel,
  type BodyZoneId,
} from '@/components/digital-twin/digitalTwinZones';
import { Badge } from '@/components/ui/Badge';
import type { DigitalTwinSummary, Patient } from '@/types';

interface DigitalTwinViewProps {
  patient: Patient;
  summary: DigitalTwinSummary | null;
}

export function DigitalTwinView({ patient, summary }: DigitalTwinViewProps) {
  const zones = useMemo(
    () => buildDigitalTwinZones(patient, summary),
    [patient, summary],
  );

  const [activeZoneId, setActiveZoneId] = useState<BodyZoneId>(() => getPriorityZoneId(zones));

  useEffect(() => {
    setActiveZoneId(getPriorityZoneId(zones));
  }, [patient.id, zones]);

  const activeZone = zones.find((zone) => zone.id === activeZoneId) ?? zones[0];

  return (
    <Card padding="lg">
      <CardHeader
        title={patient.fullName}
        subtitle="Gemela digital interactiva conectada a los indicadores de salud."
        action={
          <Badge variant={riskBadgeVariant(activeZone.riskLevel)}>
            Zona activa: {activeZone.label} · {riskLabel(activeZone.riskLevel)}
          </Badge>
        }
      />

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col items-center">
          <HumanBodyFigure
            zones={zones}
            activeZoneId={activeZoneId}
            onZoneSelect={setActiveZoneId}
          />

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {zones.map((zone) => (
              <button
                key={zone.id}
                type="button"
                onClick={() => setActiveZoneId(zone.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeZoneId === zone.id
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {zone.label}
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap justify-center gap-3 text-xs text-slate-500">
            <LegendDot color="#bbf7d0" label="Bajo" />
            <LegendDot color="#fde68a" label="Moderado" />
            <LegendDot color="#fecaca" label="Alto" />
            <LegendDot color="#e2e8f0" label="Sin dato" />
          </div>
        </div>

        <DigitalTwinPanel patient={patient} summary={summary} activeZone={activeZone} />
      </div>
    </Card>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-3 w-3 rounded-full ring-1 ring-slate-200" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}
