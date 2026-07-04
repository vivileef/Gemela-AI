/** Geometría compartida de la silueta femenina (vista frontal). Coordenadas en viewBox 0 0 200 480. */

export const SILHOUETTE_VIEWBOX = '0 0 200 480';

export const SILHOUETTE_ARMS = {
  left:
    'M 28 138 C 16 146 8 168 4 198 L 2 232 C 6 240 14 240 20 234 L 24 198 C 28 168 36 148 46 134 Z',
  right:
    'M 172 138 C 184 146 192 168 196 198 L 198 232 C 194 240 186 240 180 234 L 176 198 C 172 168 164 148 154 134 Z',
} as const;

export const ZONE_PATHS = {
  head:
    'M 100 10 C 132 10 140 42 138 62 C 136 76 126 88 100 90 C 74 88 64 76 62 62 C 60 42 68 10 100 10 Z',

  chest:
    'M 72 92 C 48 96 32 114 28 138 L 26 178 Q 100 186 174 178 L 172 138 C 168 114 152 96 128 92 Q 100 98 72 92 Z',

  abdomen:
    'M 26 178 Q 22 214 24 248 L 176 248 Q 178 214 174 178 Q 100 186 26 178 Z',

  reproductive:
    'M 24 248 Q 20 282 28 308 L 172 308 Q 180 282 176 248 Q 100 254 24 248 Z',

  legs:
    'M 72 308 L 64 456 Q 76 470 90 458 L 96 320 L 104 320 L 110 458 Q 124 470 136 456 L 128 308 Q 100 314 72 308 Z',
} as const;

/** Contorno de sombra unificado (tronco + piernas, sin brazos). */
export const SILHOUETTE_TRUNK =
  `${ZONE_PATHS.head} ${ZONE_PATHS.chest} ${ZONE_PATHS.abdomen} ${ZONE_PATHS.reproductive} ${ZONE_PATHS.legs}`;
