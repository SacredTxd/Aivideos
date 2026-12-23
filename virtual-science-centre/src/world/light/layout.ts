// Where everything in the Light and sound hall stands, in metres. Plain numbers only: station data files read the anchors.
//
// One flat-roofed building stands in the middle of the ground, its door facing the opening onto the concourse.
// Inside are three rooms:
//   the gallery of light   the whole south half: bright, with a wall of mirrors, a prism and the optical bench
//   the laser room         the north-west quarter: dark. It is reached through a light-lock, a doorway at the west
//                          end of the gallery's north wall and a passage that doubles back behind a screen wall,
//                          so that no daylight shines straight in
//   the sound gallery      the north-east quarter, through a wide arch: the wave machine, strings and chimes
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const PART = LAYOUT.halls.find((h) => h.id === 'light')!;
export const NAME: string = PART.name;
/** the level ground this part stands on */
export const AREA: Area = PART.area;
/** the opening onto the north concourse, 7.3 m wide, in the middle of the south side */
export const GAP = { side: 's', from: 45.35, to: 52.65 } as const;
/** where the path arrives, a few steps inside the opening */
export const ENTRANCE = { x: 49, z: -43.5 };

/** The building. The numbers are the centre lines of its outer walls. */
export const HALL = {
  minX: 36,
  maxX: 62,
  minZ: -88,
  maxZ: -47,
  /** thickness of every wall */
  wall: 0.4,
  /** height of the ceiling, and of the top of the parapet outside */
  ceiling: 5,
  top: 5.9,
  /** the way in, in the south wall */
  door: { from: 46, to: 52, height: 3.6 },
  /** the wall between the gallery of light and the two rooms behind it */
  divide: -66.5,
  /** the wall between the laser room (west of it) and the sound gallery (east of it) */
  split: 49,
  /** the light-lock's doorway, in the dividing wall */
  lock: { from: 37.2, to: 39.8, height: 2.8 },
  /** the screen wall inside the laser room: it runs from the west wall to `toX`, and the passage behind it opens into the room east of that */
  screen: { z: -69.6, toX: 44.6, thick: 0.3 },
  /** the arch into the sound gallery, in the dividing wall */
  arch: { from: 51.5, to: 59.5, height: 3.7 },
} as const;

/** The rooms as boxes of clear floor, for lighting and for telling where the student is. */
export const ROOMS = {
  gallery: { minX: HALL.minX + 0.2, maxX: HALL.maxX - 0.2, minZ: HALL.divide + 0.2, maxZ: HALL.maxZ - 0.2 },
  /** the passage of the light-lock, between the dividing wall and the screen wall */
  lock: { minX: HALL.minX + 0.2, maxX: HALL.split - 0.2, minZ: HALL.screen.z + 0.15, maxZ: HALL.divide - 0.2 },
  laser: { minX: HALL.minX + 0.2, maxX: HALL.split - 0.2, minZ: HALL.minZ + 0.2, maxZ: HALL.screen.z - 0.15 },
  sound: { minX: HALL.split + 0.2, maxX: HALL.maxX - 0.2, minZ: HALL.minZ + 0.2, maxZ: HALL.divide - 0.2 },
} as const;

/** The prism in the gallery: a lamp on a plinth, the prism on another, and the spectrum it throws across the floor. */
export const PRISM = {
  lamp: { x: 53.0, z: -61.85 },
  prism: { x: 55.2, z: -60.4 },
  /** where the middle of the band of colours meets the floor, and how long the band is */
  band: { x: 57.3, z: -54.2, length: 2.3 },
  /** height of the beam above the floor */
  y: 1.25,
} as const;

/** The mirror wall of the game "Beam maze": the middle of its board, on the dark side of the screen wall, and the post beside it. */
export const MAZE = { x: 40.7, y: 1.86 } as const;
export const CHALLENGE = { id: 'beam-maze', x: 43.7, z: -70.45, yaw: Math.PI } as const;

/** Who looks after the lasers: just inside the door, on the left. */
export const KEEPER = { id: 'light-keeper', name: 'Mr Daniel', role: 'Laser technician', x: 45.3, z: -51.6, yaw: 0.72 } as const;

/**
 * Where each exhibit stands, by station id. Every one has clear floor for an exhibit 3 m wide and about 1.8 m
 * deep with its back to a wall, and its ring 2.6 m in front.
 *
 * Laser room (dark): light-mirrors against the west wall, light-refraction against the north wall,
 * light-fibre against the east wall. Gallery of light (bright): light-lens against the west wall,
 * light-spectrum against the south wall beside the band of colours from the prism, light-prism at the west end of
 * the south wall, light-ripple against the north wall. Sound gallery (bright): light-waves along the west wall
 * (the wave machine is 4.6 m long), light-sound-scope against the north wall under the oscilloscope screen,
 * light-string against the east wall.
 */
export const ANCHORS: Record<string, Anchor> = {
  'light-mirrors': { x: 37.75, y: 0, z: -79, yaw: Math.PI / 2 },
  'light-refraction': { x: 42.5, y: 0, z: -86.55, yaw: 0 },
  'light-fibre': { x: 47.45, y: 0, z: -79, yaw: -Math.PI / 2 },
  'light-lens': { x: 37.4, y: 0, z: -56.5, yaw: Math.PI / 2 },
  'light-waves': { x: 50.45, y: 0, z: -76.5, yaw: Math.PI / 2, ring: [0, 2.9] },
  'light-sound-scope': { x: 55.5, y: 0, z: -86.55, yaw: 0 },
  'light-spectrum': { x: 57.3, y: 0, z: -48.5, yaw: Math.PI },
  /** gallery of light: against the south wall, west of the door */
  'light-prism': { x: 41, y: 0, z: -48.4, yaw: Math.PI },
  /** gallery of light: against the north wall, west of the arch */
  'light-ripple': { x: 47.2, y: 0, z: -65.0, yaw: 0 },
  /** sound gallery: against the east wall, facing west */
  'light-string': { x: 60.6, y: 0, z: -76, yaw: -Math.PI / 2 },
};
