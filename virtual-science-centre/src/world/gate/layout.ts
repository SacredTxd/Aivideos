// Where everything in the arrival plaza stands, in metres. Plain numbers only: station data files read the anchors.
//
// The student steps off the tram in the south and faces north: a broad avenue of flags runs straight to the doors of
// the main building. The round place with the sundial lies west of the avenue, the welcome kiosk east of it.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const SITE = LAYOUT.halls.find((h) => h.id === 'gate')!;
export const NAME = SITE.name;
export const AREA: Area = SITE.area;
/** the paved ways on to the parts beside it: past the main building to the campus in the north, to the hotel in the east and to the camp in the south */
export const PASS = { side: 'n' as const, from: LAYOUT.courtPass.minX, to: LAYOUT.courtPass.maxX };
export const HOTEL_GAP = { side: 'e' as const, from: 60, to: 66 };
export const CAMP_GAP = { side: 's' as const, from: 66, to: 72 };
/** at the foot of the avenue */
export const ENTRANCE = { x: LAYOUT.building.x, z: 65.4 };

/**
 * The food court: a paved place beside the way to the camp, on the hotel's side of it. The stand is at its north end,
 * by the way to the hotel, and the five benches stand in a row south of it. All of them face west, to the way.
 */
export const COURT = { minX: CAMP_GAP.to + 0.4, maxX: 77.9, minZ: HOTEL_GAP.to + 0.6, maxZ: 79.75 } as const;
export const STAND = { x: 76.45, z: 68.65, yaw: -Math.PI / 2, width: 3.3, depth: 1.9 } as const;
export const COOK = { x: 74.25, z: 70.35, yaw: -1.9 } as const;
const bench = (i: number): Anchor => ({ x: 77.2, y: 0, z: 71.3 + 1.85 * i, yaw: -Math.PI / 2, ring: [0, 1.9] });
/** Where each exhibit stands, by station id. */
export const ANCHORS: Record<string, Anchor> = {
  'gate-ice': bench(0),
  'gate-fizz': bench(1),
  'gate-bottle': bench(2),
  'gate-burger': bench(3),
  'gate-bomb': bench(4),
};

/** the avenue from the stop to the front doors of the main building */
export const AVENUE = { minX: LAYOUT.building.x - 4, maxX: LAYOUT.building.x + 4, minZ: LAYOUT.building.front, maxZ: 66.6 } as const;

/** the sundial in the middle of the round paved place */
export const SUNDIAL = { x: 48.5, z: 60.5, round: 6.2 } as const;

/** the street: a tunnel in the west, two lanes, and a rounded end. Traffic keeps left, so the trams come in along the north lane. */
export const STREET = { minX: 39.2, maxX: 61.4, minZ: 70, maxZ: 77 } as const;
/** the tram that stands at the stop: its middle, and how long, wide and high it is */
export const TRAM = { x: 48.9, z: 71.75, length: 13, width: 2.45, height: 3.35, door: 51.4, doorWidth: 1.5 } as const;
/** the shelter at the stop, open towards the tram */
export const SHELTER = { x: 45.4, z: 67.9, width: 5.4, depth: 1.7 } as const;

/** the welcome kiosk, and the member of staff who stands before it */
export const KIOSK = { x: 67.4, z: 55.6, yaw: -0.92 } as const;
export const HOST = { x: 64.3, z: 59.6, yaw: -0.55 } as const;
/** the board with the plan of the museum, beside the avenue where the students come up from the stop */
export const PLAN = { x: 53.6, z: 65.6, yaw: 0.5 } as const;

/** the painted wall along the north side of the court, behind the main building and across the walk from its back doors. One metre along it is a factor of ten in size. */
export const MURAL = { minX: 48.5, z: 30.72, height: 6.3, base: 0.45 } as const;
