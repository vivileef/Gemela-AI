import type { BodyZoneId } from '@/components/digital-twin/digitalTwinZones';

export interface ZoneHotspot {
  id: BodyZoneId;
  top: string;
  left: string;
  width: string;
  height: string;
  borderRadius: string;
}

/** Proporción real de la imagen recortada (293×967 px). */
export const SILHOUETTE_ASPECT = 293 / 967;

export const SILHOUETTE_IMAGE = '/assets/gemela-silueta-mujer.png';

/** Hotspots calibrados sobre la silueta recortada a sangre. */
export const ZONE_HOTSPOTS: ZoneHotspot[] = [
  { id: 'head', top: '1%', left: '18%', width: '64%', height: '12%', borderRadius: '50%' },
  { id: 'chest', top: '13%', left: '10%', width: '80%', height: '16%', borderRadius: '40% / 35%' },
  { id: 'abdomen', top: '29%', left: '14%', width: '72%', height: '14%', borderRadius: '35% / 40%' },
  { id: 'reproductive', top: '43%', left: '18%', width: '64%', height: '10%', borderRadius: '45% / 50%' },
  { id: 'legs', top: '53%', left: '12%', width: '76%', height: '44%', borderRadius: '30% / 20%' },
];
