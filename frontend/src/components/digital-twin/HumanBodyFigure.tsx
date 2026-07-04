import {
  AbdomenZone,
  ChestZone,
  HeadZone,
  LegsZone,
  ReproductiveZone,
} from '@/components/digital-twin/body-zones';
import type { BodyZoneData, BodyZoneId } from '@/components/digital-twin/digitalTwinZones';
import {
  SILHOUETTE_ARMS,
  SILHOUETTE_TRUNK,
  SILHOUETTE_VIEWBOX,
} from '@/components/digital-twin/silhouetteGeometry';

interface HumanBodyFigureProps {
  zones: BodyZoneData[];
  activeZoneId: BodyZoneId;
  onZoneSelect: (zoneId: BodyZoneId) => void;
}

function getZone(zones: BodyZoneData[], id: BodyZoneId): BodyZoneData {
  return zones.find((zone) => zone.id === id) ?? zones[0];
}

export function HumanBodyFigure({ zones, activeZoneId, onZoneSelect }: HumanBodyFigureProps) {
  const zoneProps = (id: BodyZoneId) => ({
    zone: getZone(zones, id),
    isActive: activeZoneId === id,
    onSelect: onZoneSelect,
  });

  return (
    <div className="flex items-center justify-center py-2">
      <svg
        viewBox={SILHOUETTE_VIEWBOX}
        role="img"
        aria-label="Silueta humana interactiva de la gemela digital"
        className="h-auto w-full max-w-[240px]"
      >
        <defs>
          <filter id="digitalTwinZoneShadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="0" stdDeviation="5" floodColor="#6366f1" floodOpacity="0.5" />
          </filter>
          <filter id="silhouetteDropShadow" x="-20%" y="-10%" width="140%" height="120%">
            <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#64748b" floodOpacity="0.18" />
          </filter>
          <linearGradient id="silhouetteFloor" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#e2e8f0" stopOpacity="0" />
            <stop offset="50%" stopColor="#cbd5e1" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#e2e8f0" stopOpacity="0" />
          </linearGradient>
        </defs>

        <ellipse cx={100} cy={472} rx={52} ry={6} fill="url(#silhouetteFloor)" />

        <g filter="url(#silhouetteDropShadow)" pointerEvents="none">
          <path
            d={SILHOUETTE_TRUNK}
            fill="#f1f5f9"
            stroke="#cbd5e1"
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
          <path
            d={SILHOUETTE_ARMS.left}
            fill="#f1f5f9"
            stroke="#cbd5e1"
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
          <path
            d={SILHOUETTE_ARMS.right}
            fill="#f1f5f9"
            stroke="#cbd5e1"
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
        </g>

        <g fill="#e2e8f0" stroke="#cbd5e1" strokeWidth={1} strokeLinejoin="round" pointerEvents="none">
          <path d={SILHOUETTE_ARMS.left} />
          <path d={SILHOUETTE_ARMS.right} />
        </g>

        <HeadZone {...zoneProps('head')} />
        <ChestZone {...zoneProps('chest')} />
        <AbdomenZone {...zoneProps('abdomen')} />
        <ReproductiveZone {...zoneProps('reproductive')} />
        <LegsZone {...zoneProps('legs')} />
      </svg>
    </div>
  );
}
