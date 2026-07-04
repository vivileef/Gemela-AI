import {
  AbdomenZone,
  ChestZone,
  HeadZone,
  LegsZone,
  ReproductiveZone,
} from '@/components/digital-twin/body-zones';
import type { BodyZoneData, BodyZoneId } from '@/components/digital-twin/digitalTwinZones';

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
    <div className="flex items-center justify-center">
      <svg
        viewBox="0 0 240 520"
        role="img"
        aria-label="Figura humana interactiva de la gemela digital"
        className="h-auto w-full max-w-[280px]"
      >
        <defs>
          <filter id="digitalTwinZoneShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#6366f1" floodOpacity="0.35" />
          </filter>
          <linearGradient id="digitalTwinBackground" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#eef2ff" />
          </linearGradient>
        </defs>

        <rect
          x={20}
          y={10}
          width={200}
          height={500}
          rx={32}
          fill="url(#digitalTwinBackground)"
          stroke="#e2e8f0"
          strokeWidth={1}
        />

        <g opacity={0.45} pointerEvents="none">
          <path
            d="M 62 118 Q 48 160 52 210"
            fill="none"
            stroke="#cbd5e1"
            strokeWidth={10}
            strokeLinecap="round"
          />
          <path
            d="M 178 118 Q 192 160 188 210"
            fill="none"
            stroke="#cbd5e1"
            strokeWidth={10}
            strokeLinecap="round"
          />
        </g>

        <HeadZone {...zoneProps('head')} />
        <ChestZone {...zoneProps('chest')} />
        <AbdomenZone {...zoneProps('abdomen')} />
        <ReproductiveZone {...zoneProps('reproductive')} />
        <LegsZone {...zoneProps('legs')} />

        <ellipse
          cx={120}
          cy={500}
          rx={52}
          ry={8}
          fill="#cbd5e1"
          opacity={0.35}
          pointerEvents="none"
        />
      </svg>
    </div>
  );
}
