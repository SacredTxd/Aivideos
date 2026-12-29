// Where everything on the flying field stands, in metres. Plain numbers only: station data files read the anchors.
//
// The field lies behind the hangar, at the east end of the concourse. The mini helicopter waits on its pad in the north,
// its nose to the west and its open door to the south. The balloon stands beside it, east of the pad, and the big rings
// on the grass south of them are where a parachute should come down. The wind near the ground blows towards the east,
// from the gateway to the balloon, as the windsock shows.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const SITE = LAYOUT.halls.find((h) => h.id === 'sky')!;
export const NAME: string = SITE.name;
export const AREA: Area = SITE.area;
/** the opening at the end of the concourse, in the west side */
export const GAP = { side: 'w' as const, from: -38.5, to: -32.5 };
/** a few steps inside the opening */
export const ENTRANCE = { x: 118, z: -35.5 };

/** the helicopter: the middle of its cabin floor stands over this spot */
export const HELI = { x: 133, z: -50 };
/** the concrete pad round it, a little further back so that the tail is over it too */
export const PAD = { x: 134.6, z: -49.6, r: 8.4 };
/** the balloon's launch circle */
export const BALLOON = { x: 157.4, z: -47.6, r: 5.2 };
/** the rings on the grass: their middle; the radii are in the skydive's model */
export const TARGET = { x: 141, z: -13, r: 12 };
/** where the helicopter hovers for the jump, so that someone who falls straight down lands on the grass beside the rings */
export const JUMP = { x: 141, z: -36 };
export const HUT = { x: 121.4, z: -47.2, w: 4.4, d: 3.4 };
export const WINDSOCK = { x: 146.5, z: -31.5, h: 6.2 };
export const PILOT = { id: 'sky-pilot', x: 124.8, z: -41.6, yaw: -0.5 };
/** the paved way from the gateway */
export const WAY = { minX: AREA.minX, maxX: 151.4, minZ: -37.7, maxZ: -33.3 };

/** the challenge posts: the skydive's beside the helicopter's door, the balloon's beside the basket, that of the drone rings on the way to their frame */
export const POSTS = {
  dive: { id: 'skydive', x: 137.6, z: -43.6, yaw: 0 },
  balloon: { id: 'balloon', x: 152.6, z: -41.6, yaw: 0 },
  rings: { id: 'drone-rings', x: 123.2, z: -28.2, yaw: 0.8 },
};

/** Where each exhibit stands, by station id. The drag station's arm hangs at the front of the helicopter's open door. */
export const ANCHORS: Record<string, Anchor> = {
  'sky-drag': { x: 131.4, y: 0, z: -49, yaw: 0, ring: [0, 3.4] },
  // the drone course: a frame ten metres high along the west edge of the grass, south of the way, facing east
  'sky-curves': { x: 116.3, y: 0, z: -20.6, yaw: Math.PI / 2, ring: [0.6, 6.4] },
};
