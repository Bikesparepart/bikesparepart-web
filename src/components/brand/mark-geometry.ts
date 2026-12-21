/*
 * Geometry of the winged-motorcycle mark (public/logos/bikesparepart_mark_dark.svg,
 * 140 × 116 units), shared by the opening animation and the hero backdrop.
 * The mobile app has the same shapes in lib/core/widgets/brand_intro.dart.
 */

export const INK = '#0A0A0B';
export const WHITE = '#FFFFFF';
export const CANARY = '#FFD60A';

export const ARC_TOP = 'M42 25A58 50 0 0 1 128 44';
export const ARC_INNER = 'M40 34A44 34 0 0 1 108 30';
export const ROAD = 'M18 98Q70 122 126 100';
export const WINGS = [
  { d: 'M60 46C46 30 28 18 4 14C20 24 34 38 50 53Z', fill: WHITE },
  { d: 'M55 55C42 42 26 33 7 31C21 39 33 50 47 61Z', fill: CANARY },
  { d: 'M50 63C39 55 27 50 13 49C24 56 33 62 44 67Z', fill: WHITE },
] as const;
export const BODY = 'M30 48L38 45L58 51L62 43L80 39L90 43L96 39L102 35L124 57L116 63L98 67L82 78L64 76L60 68L46 58Z';
export const FAIRING = 'M90 43L102 35L124 57L116 63L104 60Z';
export const TANK = 'M64 46L80 42L76 52L60 54Z';
export const SWINGARM = 'M38 82L64 72';
export const FORK = 'M99 54L108 82';
export const REAR_WHEEL = { cx: 38, cy: 82 } as const;
export const FRONT_WHEEL = { cx: 108, cy: 82 } as const;
export const WHEEL_RADIUS = 16;
