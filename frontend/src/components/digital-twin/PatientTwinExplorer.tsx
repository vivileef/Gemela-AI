import { useEffect, useMemo, useState } from 'react';
import { AiSilhouetteFigure } from '@/components/digital-twin/AiSilhouetteFigure';
import { ZoneCriticalPanel } from '@/components/digital-twin/ZoneCriticalPanel';
import {
  buildDigitalTwinZones,
  type BodyZoneId,
} from '@/components/digital-twin/digitalTwinZones';
import type { DigitalTwinSummary, Patient } from '@/types';

interface PatientTwinExplorerProps {
  patient: Patient;
  summary?: DigitalTwinSummary | null;
  size?: 'md' | 'lg' | 'xl';
  embedded?: boolean;
  activeZoneId?: BodyZoneId | null;
  onZoneSelect?: (zoneId: BodyZoneId) => void;
  showCriticalPanel?: boolean;
}

export function PatientTwinExplorer({
  patient,
  summary = null,
  size = 'lg',
  embedded = false,
  activeZoneId: controlledZoneId,
  onZoneSelect,
  showCriticalPanel = true,
}: PatientTwinExplorerProps) {
  const zones = useMemo(
    () => buildDigitalTwinZones(patient, summary),
    [patient, summary],
  );

  const [internalZoneId, setInternalZoneId] = useState<BodyZoneId | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);

  const isControlled = controlledZoneId !== undefined && onZoneSelect !== undefined;
  const activeZoneId = isControlled ? controlledZoneId : internalZoneId;

  useEffect(() => {
    if (!isControlled) {
      setInternalZoneId(null);
      setPanelOpen(false);
    }
  }, [patient.id, isControlled]);

  const activeZone = zones.find((zone) => zone.id === activeZoneId) ?? null;

  const criticalCount = zones.filter(
    (zone) => zone.riskLevel === 'high' || zone.riskLevel === 'medium',
  ).length;

  function handleZoneSelect(zoneId: BodyZoneId) {
    if (isControlled) {
      onZoneSelect(zoneId);
    } else {
      setInternalZoneId(zoneId);
      setPanelOpen(true);
    }
  }

  return (
    <>
      <div className={embedded ? 'flex flex-col items-center' : 'flex flex-col items-center p-2'}>
        {!embedded && (
          <div className="mb-3 text-center">
            <p className="text-sm font-medium text-primary-400">Gemela digital</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Toca un punto para abrir las zonas críticas ({criticalCount} alertas)
            </p>
          </div>
        )}

        <div className="flex w-full max-h-[min(52vh,480px)] items-center justify-center">
          <AiSilhouetteFigure
            zones={zones}
            activeZoneId={activeZoneId}
            onZoneSelect={handleZoneSelect}
            size={size}
            fill
          />
        </div>

        <p className="mt-2 text-center text-xs text-[var(--text-muted)]">
          {criticalCount} zona{criticalCount !== 1 ? 's' : ''} crítica{criticalCount !== 1 ? 's' : ''} · toca un punto para ver detalle
        </p>
      </div>

      {showCriticalPanel && !isControlled && panelOpen && activeZone && (
        <ZoneCriticalPanel zone={activeZone} onClose={() => setPanelOpen(false)} />
      )}
    </>
  );
}
