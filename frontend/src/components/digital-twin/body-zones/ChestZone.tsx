import { BodyZoneSegment, type BodyZonePartProps } from '@/components/digital-twin/body-zones/BodyZoneSegment';
import type { ZoneTone } from '@/components/digital-twin/body-zones/BodyZoneSegment';

export function ChestZone(props: BodyZonePartProps) {
  return (
    <BodyZoneSegment {...props}>
      {(tone: ZoneTone) => (
        <>
          <path
            d="M 72 98 L 168 98 Q 178 145 168 192 L 72 192 Q 62 145 72 98 Z"
            fill={tone.fill}
            stroke={tone.stroke}
            strokeWidth={tone.strokeWidth}
            opacity={tone.opacity}
          />
          <path
            d="M 88 118 Q 120 138 152 118"
            fill="none"
            stroke={tone.stroke}
            strokeWidth={1.5}
            opacity={0.3}
            pointerEvents="none"
          />
        </>
      )}
    </BodyZoneSegment>
  );
}
