// Where everything in the Chinese medicine hall and its court stands, in metres. Plain numbers only: station
// data files read the anchors.
//
// The hall stands at the west end of the campus's south-west lawn, beside the herb garden. Its open front looks
// east over a paved court, where the exercise class meets every morning; the path from the main path and a
// gate from the herb garden lead into the court. Inside are the tuina bench, the bronze figure and the herb
// counter with its wall of drawers.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const PART = LAYOUT.halls.find((h) => h.id === 'tcm')!;

export const NAME: string = PART.name;
/** the ground of the part: the hall and the court */
export const AREA: Area = PART.area;

/**
 * The building: the middle lines of its walls (the front is the east side), the height of the walls, and the two
 * tiled roofs with a strip of glass between them. Each roof's ridge runs north to south.
 */
export const HALL = {
  minX: -37.2,
  maxX: -24.8,
  minZ: 25.1,
  maxZ: 33.3,
  wall: 0.22,
  height: 3.35,
  /** the columns of the porch stand on this line, and the front eave reaches a little past it */
  porch: -23.4,
  /** the way in, between the two middle columns: from z to z */
  door: { from: 27.6, to: 30.8 },
  roofs: [
    { ridge: -26.2, y: 5.15, front: -22.7, back: -29.7, front_y: 3.12, back_y: 3.4 },
    { ridge: -34.1, y: 5.0, front: -30.9, back: -38.0, front_y: 3.4, back_y: 3.0 },
  ],
} as const;

/** The paved court in front of the porch. */
export const COURT: Area = { minX: HALL.porch - 0.5, maxX: AREA.maxX, minZ: AREA.minZ, maxZ: AREA.maxZ };

/** The way from the herb garden's south side on to the court: from x to x. */
export const GARDEN_GATE = { from: -19.6, to: -17.9 } as const;

/** just inside the court, at the end of the path */
export const ENTRANCE = { x: -13.6, z: 25.7 };

/**
 * Where each exhibit stands: its origin on the floor and the way its front faces (yaw 0 faces south, yaw pi
 * faces north). The ring is 2.6 m in front. Each has room for an exhibit 3 m wide and 0.9 m deep behind its origin.
 */
export const ANCHORS: Record<string, Anchor> = {
  // 1, against the north wall at the back of the hall
  'tcm-tuina': { x: -34.7, y: 0, z: 26.5, yaw: 0 },
  // 2, against the south wall
  'tcm-acupuncture': { x: -31.4, y: 0, z: 32.0, yaw: Math.PI },
  // 3, the counter in front of the wall of drawers, at the front of the hall
  'tcm-herbs': { x: -28.1, y: 0, z: 26.6, yaw: 0, ring: [0, 2] },
  // 4, out in the court, on its south side
  'tcm-baduanjin': { x: -14.7, y: 0, z: 32.9, yaw: Math.PI },
  // 5, the pulse table against the south wall, beside the physician. Its ring lies close to it, and the herb
  // counter's ring across the room close to the counter, so that the two are 2.4 m apart
  'tcm-pulse': { x: -28.35, y: 0, z: 32.36, yaw: Math.PI, ring: [0, 1.36] },
  // 6, the moxa bench, out in the court because of its smoke, with its back to the garden
  'tcm-moxibustion': { x: -21.6, y: 0, z: 25.35, yaw: 0, ring: [0, 1.3] },
};

/** The two people of the part: the physician just inside the door, and the leader of the exercise class on the low stage. */
export const PHYSICIAN = { id: 'tcm-physician', name: 'Physician Koh', role: 'TCM physician', x: -26.3, z: 31.6, yaw: Math.PI / 2 + 0.75 } as const;
export const LEADER = { id: 'tcm-leader', name: 'Mdm Lau', role: 'Exercise class leader', x: -21.4, z: 29.2, yaw: Math.PI / 2 } as const;

/** The low stage the class leader stands on. */
export const STAGE = { x: -21.4, z: 29.2, w: 1.7, d: 2.1, y: 0.22 } as const;

/**
 * The class: everyone faces west, towards the leader. `you` is where the student stands when they join in; the
 * others are the regulars, nearest the leader first (at low quality only the first few come).
 */
export const CLASS = {
  you: { x: -18.9, z: 30.55 },
  regulars: [
    { x: -18.9, z: 27.75 },
    { x: -17.1, z: 31.7 },
    { x: -17.2, z: 26.9 },
    { x: -19.0, z: 32.5 },
  ],
  /** the class as the student sees it: from behind the back row, looking at the leader with the hall behind */
  shot: { position: [-9.4, 2.35, 29.35], target: [-19.9, 1.12, 29.2], fov: 20 },
} as const;

/** The challenge post of the exercise class: at the north edge of the court, by the end of the path. */
export const CHALLENGE = { id: 'baduanjin', x: -15.6, z: 25.3, yaw: -Math.PI / 2 } as const;

/** The stand for tongue diagnosis: on the porch just left of the way in, facing the court, w metres long; its ring lies `ring` metres in front. */
export const TONGUE_STAND = { id: 'tongue-check', x: -24.42, z: 32.0, yaw: Math.PI / 2, w: 2.04, ring: 1.4 } as const;

/** What can be read indoors: the open drawers, the acupuncture chart on the north wall, and the scroll on the west wall. */
export const DRAWERS_AT = { x: -30.1, z: 25.9 } as const;
export const CHART = { x: -32.2, y: 1.78, w: 1.72, h: 1.92 } as const;
export const SCROLL = { x: -36.9, z: 32.0 } as const;

/** The board beside the stage with pictures of the eight movements. */
export const BOARD = { x: -20.95, z: 33.3, w: 2.5, h: 1.5, yaw: Math.PI / 2 + 1.25 } as const;
