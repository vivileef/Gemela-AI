import { BodyZoneSegment, type BodyZonePartProps } from '@/components/digital-twin/body-zones/BodyZoneSegment';
import type { ZoneTone } from '@/components/digital-twin/body-zones/BodyZoneSegment';

export function AbdomenZone(props: BodyZonePartProps) {
  return (
    <BodyZoneSegment {...props}>
      {(tone: ZoneTone) => (
        <rect
          x={78}
          y={198}
          width={84}
          height={78}
          rx={18}
          fill={tone.fill}
          stroke={tone.stroke}
          strokeWidth={tone.strokeWidth}
          opacity={tone.opacity}
        />
      )}
    </BodyZoneSegment>
  );
}
