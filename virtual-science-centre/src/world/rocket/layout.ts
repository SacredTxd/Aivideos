// Where everything in the Launch pad stands, in metres. Plain numbers only: station data files read the anchors.
//
// The pad sits in a blast bowl: an 8 m bank on every side. From the campus the student walks through a
// short tunnel under the north bank, round a blast screen and out onto the floor of the bowl. The bank and
// the screen hide everything on the floor from the campus, and the campus's lawn from the floor, so the
// museum can change what it draws while neither can see the other. Only the rocket and the gantry rise
// above the bank.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

/** the level ground this hall stands on */
export const AREA: Area = LAYOUT.halls[1].area;
/** where the path from the campus arrives: the mouth of the tunnel */
export const ENTRANCE = { x: 0, z: 38.5 };

/** the bank round the bowl. It is grass like any other: the student can walk up it and along the top, and jump back down over the kerb */
export const BOWL = {
  /** height of the bank */
  height: 8,
  /** north bank: the grass slope the campus sees starts here and reaches the top at `northCrest`; its inner face is a wall at `northWall` */
  northFoot: 35.5,
  northCrest: 44.2,
  northWall: 46,
  /** east, west and south: a low kerb wall at the foot of a grass slope */
  sideKerb: 26.5,
  southKerb: 96,
  kerbHeight: 0.55,
  /** how far the slopes run back from the kerb to the top of the bank */
  slopeRun: 6.5,
  /** outer edges */
  outerX: 35.9,
  outerZ: 104.9,
} as const;

/** the tunnel under the north bank */
export const TUNNEL = { halfWidth: 3.65, height: 4.2, wall: 0.6 } as const;

/** a second, smaller tunnel through the east bank, straight from the way between the arrival plaza and the campus: along z, with its clear height */
export const SIDE_TUNNEL = { minZ: LAYOUT.shortcuts.pad.minZ, maxZ: LAYOUT.shortcuts.pad.maxZ, height: 3, wall: 0.5 } as const;

/**
 * The blast screen that faces the tunnel. Every straight line through both ends of the tunnel meets it, so
 * nothing on the floor of the bowl can be seen from the campus, or the campus from the floor.
 */
export const SCREEN = { halfWidth: 11, minZ: 51.6, maxZ: 52.4, height: 7 } as const;

/** the viewing deck east of the pad, 1 m above the floor, with a ramp at each end */
export const DECK = { minX: 17.5, maxX: 25.5, minZ: 62, maxZ: 78, height: 1, rampLength: 6, rampMinX: 19, rampMaxX: 22 } as const;

/** the rocket stands on a launch table in the middle of the pad */
export const ROCKET = {
  x: 0,
  z: 82,
  /** top of the launch table: the rocket's base */
  baseY: 6,
  radius: 2.8,
  /** floor of the crew capsule, level with the access arm */
  capsuleFloor: 36,
  /** tip of the escape tower */
  top: 45.4,
  padRadius: 9,
  /** the launch table: a square deck on four legs, with a hole for the exhaust */
  tableHalf: 5,
  tableThick: 1.2,
  holeRadius: 3.1,
} as const;

/** the gantry tower west of the rocket, its lift and the access arm */
export const GANTRY = {
  minX: -16.5,
  maxX: -9.5,
  minZ: 78.5,
  maxZ: 85.5,
  /** the level of the access arm and the top platform */
  level: 36,
  /** top of the tower's steelwork */
  top: 41.5,
  /** the top platform reaches this far south of the tower */
  wingMaxZ: 91.5,
  /** the lift car: a square cage in the west half of the tower, its gate facing east */
  lift: { x: -14.7, z: 82, half: 1.4, speed: 3.6 },
  /** the access arm from the tower to the capsule hatch */
  arm: { minX: -9.5, maxX: -2.7, halfWidth: 1.1 },
} as const;

/** where the engineer stands: on the viewing deck, near the top of the north ramp */
export const ENGINEER = { x: 23.4, y: DECK.height, z: 65.6, yaw: -2.3 };

/**
 * The Moon yard, where "Moon landing" is played: the landing spot in the middle of its plinth (7 m by 4.8 m), against
 * the south bank, facing north towards the foot of the deck's south ramp; and the post beside it.
 */
export const MOON = { x: 20.4, z: 92.2, yaw: Math.PI } as const;
export const CHALLENGE = { id: 'moon-landing', x: 24.6, z: 88.6, yaw: Math.PI } as const;
/** "Put it in orbit": beside the suit of the station that sends the student up, on the east side of the pad */
export const ORBIT = { id: 'orbit', x: 12.4, z: 87, yaw: Math.PI / 2 } as const;

/**
 * The three bays of the Weigh yourself exhibit, in the exhibit's own space. Each bay has its world's
 * gravitational field strength g, in N/kg (the figures the build brief gives), and a pad on the floor where
 * the student feels it.
 */
export const BAYS = [
  { id: 'earth', name: 'Earth', where: 'on Earth', g: 10, x: -2.8 },
  { id: 'moon', name: 'Moon', where: 'on the Moon', g: 1.6, x: 0 },
  { id: 'mars', name: 'Mars', where: 'on Mars', g: 3.7, x: 2.8 },
] as const;
/** the pads are circles on the floor in front of each bay */
export const BAY_PAD = { z: 2.3, radius: 1.1 } as const;

/**
 * Where each exhibit stands, by station id. An exhibit's front faces the way `yaw` says (0 = south, +z) and
 * its ring lies 2.6 m in front unless `ring` says otherwise. The sun shines from the south-east, so fronts
 * that face south or east are lit.
 */
export const ANCHORS: Record<string, Anchor> = {
  /**
   * 1 Lift-off: launch control, a tracking mount by the west rail of the viewing deck. The student stands in
   * it and looks west-south-west along it, straight at the rocket 24 m away.
   */
  'rocket-lift-off': { x: 19.4, y: DECK.height, z: 70, yaw: 2.13, ring: [0, 1.25] },
  /** 2 Exhaust: on the west apron, north of the gantry, front facing east. Flat concrete, 4 m clear on each side. */
  'rocket-exhaust': { x: -21, y: 0, z: 70, yaw: Math.PI / 2 },
  /** 3 Fuel tanks: south-west of the pad, in front of the propellant store (the white tanks by the west bank), front facing east towards the rocket. */
  'rocket-fuel-tanks': { x: -20, y: 0, z: 90.5, yaw: Math.PI / 2 },
  /** 4 Weigh yourself: three bays side by side in the north-west of the floor, front facing south. The ring is beyond the gravity pads. */
  'rocket-weigh-yourself': { x: -14, y: 0, z: 57, yaw: 0, ring: [0, 5] },
  /** 5 Heat shield: on the top platform of the gantry, 36 m up, on the south wing beside the capsule, its back to a weather screen. Front faces west. */
  'rocket-heat-shield': { x: -10.7, y: GANTRY.level, z: 88.5, yaw: -Math.PI / 2 },
  /** 6 Space radio: a bench in the north-east of the floor, front facing south. The student stands by its right-hand end, at the transmitter's key. */
  'rocket-space-radio': { x: 13.5, y: 0, z: 57, yaw: 0, ring: [1.75, 2.2] },
  /** 7 Solar panels: in the open in the middle of the north floor, in full sun all day, front facing south. */
  'rocket-solar-panels': { x: 0, y: 0, z: 57.5, yaw: 0, ring: [-1.6, 3.6] },
  /** 8 Gravity in space: a spacesuit and the launch button on the east side of the pad, below the viewing deck. The student looks past them at the rocket. */
  'rocket-gravity': { x: 12.2, y: 0, z: 82, yaw: Math.PI / 2 },
};
