import { cn } from '@/lib/utils';
import {
  riskLabel,
  type BodyZoneData,
  type BodyZoneId,
  type BodyZoneRisk,
} from '@/components/digital-twin/digitalTwinZones';
import { SILHOUETTE_ASPECT, SILHOUETTE_IMAGE, ZONE_HOTSPOTS } from '@/components/digital-twin/zoneHotspots';

interface AiSilhouetteFigureProps {
  zones: BodyZoneData[];
  activeZoneId: BodyZoneId | null;
  onZoneSelect: (zoneId: BodyZoneId) => void;
  size?: 'md' | 'lg' | 'xl';
  showLegend?: boolean;
  fill?: boolean;
}

const sizeStyles = {
  md: 'h-[min(42vh,380px)]',
  lg: 'h-[min(48vh,440px)]',
  xl: 'h-[min(52vh,480px)]',
};

const riskDot: Record<BodyZoneRisk, string> = {
  neutral: 'bg-slate-400 ring-slate-300/60',
  low: 'bg-emerald-500 ring-emerald-300/70',
  medium: 'bg-amber-500 ring-amber-300/70 shadow-amber-400/40',
  high: 'bg-red-500 ring-red-300/70 shadow-red-400/50 animate-pulse',
};

const riskGlow: Record<BodyZoneRisk, string> = {
  neutral: 'shadow-[0_0_0_0_transparent]',
  low: 'shadow-[0_0_20px_rgba(52,211,153,0.35)]',
  medium: 'shadow-[0_0_24px_rgba(245,158,11,0.45)]',
  high: 'shadow-[0_0_28px_rgba(239,68,68,0.55)]',
};

function getZone(zones: BodyZoneData[], id: BodyZoneId): BodyZoneData {
  return zones.find((zone) => zone.id === id) ?? zones[0];
}

function hotspotCenter(hotspot: (typeof ZONE_HOTSPOTS)[number]) {
  const top = parseFloat(hotspot.top);
  const left = parseFloat(hotspot.left);
  const width = parseFloat(hotspot.width);
  const height = parseFloat(hotspot.height);
  return {
    top: `${top + height / 2}%`,
    left: `${left + width / 2}%`,
  };
}

export function AiSilhouetteFigure({
  zones,
  activeZoneId,
  onZoneSelect,
  size = 'lg',
  showLegend = true,
  fill = true,
}: AiSilhouetteFigureProps) {
  return (
    <div className="flex w-full flex-col items-center">
      <div
        className={cn(
          'relative mx-auto w-auto',
          fill ? sizeStyles[size] : 'aspect-[293/967] w-full max-w-[420px]',
        )}
        style={fill ? { aspectRatio: SILHOUETTE_ASPECT } : undefined}
      >
        <img
          src={SILHOUETTE_IMAGE}
          alt="Silueta femenina — gemela digital"
          className="absolute inset-0 z-0 h-full w-full object-contain object-center [filter:drop-shadow(0_10px_28px_rgba(124,58,237,0.14))]"
          draggable={false}
        />

        {ZONE_HOTSPOTS.map((hotspot) => {
          const zone = getZone(zones, hotspot.id);
          const isActive = activeZoneId === hotspot.id;
          const center = hotspotCenter(hotspot);
          const isCritical = zone.riskLevel === 'high' || zone.riskLevel === 'medium';

          return (
            <div key={hotspot.id} className="absolute inset-0">
              <button
                type="button"
                aria-label={`${zone.label}. Riesgo ${riskLabel(zone.riskLevel)}`}
                aria-pressed={isActive}
                title={zone.label}
                onClick={() => onZoneSelect(hotspot.id)}
                className={cn(
                  'absolute z-10 -translate-x-1/2 -translate-y-1/2 border-0 bg-transparent p-0',
                  'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2',
                )}
                style={{ top: center.top, left: center.left }}
              >
                <span
                  className={cn(
                    'relative flex h-5 w-5 items-center justify-center rounded-full ring-4 transition-all duration-200',
                    riskDot[zone.riskLevel],
                    riskGlow[zone.riskLevel],
                    isActive && 'scale-125 ring-primary-200',
                    isCritical && !isActive && 'scale-110',
                  )}
                >
                  <span className="h-2 w-2 rounded-full bg-white/90" />
                </span>
              </button>

              <button
                type="button"
                aria-hidden
                tabIndex={-1}
                onClick={() => onZoneSelect(hotspot.id)}
                className={cn(
                  'absolute border-0 bg-transparent p-0 transition-opacity duration-200',
                  isActive ? 'z-[5] opacity-100' : 'z-[1] opacity-0 hover:opacity-40',
                )}
                style={{
                  top: hotspot.top,
                  left: hotspot.left,
                  width: hotspot.width,
                  height: hotspot.height,
                  borderRadius: hotspot.borderRadius,
                  background:
                    zone.riskLevel === 'high'
                      ? 'rgba(239,68,68,0.12)'
                      : zone.riskLevel === 'medium'
                        ? 'rgba(245,158,11,0.1)'
                        : zone.riskLevel === 'low'
                          ? 'rgba(52,211,153,0.08)'
                          : 'rgba(148,163,184,0.06)',
                }}
              />
            </div>
          );
        })}
      </div>

      {showLegend && (
        <div className="mt-3 flex flex-wrap justify-center gap-3 text-xs text-[var(--text-muted)]">
          <LegendItem color="#22c55e" label="Bajo" />
          <LegendItem color="#f59e0b" label="Moderado" />
          <LegendItem color="#ef4444" label="Alto" pulse />
          <LegendItem color="#94a3b8" label="Sin dato" />
        </div>
      )}
    </div>
  );
}

function LegendItem({
  color,
  label,
  pulse,
}: {
  color: string;
  label: string;
  pulse?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={cn('h-3 w-3 rounded-full ring-2 ring-white', pulse && 'animate-pulse')}
        style={{ backgroundColor: color }}
      />
      {label}
    </span>
  );
}
