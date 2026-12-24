// Where everything in the Aviation hangar stands, in metres. Plain numbers only: station data files read the anchors.
//
// The hangar stands east of the campus with its door open to the west. A passenger jet is parked inside, nose
// to the door. The jet is a museum walk-through: about a third larger than a real single-aisle jet, so there is
// room to walk and to stand at the exhibits in its cabin.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

/** the level ground this hall stands on */
export const AREA: Area = LAYOUT.halls[0].area;
/** where the path from the campus arrives */
export const ENTRANCE = { x: 43, z: 1 };

/** The hangar building. Its door, in the west wall, is open between doorMinZ and doorMaxZ. */
export const HANGAR = {
  minX: 53,
  maxX: 111.5,
  minZ: -27,
  maxZ: 29,
  /** height of the walls and of the roof's ridge, which runs east to west above z = 1 */
  eave: 12,
  ridge: 18,
  doorMinZ: -21,
  doorMaxZ: 23,
  doorHeight: 11.5,
  /** the door's leaves are shut from doorMinZ to here; the way in is from here to doorMaxZ */
  openMinZ: 13.5,
  /** a side door in the south wall, onto the green in front of the hotel: from x to x */
  side: { from: 76.2, to: 80.2, height: 3.4 },
} as const;

/** The gap between the trees on the west side of the grounds, where the promenade comes in: from z to z. */
export const GATE = { from: -2.65, to: 4.65 } as const;

/**
 * The jet. Its own coordinates: X runs from the nose tip (0) back to the tail (length), Z is sideways and
 * positive to port (the left side, which faces south here), y is the height above the hangar floor.
 * World position = (x + X, y, z + Z): the nose points west, at the hangar door.
 */
export const JET = {
  x: 58,
  z: 1,
  /** height of the fuselage's centre line, and its radius */
  cy: 4.6,
  radius: 2.6,
  length: 46,
  /** the nose tapers up to here and the tail tapers from here; between them the fuselage is a plain tube */
  noseEnd: 5.5,
  tailStart: 35.5,
  /** the cabin floor, below the centre line */
  floorDrop: 0.85,
  /** the cabin runs between these two walls */
  cabinStart: 5.6,
  cabinEnd: 35.4,
  /** the two doors, both to port; an airstair stands at each */
  doors: [
    { from: 6.0, to: 7.4 },
    { from: 32.0, to: 33.4 },
  ],
  /** how high a door is above the cabin floor */
  doorHeight: 2.1,
  /** cabin windows: the first one's centre, how far apart they are and how many there are along each side */
  windowFirst: 8.2,
  windowPitch: 1.0,
  windowCount: 24,
  /** the large viewing window over the starboard wing */
  viewWindow: { from: 16.3, to: 19.1, bottom: 0.75, top: 1.95 },
  /** engines hang under the wings this far either side of the centre line, with their intakes at engineX */
  engineZ: 6.8,
  engineX: 12.6,
  engineY: 2.3,
  /** how far the airstairs reach out from the centre line */
  stairsEnd: 10.3,
  /** the top of each airstair is covered as far out as this: a canopy with solid sides */
  canopyEnd: 5.6,
  /** partitions with an opening for the aisle stand between the doors and the bays */
  partitions: [7.7, 31.7],
  /** headroom in the cabin */
  ceiling: 2.5,
} as const;

/** height of the cabin floor above the hangar floor */
export const CABIN_FLOOR = JET.cy - JET.floorDrop;

/**
 * The cabin is a row of bays, each 4 m long, on alternating sides. A bay holds one exhibit against the wall,
 * under the windows, and the other side of the aisle has four rows of seats. `side` is the side the exhibit is on.
 */
export const BAYS = [
  { id: 'plane-window-hole', from: 7.7, side: 'north' },
  { id: 'plane-foggy-windows', from: 11.7, side: 'south' },
  { id: 'plane-wing-fuel', from: 15.7, side: 'north' },
  { id: 'plane-seatbelt', from: 19.7, side: 'south' },
  { id: 'plane-oxygen-masks', from: 23.7, side: 'north' },
  { id: 'plane-popping-ears', from: 27.7, side: 'south' },
] as const;
export const BAY_LENGTH = 4;

/** An exhibit against a cabin wall: its back to the wall, its ring in the middle of the aisle. */
const inCabin = (X: number, side: 'north' | 'south'): Anchor => ({
  x: JET.x + X,
  y: CABIN_FLOOR,
  z: JET.z + (side === 'north' ? -2.05 : 2.05),
  yaw: side === 'north' ? 0 : Math.PI,
  ring: [0, 2.15],
});

/**
 * Where each exhibit stands, by station id. An exhibit is built around its own origin, with the visitor on its
 * +z side; yaw 0 makes it face south and yaw pi makes it face north.
 */
export const ANCHORS: Record<string, Anchor> = {
  /* ---- in the cabin, walking back from the forward door ---- */
  /** 1 Window hole: first bay, against the north (starboard) wall under a row of real windows; faces south */
  'plane-window-hole': inCabin(9.7, 'north'),
  /** 2 Foggy windows: second bay, against the south (port) wall; faces north */
  'plane-foggy-windows': inCabin(13.7, 'south'),
  /** 7 The wing: third bay, north wall, under the large viewing window that looks out over the starboard wing; faces south */
  'plane-wing-fuel': inCabin(17.7, 'north'),
  /** 6 Seatbelt sign: fourth bay, south wall, with rows of seats across the aisle; faces north */
  'plane-seatbelt': inCabin(21.7, 'south'),
  /** 4 Oxygen masks: fifth bay, north wall, clear up to the ceiling for an overhead panel; faces south */
  'plane-oxygen-masks': inCabin(25.7, 'north'),
  /** 3 Popping ears: sixth bay, south wall, beside the last rows of seats; faces north */
  'plane-popping-ears': inCabin(29.7, 'south'),
  /** 8 Body of the plane: the galley at the back of the cabin, north wall, opposite the rear door; faces south */
  'plane-alloy': inCabin(33.55, 'north'),

  /* ---- on the hangar floor ---- */
  /** 5 Jet engine: south of the port engine, on a teal mat; faces south, with the real engine behind it */
  'plane-jet-engine': { x: 73.2, y: 0, z: 14.4, yaw: 0 },
  /** 9 Jet fuel: north of the starboard wing, beside the fuel bowser, on a teal mat; faces north, with the wing behind it */
  'plane-jet-fuel': { x: 77.5, y: 0, z: -13.2, yaw: Math.PI },
};

/** The hall's character: an aircraft engineer who meets visitors just inside the open end of the door. */
export const ENGINEER = { id: 'plane-engineer', name: 'Ms Priya', role: 'Aircraft engineer', x: 57.4, z: 17.2, yaw: -Math.PI / 2 } as const;
