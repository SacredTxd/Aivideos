// Where everything in the Infinity Hotel stands, in metres. Plain numbers only: station data files read the anchors.
//
// A garden court with a fountain lies in front (the west), entered from the Arrival plaza. The hotel fills the ground
// behind it. Its axis runs east along z = 63: the front door, the tall lobby, and straight ahead the corridor whose
// doors run on for ever (it shrinks towards one point, so all of it fits in 10.8 m). Rooms on the ground floor:
//   north front  the student's own room, with a window on the court      north back  the pantry and the laundry
//   south front  the lounge                                              south back  the mattress room
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const SITE = LAYOUT.halls.find((h) => h.id === 'hotel')!;
export const NAME = SITE.name;
export const AREA: Area = SITE.area;
/** the opening in the wall round it */
export const GAP = { side: 'w' as const, from: 60, to: 66 };
/** a few steps inside the opening */
export const ENTRANCE = { x: 82, z: 63 };
/** the line the court, the front door, the lobby and the endless corridor lie on */
export const AXIS = 63;

/** The building, to the inner faces of its outer walls. */
export const HOTEL = {
  minX: 90.7,
  maxX: 112.5,
  minZ: 48.3,
  maxZ: 77.7,
  /** thickness of the outer walls and of the walls between the rooms */
  wall: 0.3,
  /** the ceilings of the rooms, and of the lobby, which is two floors high */
  ceiling: 4.6,
  /** the front door */
  door: { from: 61.2, to: 64.8, height: 3.3 },
} as const;

/** The lobby, wall to wall. Its back wall has an arch at each end, with the corridor's mouth between them. */
export const LOBBY = {
  minX: 90.7,
  maxX: 101.3,
  minZ: 57.2,
  maxZ: 68.8,
  ceiling: 8.8,
  /** the ways out of it, each from one end of its opening to the other: into the student's room, the lounge, the service rooms, the corridor and the mattress room */
  guestDoor: { from: 92, to: 93.5, height: 2.7 },
  loungeArch: { from: 91.3, to: 94.1, height: 3.2 },
  serviceArch: { from: 57.5, to: 59.9, height: 3.2 },
  corridor: { from: 60.6, to: 65.4, height: 4.2 },
  mattressArch: { from: 66.1, to: 68.5, height: 3.2 },
} as const;

/** The rooms, to the inner faces of their walls. */
export const ROOMS = {
  /** the student's own room */
  guest: { minX: 90.7, maxX: 99.4, minZ: 48.3, maxZ: 56.9 },
  /** pantry and laundry share a passage at their open south side; a wall stands between them */
  pantry: { minX: 101.6, maxX: 106.8, minZ: 48.3, maxZ: 54.6 },
  laundry: { minX: 107.1, maxX: 112.5, minZ: 48.3, maxZ: 54.6 },
  service: { minX: 101.6, maxX: 112.5, minZ: 48.3, maxZ: 60.2 },
  lounge: { minX: 90.7, maxX: 101.3, minZ: 69.1, maxZ: 77.7 },
  mattress: { minX: 101.6, maxX: 112.5, minZ: 65.8, maxZ: 77.7 },
} as const;

/** The arcade along the front, and the tower over the door: its outer face, and where the tower stands along z. */
export const FRONT = { arcade: 88.2, face: 90.4, tower: { from: 58, to: 68 } } as const;
/** The windows of the ground floor's front, open to the air behind their shutters: from z to z, two to each room. */
export const WINDOWS = [
  { from: 48.9, to: 50.5 },
  { from: 52.2, to: 53.8 },
  { from: 58.8, to: 60.4 },
  { from: 65.6, to: 67.2 },
  { from: 72.2, to: 73.8 },
  { from: 75.5, to: 77.1 },
] as const;
export const SILL = { y: 0.75, head: 3 } as const;

/** The fountain in the court. */
export const FOUNTAIN = { x: 84.6, z: AXIS, r: 1.5 } as const;

/** The student's bed: the middle of it, its head at the east wall, and the spot beside it where they wake up. */
export const BED = { x: 98.2, z: 52, w: 1.7, l: 2.2, wake: { x: 95.2, z: 53.6, yaw: -Math.PI / 2 } } as const;

/** The night manager, behind the reception desk on the lobby's south side. */
export const MANAGER = { id: 'hotel-manager', name: 'Mr Raj', role: 'Night manager', x: 97.2, z: 68.05, yaw: Math.PI } as const;
export const DESK = { x: 97.2, z: 67.05, w: 3.2, d: 0.7 } as const;

/** The spiral staircase in the lobby: the foot of its middle line, the radius of its first turn, and the point it climbs towards. */
export const STAIR = { x: 97.4, z: 59.3, r: 1.65, top: 8.5 } as const;

/**
 * Where each exhibit stands: its origin on the floor and the way its front faces (yaw 0 faces south, yaw pi faces
 * north, yaw -pi/2 faces west). The ring is 2.6 m in front unless `ring` says otherwise. The television, the fridge
 * and the washing machine each have 3 m of width, 1.2 m to the wall behind and at least 4.5 m clear in front.
 */
export const ANCHORS: Record<string, Anchor> = {
  // 1, the mouth of the endless corridor, at the back of the lobby. The corridor itself is the exhibit
  'hotel-hilbert': { x: 101.3, y: 0, z: AXIS, yaw: -Math.PI / 2 },
  // 2, three beds in a row along the south wall of the mattress room
  'hotel-bed': { x: 107.05, y: 0, z: 76.4, yaw: Math.PI },
  // 3, against the south wall of the lounge
  'hotel-tv': { x: 96, y: 0, z: 76.5, yaw: Math.PI },
  // 4, against the north wall of the pantry
  'hotel-fridge': { x: 104.2, y: 0, z: 49.5, yaw: 0 },
  // 5, against the north wall of the laundry
  'hotel-washing-machine': { x: 109.8, y: 0, z: 49.5, yaw: 0 },
};
