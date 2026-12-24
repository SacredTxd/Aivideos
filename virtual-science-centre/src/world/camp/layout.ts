// Where everything in the stargazers' camp stands, in metres. Plain numbers only: station data files read the anchors.
//
// The student comes in from the Arrival plaza at the north side and walks south to the fire. The tents stand to the
// west, the choir's stage behind the fire, and the singing place south-west of it, looking out to a rock face 85 m off.
// To the east, away from the lamps, lies the star hill: a low mound with a deck on top for the telescope. A path with
// low red lamps goes round its foot, and five exhibits stand along the outside of that path, each facing the hill,
// so that a student at one of them looks outwards at the trees and the dark sky.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const SITE = LAYOUT.halls.find((h) => h.id === 'camp')!;
export const NAME = SITE.name;
export const AREA: Area = SITE.area;
/** the opening in the wall round it */
export const GAP = { side: 'n' as const, from: 66, to: 72 };
/** a few steps inside the opening */
export const ENTRANCE = { x: 69, z: 85 };

/**
 * The campfire, straight ahead of whoever comes in. The log benches stand on a circle of radius `benches` round it,
 * and a bed of embers for the poker runs out `bed` metres towards the west.
 */
export const FIRE = { x: 69, z: 98, benches: 5.2, circle: 6.6, bed: 0.95 } as const;

/** the choir's stage south of the fire: a low timber platform whose top is one easy step up */
export const STAGE = { minX: 64.6, maxX: 73.4, minZ: 109.6, maxZ: 113.8, y: 0.14 } as const;
/** the frame of eight hanging chime bars on the stage; the visitor stands on its north side and looks south */
export const CHIMES = { x: 69.3, z: 111.9, yaw: Math.PI } as const;

/**
 * The star hill: a round mound of radius `foot`, level on top out to radius `top`, where a timber deck lies at height
 * `y`. The slope between them can be walked up from any side; the path goes up on the west side.
 */
export const HILL = { x: 96, z: 101, foot: 9.6, top: 4.3, y: 1.3 } as const;
/** the path round the hill's foot: the rings of its five stations lie on the middle of it */
export const LOOP = { r: 10.4, width: 2.2 } as const;
/** how far from the middle of the hill the five exhibits on its path stand */
const ROUND = 13;
/** An exhibit outside the path round the hill, facing the hill. The angle is from east, in degrees, turning to the south. */
const onLoop = (degrees: number): Anchor => {
  const a = (degrees * Math.PI) / 180;
  const at = (v: number): number => Math.round(v * 1000) / 1000;
  return { x: at(HILL.x + Math.cos(a) * ROUND), y: 0, z: at(HILL.z + Math.sin(a) * ROUND), yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) };
};

/** where the clap boards are struck, and the rock face that sends the sound back: `distance` metres due south of them */
export const ECHO = { x: 56, z: 106.9, distance: 85 } as const;
/** the origin of the singing station, a little in front of the clap boards */
const SINGING = { x: ECHO.x, z: 106 };

/** Where each exhibit stands, by station id. Each has 3 m of width, 1.2 m behind its origin and 3 m in front. */
export const ANCHORS: Record<string, Anchor> = {
  /** 1. the fire itself. Faces north, the way the student comes in. */
  'camp-campfire': { x: FIRE.x, y: 0, z: FIRE.z, yaw: Math.PI },
  /** 2. on the grass south-west of the fire. Faces north: the student looks south, towards the rock face. */
  'camp-singing': { x: SINGING.x, y: 0, z: SINGING.z, yaw: Math.PI },
  /** 3. on the deck on top of the hill (its floor is at y = HILL.y). Faces west: the student looks east, where Orion rises on a December evening. */
  'camp-stargazing': { x: HILL.x + 1.2, y: HILL.y, z: HILL.z, yaw: -Math.PI / 2 },
  /** 4 to 8. along the path round the hill's foot, clockwise on the map from the north-west; all face the hill */
  'camp-planets': onLoop(-120),
  'camp-star-life': onLoop(-60),
  'camp-big-bang': onLoop(0),
  'camp-dark-matter': onLoop(60),
  'camp-zodiac': onLoop(120),
};

/** the challenge posts: Campfire choir beside the stage, Star names where the path reaches the hill */
export const POSTS = {
  choir: { id: 'campfire-choir', x: 74.6, z: 108.4, yaw: Math.PI },
  stars: { id: 'star-names', x: 85.2, z: 105.6, yaw: -Math.PI / 2 },
} as const;

/** the people of the camp */
export const LEADER = { id: 'camp-leader', name: 'Mr Zain', role: 'Camp leader', x: 73.2, z: 94.9, yaw: Math.PI + 0.75 } as const;
export const ASTRONOMER = { id: 'camp-astronomer', name: 'Dr Lin Wei', role: 'Astronomer', x: 84.6, z: 97.4, yaw: -Math.PI / 2 - 0.2 } as const;
export const SINGER = { id: 'camp-singer', name: 'Aisyah', role: 'Choir singer', x: 67.0, z: 111.7, yaw: Math.PI + 0.3 } as const;
