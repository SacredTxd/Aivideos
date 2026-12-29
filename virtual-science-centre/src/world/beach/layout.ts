// Where everything on the beach stands, in metres. Plain numbers only: station data files read the anchors.
//
// The beach lies between the Oceanarium and a low granite headland, and faces west over the sea. The student comes down a
// boardwalk between the Oceanarium's east wall and the launch pad's bank, or along the beach walk from the stargazers'
// camp. The upper beach is level: the breeze tank stands near the boardwalk, the campfire in the middle and the choir's
// stage south of it. From x = -57 the sand slopes down to the water's edge at about x = -66 and on under the water to a line
// of buoys, where it is as deep as a student's waist.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const SITE = LAYOUT.halls.find((h) => h.id === 'beach')!;
export const NAME = SITE.name;
export const AREA: Area = SITE.area;
export const ENTRANCE = { x: -38.2, z: 99.4 };
/** the walk that runs behind the launch pad to the camp */
export const WALK = LAYOUT.beachWalk;

/** the sea's surface, and the line of buoys where wading ends */
export const SEA = -0.9;
export const BUOYS = AREA.minX;

/** the breeze tank, its sea side to the west like the real sea: the visitor stands south of it and looks north */
export const TANK = { x: -47.6, z: 107.4 } as const;

/**
 * The campfire. Whoever sits at the open side of the ring looks over the flames to the west-south-west, where the Sun sets in
 * December. The log benches stand on a circle of radius `benches`, and a bed of embers for the poker runs out `bed` metres
 * to one side.
 */
export const FIRE = { x: -51, z: 125, yaw: 1.93, benches: 5.2, circle: 6.4, bed: 0.95 } as const;

/** the choir's stage south of the fire: a low timber platform whose top is one easy step up */
export const STAGE = { minX: -53.4, maxX: -44.6, minZ: 137.4, maxZ: 141.6, y: 0.2 } as const;
/** the frame of eight hanging chime bars on the stage; the visitor stands on its north side and looks south */
export const CHIMES = { x: -48.7, z: 139.7, yaw: Math.PI } as const;

/** Where each exhibit stands, by station id. */
export const ANCHORS: Record<string, Anchor> = {
  /** 1. on a low round slab near the end of the boardwalk */
  'beach-breeze': { x: TANK.x, y: 0.045, z: TANK.z, yaw: 0, ring: [0, 3.1] },
  /** 2. the fire itself */
  'beach-campfire': { x: FIRE.x, y: 0.045, z: FIRE.z, yaw: FIRE.yaw },
  /** 3. the singing glass, on boards beside the choir's stage: the visitor stands north of it and looks south */
  'beach-glass': { x: -43.6, y: 0.045, z: 140.5, yaw: Math.PI, ring: [0, 1.5] },
};

/** the challenge post of Campfire choir, beside the stage */
export const CHOIR = { id: 'campfire-choir', x: -45.8, z: 136.2, yaw: Math.PI } as const;

/** the challenge post of Shatter the glass */
export const GLASS_POST = { id: 'shatter-glass', x: -41.3, z: 138.6, yaw: Math.PI } as const;

/**
 * The storyteller's corner on the land side of the fire: a tent, `half` a side from its middle to its poles, that opens the
 * way it faces, and the two painted wheels that stand either side of the way to it.
 */
export const TENT = { x: -41.0, z: 124.9, yaw: -Math.PI / 2, half: 1.35 } as const;
export const ANIMAL_WHEEL = { x: -43.3, z: 122.0, yaw: -Math.PI / 2 - 0.35 } as const;
export const SIGN_WHEEL = { x: -43.3, z: 127.8, yaw: -Math.PI / 2 + 0.35 } as const;

/** the people of the beach */
export const KEEPER = { id: 'camp-leader', name: 'Mr Zain', role: 'Beach keeper', x: -42.4, z: 119.0, yaw: -2.1 } as const;
/** his hut, whose counter faces the sea */
export const HUT = { x: -39.7, z: 118.2 } as const;
export const TELLER = { id: 'beach-teller', name: 'Mei Lin', role: 'Storyteller', x: -42.9, z: 126.0, yaw: -Math.PI / 2 } as const;
export const SINGER = { id: 'camp-singer', name: 'Aisyah', role: 'Choir singer', x: -51.0, z: 139.5, yaw: Math.PI + 0.3 } as const;

/** the coconut palms: x, z, height, which way the trunk leans (degrees from west, positive to the south) and how far */
export const PALMS: [number, number, number, number, number][] = [
  // by the end of the boardwalk and the groyne
  [-42.4, 101.2, 7.6, 12, 2.4],
  [-43.9, 100.0, 6.2, -20, 2.0],
  [-53.4, 99.0, 7.0, 10, 2.8],
  // where the beach walk comes out on the sand
  [-41.6, 109.2, 8.2, 8, 2.3],
  [-38.6, 125.9, 7.6, -10, 1.8],
  // two that stand by themselves, far out on the sand, and lean over the water
  [-54.6, 115.4, 6.6, -14, 3.6],
  [-56.8, 136.2, 7.4, 16, 4.0],
  [-56.2, 133.6, 5.6, -6, 2.8],
  // the grove at the south end
  [-52.0, 146.2, 7.8, 4, 3.2],
  [-55.6, 147.4, 6.4, 18, 3.4],
  [-47.2, 145.6, 8.4, -6, 2.4],
  [-42.6, 144.0, 7.2, 10, 1.8],
];

/**
 * How much of the beach the eye can see. From the campus and the dock's quay the oceanarium and the launch pad's banks hide
 * it; from the boardwalk between them only what stands at its end shows: no boulders, no buoys.
 */
export function inSight(eye: { x: number; y: number; z: number }): 'all' | 'path' | 'none' {
  if (eye.y > 6 || eye.x < -56) return 'all';
  if (eye.z < 46) return 'none';
  return eye.z < 82 && eye.x > -42 && eye.x < -36.2 ? 'path' : 'all';
}
