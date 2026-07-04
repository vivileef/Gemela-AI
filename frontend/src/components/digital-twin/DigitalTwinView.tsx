import { useEffect, useMemo, useState } from 'react';
import { Card, CardHeader } from '@/components/ui/Card';
import { DigitalTwinPanel } from '@/components/digital-twin/DigitalTwinPanel';
import { PatientTwinExplorer } from '@/components/digital-twin/PatientTwinExplorer';
import { ZoneCriticalPanel } from '@/components/digital-twin/ZoneCriticalPanel';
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

  const [activeZoneId, setActiveZoneId] = useState<BodyZoneId | null>(() => getPriorityZoneId(zones));
  const [panelOpen, setPanelOpen] = useState(false);

  useEffect(() => {
    setActiveZoneId(getPriorityZoneId(zones));
    setPanelOpen(false);
  }, [patient.id, zones]);

  const activeZone = zones.find((zone) => zone.id === activeZoneId) ?? zones[0];

  function handleZoneSelect(zoneId: BodyZoneId) {
    setActiveZoneId(zoneId);
    setPanelOpen(true);
  }

  return (
    <Card padding="lg">
      <CardHeader
        title={patient.fullName}
        subtitle="Explora las zonas críticas. Los datos clínicos están al lado de la silueta."
        action={
          <Badge variant={riskBadgeVariant(activeZone.riskLevel)}>
            {activeZone.label} · {riskLabel(activeZone.riskLevel)}
          </Badge>
        }
      />

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(280px,360px)_minmax(0,1fr)]">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/40 p-3">
          <PatientTwinExplorer
            patient={patient}
            summary={summary}
            size="lg"
            embedded
            activeZoneId={activeZoneId}
            onZoneSelect={handleZoneSelect}
            showCriticalPanel={false}
          />
        </div>

        <DigitalTwinPanel patient={patient} summary={summary} activeZone={activeZone} />
      </div>

      {panelOpen && activeZone && (
        <ZoneCriticalPanel zone={activeZone} onClose={() => setPanelOpen(false)} />
      )}
    </Card>
  );
}
