import { BodyZoneSegment, type BodyZonePartProps } from '@/components/digital-twin/body-zones/BodyZoneSegment';
import type { ZoneTone } from '@/components/digital-twin/body-zones/BodyZoneSegment';

export function HeadZone(props: BodyZonePartProps) {
  return (
    <BodyZoneSegment {...props}>
      {(tone: ZoneTone) => (
        <>
          <ellipse
            cx={120}
            cy={52}
            rx={38}
            ry={42}
            fill={tone.fill}
            stroke={tone.stroke}
            strokeWidth={tone.strokeWidth}
            opacity={tone.opacity}
          />
          <ellipse
            cx={120}
            cy={58}
            rx={28}
            ry={32}
            fill="none"
            stroke={tone.stroke}
            strokeWidth={1}
            opacity={0.35}
            pointerEvents="none"
          />
        </>
      )}
    </BodyZoneSegment>
  );
}
