import type { KeyboardEvent, ReactNode } from 'react';
import {
  riskLabel,
  type BodyZoneData,
  type BodyZoneId,
  type BodyZoneRisk,
} from '@/components/digital-twin/digitalTwinZones';

export interface ZoneTone {
  fill: string;
  stroke: string;
  activeStroke: string;
  strokeWidth: number;
  opacity: number;
}

export interface BodyZonePartProps {
  zone: BodyZoneData;
  isActive: boolean;
  onSelect: (zoneId: BodyZoneId) => void;
}

interface BodyZoneSegmentProps extends BodyZonePartProps {
  children: (tone: ZoneTone) => ReactNode;
}

const zoneTones: Record<BodyZoneRisk, Omit<ZoneTone, 'strokeWidth' | 'opacity'>> = {
  neutral: {
    fill: '#e2e8f0',
    stroke: '#94a3b8',
    activeStroke: '#475569',
  },
  low: {
    fill: '#bbf7d0',
    stroke: '#22c55e',
    activeStroke: '#15803d',
  },
  medium: {
    fill: '#fde68a',
    stroke: '#f59e0b',
    activeStroke: '#b45309',
  },
  high: {
    fill: '#fecaca',
    stroke: '#ef4444',
    activeStroke: '#b91c1c',
  },
};

export function BodyZoneSegment({
  zone,
  isActive,
  onSelect,
  children,
}: BodyZoneSegmentProps) {
  const baseTone = zoneTones[zone.riskLevel];
  const tone: ZoneTone = {
    ...baseTone,
    stroke: isActive ? baseTone.activeStroke : baseTone.stroke,
    strokeWidth: isActive ? 4 : 2,
    opacity: isActive ? 1 : 0.82,
  };

  function handleKeyDown(event: KeyboardEvent<SVGGElement>) {
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }

    event.preventDefault();
    onSelect(zone.id);
  }

  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`${zone.label}. Riesgo ${riskLabel(zone.riskLevel)}`}
      aria-pressed={isActive}
      className="cursor-pointer outline-none transition-opacity duration-200 hover:opacity-100 focus-visible:opacity-100"
      style={{ filter: isActive ? 'url(#digitalTwinZoneShadow)' : undefined }}
      onClick={() => onSelect(zone.id)}
      onKeyDown={handleKeyDown}
    >
      <title>{zone.label}</title>
      {children(tone)}
    </g>
  );
}
