// Where everything in the oceanarium stands, in metres. Plain numbers only: station data files read the anchors.
//
// The student comes down the quay from the Deep sea dock onto a forecourt. The building stands half on the land and
// half over the sea on piles (the land ends at x = -57). Through the front door in its north wall:
//   lobby         the posters, the water keeper, and the end window of the reef tank straight ahead
//   life support  behind the reef tank, on the land side, through the staff door that stands open in the lobby
//   gallery       west of the reef tank: its long window on one side, a window into the ocean tank on the other
//   night corner  the jellyfish, off the south end of the gallery
//   tunnel        from the south end of the gallery down through the ocean tank to the whale hall, 6 m lower
//   whale hall    under the sea terrace, wholly below the surface, with a window onto the real sea
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const SITE = LAYOUT.halls.find((h) => h.id === 'aqua')!;
export const NAME = SITE.name;
export const AREA: Area = SITE.area;
/** the opening in the wall round it */
export const GAP = { side: 'n' as const, from: -54.2, to: -48.2 };
/** a few steps inside the opening */
export const ENTRANCE = { x: -51.2, z: 38 };

/** the quay edge (land to the east, sea to the west) and the height of the sea's surface */
export const QUAY = -57;
export const SEA = -0.9;

/** The building above the ground: the outer faces of its walls, the height of the walls at the eaves, and the front door in the north wall. */
export const HALL = { minX: -81.8, maxX: -40, minZ: 46, maxZ: 89.8, eaves: 7.4, door: { from: -54.2, to: -48.2, height: 3.5 } } as const;

/** Rooms at the level of the quay: the inner faces of their walls. */
export const LOBBY: Area = { minX: -64.5, maxX: -40.5, minZ: 46.5, maxZ: 57 };
export const GALLERY: Area = { minX: -64.5, maxX: -56.5, minZ: 57, maxZ: 89.3 };
export const LIFE: Area = { minX: -49.8, maxX: -40.5, minZ: 57.4, maxZ: 75.4 };
export const NIGHT_CORNER: Area = { minX: -56, maxX: -40.5, minZ: 75.9, maxZ: 89.3 };
/** height of the ceilings over the rooms; higher over the reef tank and behind it, where people work above the water */
export const CEILING = 6.2;
export const HIGH_CEILING = 7.1;
/** the gallery's mouth, from the lobby: from x to x. The wall beside it hides the deep tank from the front door. */
export const MOUTH = { from: -64.5, to: -60, z: 57.2 } as const;

/** the staff door in the wall between the lobby and the life-support room, which stands open: from x to x */
export const STAFF_DOOR = { from: -45.6, to: -43.4, z: 57.2, height: 2.6 } as const;
/** the opening from the gallery into the night corner, in the gallery's east wall: from z to z */
export const NIGHT_DOOR = { from: 79.4, to: 83.6, x: -56.25, height: 3.2 } as const;

/** The reef tank: the inside of its glass, the sand at its foot and the surface of its water. */
export const REEF = { minX: -56.2, maxX: -50.2, minZ: 57.4, maxZ: 75.3, sand: 0.35, water: 4.7, glassTop: 4.4 } as const;
/** its windows into the life-support room, in the wall behind the stations: from z to z */
export const BACK_WINDOWS = [{ from: 62.35, to: 64.65 }, { from: 67.85, to: 70.15 }] as const;

/** The ocean tank: the inside of its walls, its floor and the surface of its water. */
export const OCEAN = { minX: -81.4, maxX: -65, minZ: 46.4, maxZ: 89.4, floor: -7.6, water: 5.6 } as const;
/** the gallery's window into it: from z to z, from y to y */
export const OCEAN_WINDOW = { from: 60, to: 75, bottom: 0.45, top: 4.4 } as const;

/**
 * The tunnel: a glass arch over a ramp. It leaves the gallery heading west, turns north through the middle of the
 * ocean tank and west again into the whale hall. `radius` is that of the middle line in both bends.
 */
export const TUNNEL = { startX: -64.5, startZ: 83.2, midX: -73.2, endX: -82, endZ: 57.6, radius: 6.5, half: 2.1, crown: 3.7, level: 1.6 } as const;

/** The whale hall, under the sea terrace: the inner faces of its walls, its floor and ceiling, and the window in its west wall. */
export const WHALE = { minX: -91.6, maxX: -82, minZ: 47, maxZ: 87, floor: -6, ceiling: -0.75, window: { from: 49, to: 85, bottom: -5.75, top: -1.2 } } as const;
/** the scale on its floor: a metre mark each metre, from the snout of a blue whale at z = from */
export const SCALE_LINE = { x: -87.4, from: 58, length: 27 } as const;

/** Over the life-support room: stairs along its east wall and a catwalk along its south wall to the rim of the reef tank, where the fish are fed. */
export const CATWALK = { y: 3.7, stairs: { minX: -42.2, maxX: -40.6, from: 63.4, to: 72.6 }, minZ: 73.5, maxZ: 75.4, feed: { x: -49.1, z: 74.4 } } as const;
/** the small tank of seahorses in the gallery's east wall, the crystal jellies' tank in the night corner's south wall */
export const SEAHORSES = { minX: -56.5, maxX: -55.7, minZ: 76.3, maxZ: 78.7, bottom: 1.0, top: 2.35 } as const;
export const JELLY_TANK = { minX: -51.6, maxX: -44.8, minZ: 88.1, maxZ: 89.3, bottom: 0.8, top: 3.2 } as const;
/** the tank of dangerous animals against the night corner's east wall, and its three cells from north to south: from z to z */
export const DANGER = { minX: -41.5, maxX: -40.52, minZ: 83.2, maxZ: 87.7, bottom: 0.98, top: 2.1 } as const;
export const DANGER_CELLS = [{ from: 83.28, to: 84.7 }, { from: 84.78, to: 86.12 }, { from: 86.2, to: 87.62 }] as const;
/** the moon jellies' three columns */
export const COLUMNS = { r: 1.05, bottom: 0.55, top: 4.3, at: [[-51.4, 80.4], [-47.4, 83.4], [-43.6, 79.8]] } as const;

/** Outdoors: the forecourt on the land, and the terrace on piles that runs along the front and over the whale hall. */
export const FORECOURT: Area = { minX: QUAY, maxX: AREA.maxX, minZ: AREA.minZ, maxZ: HALL.minZ };
export const TERRACE_NORTH: Area = { minX: AREA.minX, maxX: QUAY, minZ: 35, maxZ: HALL.minZ };
export const TERRACE_WEST: Area = { minX: AREA.minX, maxX: HALL.minX, minZ: HALL.minZ, maxZ: HALL.maxZ };

/**
 * Where each exhibit stands, by station id. The three stand in the life-support room, against the back wall of the reef
 * tank, and face east (the student looks west). Each has 3 m of solid wall behind it, with a window into the back of the
 * tank on one side or both; 1.4 m from its origin to that wall, and more than 6 m of free floor in front. The ceiling is
 * at 6.2 m. The ring is 2.6 m in front.
 */
const EAST = Math.PI / 2;
export const ANCHORS: Record<string, Anchor> = {
  /** 1. nearest the staff door */
  'aqua-filter': { x: -48.4, y: 0, z: 60.75, yaw: EAST },
  /** 2. in the middle */
  'aqua-ph': { x: -48.4, y: 0, z: 66.25, yaw: EAST },
  /** 3. at the south end */
  'aqua-minerals': { x: -48.4, y: 0, z: 71.75, yaw: EAST },
};
/** the display with three gauges, 'aqua-tank-health', on the life-support room's south wall, facing the staff door */
export const TANK_HEALTH = { id: 'aqua-tank-health', x: -45.2, y: 2.4, z: 75.32, yaw: Math.PI, w: 3.6, h: 1.95 } as const;

/** the part's two characters: the water keeper beside the reef tank's end window, and a volunteer at the poster wall */
export const KEEPER = { id: 'aqua-keeper', name: 'Encik Farid', role: 'Aquarist', x: -48.4, z: 55.6, yaw: Math.PI + 0.5 } as const;
export const SPOTTER = { id: 'aqua-spotter', name: 'Hana', role: 'Junior volunteer', x: -60.6, z: 50.9, yaw: Math.PI / 2 + 0.6 } as const;
