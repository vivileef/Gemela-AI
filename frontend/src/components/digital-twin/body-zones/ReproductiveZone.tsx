import { BodyZoneSegment, type BodyZonePartProps } from '@/components/digital-twin/body-zones/BodyZoneSegment';
import type { ZoneTone } from '@/components/digital-twin/body-zones/BodyZoneSegment';

export function ReproductiveZone(props: BodyZonePartProps) {
  return (
    <BodyZoneSegment {...props}>
      {(tone: ZoneTone) => (
        <path
          d="M 92 282 Q 120 272 148 282 L 142 318 Q 120 328 98 318 Z"
          fill={tone.fill}
          stroke={tone.stroke}
          strokeWidth={tone.strokeWidth}
          opacity={tone.opacity}
        />
      )}
    </BodyZoneSegment>
  );
}
