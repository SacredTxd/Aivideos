// Where everything in the stargazers' camp stands, in metres. Plain numbers only: station data files read the anchors.
//
// The student comes in from the Arrival plaza at the north side and walks south to a ring of loungers round a low red
// lantern. The tents stand to the west, where the beach walk comes in, and the singing place to the south-west, looking
// out to a rock face 85 m off.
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
 * The place to lie back and look up, straight ahead of whoever comes in: loungers on a circle of radius `loungers` with
 * their feet towards a low red lantern, on a trodden patch of radius `circle`.
 */
export const REST = { x: 69, z: 98, loungers: 3.3, circle: 5.4 } as const;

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
  /** 1. on the grass south-west of the loungers. Faces north: the student looks south, towards the rock face. */
  'camp-singing': { x: SINGING.x, y: 0, z: SINGING.z, yaw: Math.PI },
  /** 2. on the deck on top of the hill (its floor is at y = HILL.y). Faces west: the student looks east, where Orion rises on a December evening. */
  'camp-stargazing': { x: HILL.x + 1.2, y: HILL.y, z: HILL.z, yaw: -Math.PI / 2 },
  /** 3 to 7. along the path round the hill's foot, clockwise on the map from the north-west; all face the hill */
  'camp-planets': onLoop(-120),
  'camp-star-life': onLoop(-60),
  'camp-big-bang': onLoop(0),
  'camp-dark-matter': onLoop(60),
  'camp-zodiac': onLoop(120),
};

/** the challenge post, where the path reaches the hill */
export const POSTS = {
  stars: { id: 'star-names', x: 85.2, z: 105.6, yaw: -Math.PI / 2 },
} as const;

/** who looks after the camp and its telescope */
export const ASTRONOMER = { id: 'camp-astronomer', name: 'Dr Lin Wei', role: 'Astronomer', x: 84.6, z: 97.4, yaw: -Math.PI / 2 - 0.2 } as const;
