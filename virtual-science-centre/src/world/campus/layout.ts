// Where everything on the campus sits, in metres. +x is east, +z is south. Both the grey-box campus and the
// finished one build from these numbers, so quests, stations and tests keep working when the art changes.
import type { Anchor } from '../../core/types';

export const LAYOUT = {
  /** walkable area; a hedge or wall closes every side */
  bounds: { minX: -38, maxX: 38, minZ: -19, maxZ: 34 },
  /** the player starts on the forecourt a few steps out of the entrance, facing south */
  spawn: { x: 0, z: -11.5, yaw: 0 },
  /** entrance building: the front wall is at z = front, with the doors in the middle */
  building: { x: 0, front: -19, width: 30, depth: 12, height: 9 },
  /** paved forecourt */
  plaza: { minX: -13, maxX: 13, minZ: -19, maxZ: -1 },
  /** centre sign with the campus map */
  totem: { x: 0, z: -7 },
  /** east-west promenade, 4 m wide, running on to the hangar in the east and the dock in the west */
  promenade: { minX: -36, maxX: 36, minZ: -1, maxZ: 3 },
  /** main path south to the launch pad, 4 m wide */
  mainPath: { minX: -2, maxX: 2, minZ: 3, maxZ: 31 },
  /** herb garden and playground, either side of the main path, with a short link path each at z = 15 */
  garden: { minX: -28, maxX: -5, minZ: 6, maxZ: 24 },
  playground: { minX: 5, maxX: 28, minZ: 6, maxZ: 24 },
  linkZ: 15,
  /** seesaw pivot; the beam runs east-west */
  seesaw: { x: 15, z: 13 },
  /** the seesaw station's camera looks north at the beam from here */
  seesawShot: { position: [15, 2.1, 19.8], target: [15, 0.95, 13], fov: 42 },
  /** the seesaw station's ring, south-west of the beam so the player stands clear of the camera's view */
  seesawRing: { x: 10.4, z: 14.6 },
  /** the challenge post for the Balance rush mini-game, east of the beam and clear of the station camera's view */
  challenge: { id: 'balance-rush', x: 19.8, z: 15.2 },
  /** the class leaderboard screen on the forecourt, west of the totem, facing the entrance */
  leaderboard: { x: -3.6, z: -8.2, yaw: Math.PI - 0.45 },
  swing: { x: 23, z: 18 },
  hotBench: { x: 9, z: 9 },
  /**
   * The three halls. x and z are where each path leaves the campus through a gap in the hedge (7.3 m wide to
   * the east and west, between z = -2.65 and 4.65; 7.3 m wide to the south, between x = -3.65 and 3.65).
   * `area` is the level ground the hall stands on. To the west the land ends at the quay, x = -57; the sea lies beyond.
   */
  halls: [
    { id: 'plane', name: 'Aviation hangar', x: 38.6, z: 1, yaw: -Math.PI / 2, area: { minX: 39.2, maxX: 113, minZ: -31, maxZ: 33 } },
    { id: 'rocket', name: 'Launch pad', x: 0, z: 34.6, yaw: Math.PI, area: { minX: -36, maxX: 36, minZ: 35.2, maxZ: 105 } },
    { id: 'ocean', name: 'Deep sea dock', x: -38.6, z: 1, yaw: Math.PI / 2, area: { minX: -113, maxX: -39.2, minZ: -31, maxZ: 33 } },
  ],
  npcs: [
    { id: 'guide', name: 'Kai', role: 'Centre guide', x: 2.8, z: -8.2, yaw: -0.5 },
    { id: 'gardener', name: 'Mr Rahim', role: 'Gardener', x: -12.5, z: 10.5, yaw: 0.9 },
  ],
  /** herb beds for the herb hunt; ids match the quest data */
  herbs: [
    { id: 'pandan', name: 'Pandan', x: -22, z: 10 },
    { id: 'butterfly-pea', name: 'Butterfly pea', x: -25, z: 18 },
    { id: 'lemongrass', name: 'Lemongrass', x: -17, z: 21 },
    { id: 'mint', name: 'Mint', x: -10, z: 19 },
    { id: 'laksa-leaf', name: 'Laksa leaf', x: -17.5, z: 14 },
  ],
} as const;


/**
 * Where each outdoor exhibit stands, by station id (the seesaw is older than this list and has its own
 * entries above). A station's ring position is `ringOf(CAMPUS_ANCHORS[id])`.
 */
export const CAMPUS_ANCHORS: Record<string, Anchor> = {
  /** the hand generator on the east side of the forecourt, its handle towards the middle (the pool is on the west side) */
  'campus-generator': { x: 6.8, y: 0, z: -12.6, yaw: -Math.PI / 2 },
  /** playground */
  'campus-swing': { x: 23.4, y: 0, z: 18.6, yaw: -Math.PI / 2, ring: [-3.5, 0.3] },
  'campus-hot-bench': { x: 8.1, y: 0, z: 8.6, yaw: 0, ring: [2.9, 1.3] },
  /** herb garden and pond */
  'campus-butterfly-pea': { x: -9.6, y: 0, z: 10.6, yaw: 0 },
  'campus-pandan': { x: -19.9, y: 0, z: 7.4, yaw: 0, ring: [0.9, 2.3] },
  'campus-pond': { x: -22.9, y: 0, z: 15.2, yaw: 0 },
};
