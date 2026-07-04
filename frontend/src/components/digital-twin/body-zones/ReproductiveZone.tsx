import { BodyZoneSegment, type BodyZonePartProps } from '@/components/digital-twin/body-zones/BodyZoneSegment';
import type { ZoneTone } from '@/components/digital-twin/body-zones/BodyZoneSegment';
import { ZONE_PATHS } from '@/components/digital-twin/silhouetteGeometry';

export function ReproductiveZone(props: BodyZonePartProps) {
  return (
    <BodyZoneSegment {...props}>
      {(tone: ZoneTone) => (
        <path
          d={ZONE_PATHS.reproductive}
          fill={tone.fill}
          stroke={tone.stroke}
          strokeWidth={tone.strokeWidth}
          strokeLinejoin="round"
          opacity={tone.opacity}
        />
      )}
    </BodyZoneSegment>
  );
}
