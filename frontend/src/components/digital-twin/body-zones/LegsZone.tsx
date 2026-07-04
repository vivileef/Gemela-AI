import { BodyZoneSegment, type BodyZonePartProps } from '@/components/digital-twin/body-zones/BodyZoneSegment';
import type { ZoneTone } from '@/components/digital-twin/body-zones/BodyZoneSegment';

export function LegsZone(props: BodyZonePartProps) {
  return (
    <BodyZoneSegment {...props}>
      {(tone: ZoneTone) => (
        <>
          <path
            d="M 88 322 L 78 480 Q 88 492 98 480 L 108 322 Z"
            fill={tone.fill}
            stroke={tone.stroke}
            strokeWidth={tone.strokeWidth}
            opacity={tone.opacity}
          />
          <path
            d="M 152 322 L 162 480 Q 152 492 142 480 L 132 322 Z"
            fill={tone.fill}
            stroke={tone.stroke}
            strokeWidth={tone.strokeWidth}
            opacity={tone.opacity}
          />
        </>
      )}
    </BodyZoneSegment>
  );
}
