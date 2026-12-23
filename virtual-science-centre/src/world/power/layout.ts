// Where the Power station stands and where its exhibits go. Plain numbers only, so the station data files and
// the tests can use them without loading the 3D code. 1 unit = 1 metre, +x east, +z south.
//
// The ground is 43 m by 65.8 m. The way in is a gap in the south side, off the concourse. Inside the gap is the
// switchyard, open to the sky: a paved way runs north from the gap to the turbine hall's door, the full-size
// transformers and pylons stand in a fenced compound to its west, and the model grid stands to its east. The
// turbine hall fills the north of the ground. Its chimney stands outside its west wall.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const PART = LAYOUT.halls.find((h) => h.id === 'power')!;
export const NAME: string = PART.name;
export const AREA: Area = PART.area;
/** the opening in the south side, off the concourse */
export const GAP = { side: 's', from: 87.85, to: 95.15 } as const;
/** where a student is put down when they are sent to this part */
export const ENTRANCE = { x: 91.5, z: -43.5 };

/** the turbine hall: the outside faces of its walls, its roof, and the door in its south wall */
export const HALL = {
  minX: 76,
  maxX: 108,
  minZ: -101,
  maxZ: -66,
  /** wall thickness */
  wall: 0.4,
  eave: 10,
  ridge: 13.5,
  door: { from: 88.5, to: 94.5, height: 4.6 },
} as const;

/** the turbine and generator set: the middle of its plinth, the plinth's size and the height of the shaft */
export const TURBINE = { x: 91.5, z: -88.5, length: 15.4, depth: 4.2, plinth: 0.5, shaft: 1.75 } as const;

/** the overhead crane: the height of its rails and where its bridge is parked */
export const CRANE = { rail: 7.6, z: -84 } as const;

/** the shielded corner for the radiation station: concrete walls on its west and south, the hall's walls on its north and east */
export const LAB = { minX: 99, maxX: 107.6, minZ: -100.6, maxZ: -93, wall: 0.5, height: 3, openTo: 104.6 } as const;

/** the control desk, facing west towards the turbine */
export const DESK = { x: 105.2, z: -88.5 } as const;

/** the post where "Keep the lights on" is played: beside the levers in front of the control desk */
export const CHALLENGE = { id: 'lights-on', x: 103, z: -85.3, yaw: -Math.PI / 2 } as const;

/** the chimney outside the west wall */
export const CHIMNEY = { x: 72.9, z: -96.5, height: 38, base: 1.9, top: 1.2 } as const;

/** the fenced compound of the full-size switchgear, and the two pylons that carry its line across the yard */
export const COMPOUND = { minX: 71.2, maxX: 86, minZ: -64.6, maxZ: -44.6, gate: { from: -58, to: -55 } } as const;
export const PYLONS = [
  { x: 80, z: -48.2 },
  { x: 107.6, z: -47.2 },
] as const;

/**
 * Where each exhibit stands. Its file in `src/world/exhibits/power` builds it around its own origin with the
 * visitor on its +z side; yaw 0 faces south, yaw π/2 faces east, yaw -π/2 faces west. The station's ring lies
 * 2.6 m in front. Every spot has room for an exhibit 3 m wide; what stands round each is noted beside it.
 */
export const ANCHORS: Record<string, Anchor> = {
  /** 1: west side of the visitors' floor, just inside the door. Open floor on all sides; 3.2 m to the west wall behind. */
  'power-static-dome': { x: 79.6, y: 0, z: -72.5, yaw: Math.PI / 2 },
  /** 2: against the west wall (its inside face is at x = 76.4, 1.2 m behind the origin). Wall clear to 7 m high; a steel column stands 3 m to each side. */
  'power-circuit-wall': { x: 77.6, y: 0, z: -80, yaw: Math.PI / 2 },
  /** 3: against the north wall (inside face at z = -100.6, 1.4 m behind), behind the turbine. */
  'power-plug-and-fuse': { x: 83, y: 0, z: -99.2, yaw: 0 },
  /** 4: east side, under the crane rail. 3.2 m to the east wall behind and 7 m of clear height, for a tall rig. */
  'power-electromagnet': { x: 104.4, y: 0, z: -80, yaw: -Math.PI / 2 },
  /** 5: east side of the visitors' floor, just inside the door. Open floor on all sides. */
  'power-motor': { x: 104.4, y: 0, z: -72.5, yaw: -Math.PI / 2 },
  /** 6: in the switchyard, east of the paved way, open to the sky. The exhibit is a long bench, 6.8 m wide. */
  'power-transformer': { x: 103, y: 0, z: -56.5, yaw: 0, ring: [0, 2.9] },
  /** 7: in the shielded corner (inside it: x 99.5 to 107.6, z -100.6 to -93.5, walls 3 m high; open on the south side from x 99.5 to 104.6). */
  'power-radiation': { x: 103.6, y: 0, z: -99.2, yaw: 0 },
  /** 8: in the north-east corner of the switchyard, facing west, open to the sky. The tail pole swings 2.8 m round the tower, the board stands on its north side and the rack of blades on its south side. */
  'power-wind-turbine': { x: 109.4, y: 0, z: -61.4, yaw: -Math.PI / 2, ring: [0, 4.4] },
  /** 9: against the north wall behind the turbine, just west of the shielded corner. */
  'power-half-life': { x: 94.6, y: 0, z: -99.3, yaw: 0 },
  /** 10: against the west wall north of the circuit wall, between two steel columns. */
  'power-greenhouse': { x: 77.7, y: 0, z: -87, yaw: Math.PI / 2 },
};

/** the engineer stands just inside the door, east of the way through, facing whoever comes in */
export const ENGINEER = { id: 'power-engineer', name: 'Mr Arjun', role: 'Station engineer', x: 95.6, z: -70.4, yaw: -0.6 } as const;
