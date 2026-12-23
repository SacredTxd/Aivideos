// Where everything in the arrival plaza stands, in metres. Plain numbers only: station data files read the anchors.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const SITE = LAYOUT.halls.find((h) => h.id === 'gate')!;
export const NAME = SITE.name;
export const AREA: Area = SITE.area;
/** the opening in the wall round it: the way to the campus */
export const GAP = { side: 'w' as const, from: 30.4, to: 34 };
/** the ways on to the two parts beside it: the hotel in the east and the camp in the south */
export const HOTEL_GAP = { side: 'e' as const, from: 44, to: 50 };
export const CAMP_GAP = { side: 's' as const, from: 66, to: 72 };
/** a few steps inside the opening */
export const ENTRANCE = { x: 43, z: 32.6 };
/** Where each exhibit stands, by station id. */
export const ANCHORS: Record<string, Anchor> = {};

/** the sundial in the middle of the round paved place */
export const SUNDIAL = { x: 50.6, z: 45.2, round: 8.2 } as const;

/** the arch over the way in: its two feet, its height at the crown, and the board with the name */
export const ARCH = { a: { x: 40.5, z: 43.4 }, b: { x: 51.2, z: 31.5 }, height: 7.8, board: 5.55 } as const;

/** the street: a tunnel in the west, two lanes, and a rounded end. Traffic keeps left, so the trams come in along the north lane. */
export const STREET = { minX: 39.2, maxX: 61.4, minZ: 54, maxZ: 61 } as const;
/** the tram that stands at the stop: its middle, and how long, wide and high it is */
export const TRAM = { x: 48.9, z: 55.75, length: 13, width: 2.45, height: 3.35, door: 51.4, doorWidth: 1.5 } as const;
/** the shelter at the stop, open towards the tram */
export const SHELTER = { x: 44.6, z: 51.9, width: 5.4, depth: 1.7 } as const;

/** the welcome kiosk, and the member of staff who stands before it */
export const KIOSK = { x: 57.3, z: 37.2, yaw: -0.92 } as const;
export const HOST = { x: 54.2, z: 38.6, yaw: -0.5 } as const;
/** the board with the plan of the museum, beside the way to the arch */
export const PLAN = { x: 48.9, z: 34.6, yaw: 0.7 } as const;

/** the painted wall along the north side. One metre along it is a factor of ten in size. */
export const MURAL = { minX: 57.6, z: 30.72, height: 6.3, base: 0.45 } as const;
