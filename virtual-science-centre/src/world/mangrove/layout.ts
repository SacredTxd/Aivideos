// Where everything in the Mangrove boardwalk and water works stands, in metres. Plain numbers only: station data files read the anchors.
//
// The part lies over the sea, west of the quay (x = -57). The student comes in at its south-east corner, off the
// west end of the north concourse, onto the arrival deck. The water works stands just north of it, along the
// quay. The boardwalk leaves the arrival deck to the west, turns north round a mud bank, passes a bay with the
// food web board, crosses a creek to the shelter half way, goes on north past a bay among the prop roots and
// ends at the lookout over the open sea. Every deck is level with the land, so nothing is climbed.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const PART = LAYOUT.halls.find((h) => h.id === 'mangrove')!;
export const NAME: string = PART.name;
/** the water and mud this part stands over */
export const AREA: Area = PART.area;
/** the opening onto the west end of the north concourse, in the east side, as wide as the concourse */
export const GAP = { side: 'e', from: -38.5, to: -32.5 } as const;
/** where the path arrives, a few steps inside the opening */
export const ENTRANCE = { x: -62, z: -35.5 };

/** the sea's surface (the campus draws the sea) */
export const SEA = -0.9;
/** the quay wall: land to the east */
export const QUAY = -57;

export type Rect = { minX: number; maxX: number; minZ: number; maxZ: number };

/**
 * Every deck the student can walk on, at y = 0. Each touches the next along part of an edge; rails stand on
 * every edge that is not shared, so the student cannot step off into the mud.
 */
export const DECKS = {
  /** the arrival deck, inside the opening; its east end lies on the quay wall */
  apron: { minX: -73, maxX: -56.8, minZ: -38.5, maxZ: -32.5 },
  /** the water works' floor, north of the arrival deck, along the quay */
  works: { minX: -73, maxX: -59, minZ: -55, maxZ: -38.5 },
  /** the boardwalk west from the arrival deck */
  walk1: { minX: -86, maxX: -73, minZ: -37, maxZ: -34 },
  /** …north, along the west side of the mud bank */
  walk2: { minX: -89, maxX: -86, minZ: -55, maxZ: -34 },
  /** a bay on its west side: the food web board */
  bayWeb: { minX: -93.5, maxX: -89, minZ: -47.5, maxZ: -41.5 },
  /** …west across the creek */
  walk3: { minX: -100, maxX: -89, minZ: -55, maxZ: -52 },
  /** the shelter, half way */
  shelter: { minX: -104, maxX: -96, minZ: -65, maxZ: -55 },
  /** …north from the shelter */
  walk4: { minX: -101.5, maxX: -98.5, minZ: -83, maxZ: -65 },
  /** a bay on its east side, among the prop roots: the osmosis bench */
  bayRoots: { minX: -98.5, maxX: -94, minZ: -76, maxZ: -70 },
  /** …west to the lookout */
  walk5: { minX: -108, maxX: -101.5, minZ: -83, maxZ: -80 },
  /** the lookout at the seaward end */
  lookout: { minX: -112, maxX: -104, minZ: -94, maxZ: -83 },
} as const satisfies Record<string, Rect>;

/** the works' open shed: a roof on posts over the east half of the works' floor, with a wall along the quay */
export const SHED = { minX: -66.5, maxX: -59, minZ: -54.6, maxZ: -40, eaves: 3.0, ridge: 3.9 };
/** the works outside the shed, standing in the mud north of the floor: where the water goes, in order */
export const TANK = { x: -63.6, z: -61.2, r: 3.3 };
export const BEDS = { minX: -72.6, maxX: -68.4, minZ: -63.4, maxZ: -56.2 };

/** the mud bank the first stretch of boardwalk goes round, with its pool: the heron's place */
export const POOL = { x: -80, z: -45, r: 4.2 };

/** the part's character */
export const RANGER = { id: 'mangrove-ranger', name: 'Ranger Nora', role: 'Mangrove ranger', x: -67.6, z: -33.9, yaw: 1.2 };

const WEST = -Math.PI / 2;
const EAST = Math.PI / 2;

/**
 * Where each exhibit stands, by station id. An exhibit's front faces the way its yaw says (0 = south) and its
 * ring lies 2.6 m in front. Each has 3 m of width and 1.2 m of depth behind its anchor.
 */
export const ANCHORS: Record<string, Anchor> = {
  /** 1. west edge of the food web bay. Faces east: the student looks west, over the board, at the mud and the sea. */
  'mangrove-food-web': { x: -92.7, y: 0, z: -44.5, yaw: EAST },
  /** 2. in the shelter, at its east side, just clear of the middle post. Faces west. */
  'mangrove-carbon': { x: -97.18, y: 0, z: -60, yaw: WEST },
  /** 3. east edge of the roots bay. Faces west: the student looks east, over the bench, into the prop roots. */
  'mangrove-roots': { x: -94.9, y: 0, z: -73, yaw: WEST },
  /** 4. in the works' shed, at the quay wall, south place. Faces west. */
  'mangrove-filter': { x: -60.2, y: 0, z: -44.6, yaw: WEST },
  /** 5. in the works' shed, at the quay wall, north place. Faces west. */
  'mangrove-still': { x: -60.2, y: 0, z: -50.6, yaw: WEST },
};
