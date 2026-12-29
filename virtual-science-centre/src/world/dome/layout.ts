// Where everything at the dome theatre stands, in metres. Plain numbers only: station data files read the anchors.
//
// The walk from the main building's back doors comes in from the west, across the green, and ends at the theatre's own
// doors. The ticket machine stands beside it on the forecourt. Inside, a way at ground level runs between the two halves of the
// seats to the open floor under the middle of the dome; from there the steps climb back up along the rows. The seats
// face east, and the screen goes all the way round and overhead.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const SITE = LAYOUT.halls.find((h) => h.id === 'dome')!;
export const NAME: string = SITE.name;
export const AREA: Area = SITE.area;
/** the opening the walk comes in by, in the west side */
export const GAP = { side: 'w' as const, from: 29, to: 35 };
/** a few steps inside the opening */
export const ENTRANCE = { x: 117.5, z: 32 };
/** Where each exhibit stands, by station id. */
export const ANCHORS: Record<string, Anchor> = {
  /** 1. the popcorn stand on the forecourt, between the posters and the porch: its back to the bed, facing the carpet */
  'dome-popcorn': { x: 122.9, y: 0.045, z: 36.6, yaw: Math.PI, ring: [0, 1.7] },
};

/** the middle of the round hall on the map; the radius of its outer skin and of the screen; and the height of the screen's lower edge */
export const DOME = { x: 141, z: 32, outer: 14.9, screen: 13.5, rim: 1 } as const;
/** the way in: half its width, its height, and where the porch begins */
export const DOOR = { half: 1.7, height: 2.92, porch: 124.3, wall: 127.9 } as const;
/** half the angle at the middle of the dome that the doorway takes from the screen, in radians: two of its hundred panels each side */
export const DOOR_ANGLE = (2 / 100) * Math.PI * 2;

/** the rows of seats: the front edge of the first, how deep each is, how much higher each is than the one before, and where the seats begin on either side of the way in */
export const ROWS = { count: 7, front: 139.9, deep: 1.5, first: 0.3, rise: 0.45, from: 3.15, spacing: 0.68 } as const;
/** the steps beside the way in: from the edge of it to where the rows begin */
export const STEPS = { from: 1.7, to: 2.95 } as const;

/** the height of the floor of a row */
export const rowHeight = (i: number): number => ROWS.first + ROWS.rise * i;
/** the middle of a row's floor on the map */
export const rowX = (i: number): number => ROWS.front - ROWS.deep * (i + 0.5);
/** how far a row reaches to either side before it meets the wall */
export const rowReach = (i: number): number => {
  const far = DOME.x - (ROWS.front - ROWS.deep * (i + 1));
  return Math.sqrt(DOME.screen ** 2 - far * far) - 0.35;
};

export interface Seat {
  x: number;
  y: number;
  z: number;
  row: number;
}
/** Every seat: its place on the floor. All of them face east. */
export function seats(): Seat[] {
  const out: Seat[] = [];
  for (let row = 0; row < ROWS.count; row++) {
    const n = Math.floor((rowReach(row) - 0.35 - ROWS.from) / ROWS.spacing) + 1;
    for (const side of [-1, 1]) for (let k = 0; k < n; k++) out.push({ x: ROWS.front - ROWS.deep * (row + 1) + 0.5, y: rowHeight(row), z: DOME.z + side * (ROWS.from + 0.34 + k * ROWS.spacing), row });
  }
  return out;
}

/** the ticket machine, beside the walk, turned towards those who come along it */
export const MACHINE = { x: 119.4, z: 28.9, yaw: -0.55 } as const;
/** the board with the posters of the films, on the other side */
export const POSTERS = { x: 119.4, z: 36.1, yaw: Math.PI + 0.5, wide: 4.7 } as const;
export const USHER = { id: 'dome-usher', name: 'Jia Hao', role: 'Usher', x: 123, z: 29.4, yaw: -1.1 } as const;
