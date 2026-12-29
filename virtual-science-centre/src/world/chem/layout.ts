// Where everything in the Chemistry works stands, in metres. Plain numbers only: station data files read the anchors.
//
// The ground is 38 m wide (x -16 to 22) and 65.8 m deep (z -105 to -39.2). The student walks in from the
// concourse through the opening in the south side and crosses, from south to north:
//   the court (z -58 to -39.2), open to the sky, whose floor is a giant Periodic Table;
//   the teaching laboratory (the room is x -6.6 to 12.6, z -79.6 to -58.4), entered by its front door from
//   the court and left by the big doors in its north wall;
//   the plant yard (z -105 to -80.2), with the fractionating column, its furnace and stack and the pipe rack.
// The strips either side of the laboratory are fenced off: trees to the west, the tank farm to the east.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const PART = LAYOUT.halls.find((h) => h.id === 'chem')!;

export const NAME: string = PART.name;
/** the level ground this part stands on */
export const AREA: Area = PART.area;
/** the opening in the south side, where the way from the concourse comes in */
export const GAP = { side: 's', from: -0.65, to: 6.65 } as const;
/** where the path from the campus arrives */
export const ENTRANCE = { x: 3, z: -43.5 };

/** The laboratory: the room between the inner faces of its walls. The walls are `wall` thick, outside these. */
export const LAB = {
  minX: -6.6,
  maxX: 12.6,
  minZ: -79.6,
  maxZ: -58.4,
  wall: 0.4,
  /** height of the ceiling, and of the top of the parapet outside */
  height: 5,
  parapet: 5.6,
  /** the front door, in the south wall: open from x to x, this high */
  door: { from: 1, to: 5, height: 3.2 },
  /** the big doors onto the yard, in the north wall */
  yardDoor: { from: 0, to: 6, height: 4.2 },
  /** the two rows of island benches: the middle of each row in x, and each bench as [from z, to z] */
  islandX: [0.1, 5.9],
  islands: [
    [-66.8, -62.2],
    [-73.3, -68.7],
  ],
  /** the two slots in the roof that let the sun in, each from x to x; they run from z to z */
  skylights: [
    [-0.9, 1.1],
    [4.9, 6.9],
  ],
  skylightZ: [-76, -62],
  /** the fume cupboard, against the north wall beside the gas tests station */
  fume: { minX: -6.0, maxX: -3.9, depth: 0.9 },
} as const;

/**
 * The Periodic Table on the floor of the court. Tiles are `tile` metres square. Group 1 is the westernmost
 * column and period 1 the northernmost row, so the table reads the right way up to someone walking in from the
 * concourse. Rows 8 and 9 are the lanthanoids and actinoids, set `gap` metres south of period 7.
 */
export const TABLE = {
  tile: 1.2,
  /** the west edge of Group 1 and the north edge of period 1 */
  minX: -7.8,
  minZ: -56.4,
  gap: 0.6,
  /** room round the tiles for the group and period numbers */
  margin: 0.7,
} as const;

/** The middle of a tile of the floor table, by row (1 to 9) and column (1 to 18). */
export function tileCentre(row: number, column: number): { x: number; z: number } {
  return { x: TABLE.minX + (column - 0.5) * TABLE.tile, z: TABLE.minZ + (row - 0.5) * TABLE.tile + (row > 7 ? TABLE.gap : 0) };
}

/**
 * The fractionating column in the yard. Its seven draw-offs leave its east side at the heights in `levels`,
 * from the bottom (bitumen) to the top (petroleum gas), `pitch` metres apart.
 */
export const COLUMN = {
  x: 7.5,
  z: -95.5,
  radius: 1.2,
  /** height of the top of the shell, under its domed head */
  top: 11.4,
  levels: [1.5, 3.0, 4.5, 6.0, 7.5, 9.0, 10.5],
  /** each draw-off runs east to a riser this far from the column's middle */
  riser: 3.7,
  /** the middle of the sight glass on each draw-off, east of the column's middle, and its radius */
  glass: 2.35,
  glassRadius: 0.42,
} as const;

/** The furnace that heats the crude oil, west of the column, and its stack. */
export const FURNACE = { x: 3.1, z: -96.1, w: 2.6, d: 2.4, h: 3.2, stackX: 2.5, stackZ: -98.1, stackTop: 19 } as const;

/** The three storage tanks in the east strip: their middles, radius and height. */
export const TANKS = { x: 17.6, zs: [-62.6, -69.1, -75.6], radius: 2.5, height: 5.2 } as const;

/** The pipe rack: it runs north from the tank farm to the column's riser, with its pipes this high. */
export const RACK = { x: 14.8, fromZ: -78, toZ: -97.5, y: 4.4 } as const;

/**
 * The ammonia plant in the east of the yard, past the pipe rack from the fractionating column: the middle of its slab,
 * and the slab's size. Its front faces south. The control desk (chem-ammonia) stands south of it, against the east edge.
 */
export const AMMONIA = { x: 18.95, z: -99.4, w: 5.5, d: 4.4 } as const;

/** Mdm Siti, the works chemist, waits in the court beside the way in. */
export const CHEMIST = { id: 'chem-chemist', name: 'Mdm Siti', role: 'Works chemist', x: 6.2, z: -42.3, yaw: -0.7 } as const;

const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;

/** The challenge post of the game "End point": against the west wall of the laboratory, just past the titration bench. */
export const CHALLENGE = { id: 'end-point', x: -5.5, z: -66.5, yaw: EAST } as const;

/** The challenge post of the game "Run the ammonia plant": in the yard, on the way to the plant. */
export const PLANT_POST = { id: 'ammonia-plant', x: 17.2, z: -87.4, yaw: 0 } as const;

/**
 * Where each exhibit stands: its origin on the floor and the way it faces (yaw 0 faces south). An exhibit is
 * built round its own origin with the visitor on its +z side; its ring lies 2.6 m in front.
 *
 * In the laboratory an exhibit's origin is 1.25 m from the wall behind it, so it may reach back to z = -1.2
 * in its own space, and 1.5 m either side (the titration bench is 2 m either side). The island benches and
 * their stools begin 3.9 m in front of the origin.
 */
export const ANCHORS: Record<string, Anchor> = {
  // on the west wall of the laboratory, facing east
  'chem-titration': { x: -5.35, y: 0, z: -63.5, yaw: EAST },
  'chem-ion-tests': { x: -5.35, y: 0, z: -70.5, yaw: EAST },
  // on the north wall, facing south, with the fume cupboard on its right-hand side (to the west)
  'chem-gas-tests': { x: -2.2, y: 0, z: -78.35, yaw: 0 },
  // on the east wall, facing west
  'chem-rates': { x: 11.35, y: 0, z: -63.5, yaw: WEST },
  'chem-electroplating': { x: 11.35, y: 0, z: -70.5, yaw: WEST },
  // on the island benches, whose tops are 0.92 m up: two to a bench, back to back with nothing behind them, facing the
  // middle aisle. The origin is on the floor under the middle of the bench; there is 2.2 m of bench for each
  'chem-filtration': { x: 0.1, y: 0, z: -63.35, yaw: EAST, ring: [0, 1.9] },
  'chem-simple-distillation': { x: 0.1, y: 0, z: -65.65, yaw: EAST, ring: [0, 1.9] },
  'chem-fractional-distillation': { x: 0.1, y: 0, z: -69.85, yaw: EAST, ring: [0, 1.9] },
  'chem-sublimation': { x: 0.1, y: 0, z: -72.15, yaw: EAST, ring: [0, 1.9] },
  'chem-paper-chromatography': { x: 5.9, y: 0, z: -63.35, yaw: WEST, ring: [0, 1.9] },
  'chem-tlc': { x: 5.9, y: 0, z: -65.65, yaw: WEST, ring: [0, 1.9] },
  'chem-separating-funnel': { x: 5.9, y: 0, z: -69.85, yaw: WEST, ring: [0, 1.9] },
  'chem-metals': { x: 5.9, y: 0, z: -72.15, yaw: WEST, ring: [0, 1.9] },
  // on the east wall, facing west, in its north corner
  'chem-flame-tests': { x: 11.35, y: 0, z: -76.6, yaw: WEST },
  // in the yard, 4 m south of the middle of the column, facing south
  'chem-fractions': { x: COLUMN.x, y: 0, z: COLUMN.z + 4, yaw: 0 },
  // in the yard, level with the column station and west of the furnace, under a shelter of its own, facing south
  'chem-electrolysis': { x: -5, y: 0, z: COLUMN.z + 4, yaw: 0 },
  // in the yard, south of the ammonia plant with its back to the east edge, facing west. It looks between two posts of the pipe rack
  'chem-ammonia': { x: 21.15, y: 0, z: -91.1, yaw: WEST, ring: [0, 2.3] },
  // in the west of the yard, beside the electrolysis shelter, facing east
  'chem-voltage': { x: -11.7, y: 0, z: -88.6, yaw: EAST, ring: [0, 2] },
  'chem-balloons': { x: -11.7, y: 0, z: -94.4, yaw: EAST, ring: [0, 2] },
  // in the court, west of Group 1 of the floor table and level with sodium, facing east
  'chem-periodic-floor': { x: -11.9, y: 0, z: tileCentre(3, 1).z, yaw: EAST },
};
