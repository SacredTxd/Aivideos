// Where everything on the flying field stands, in metres. Plain numbers only: station data files read the anchors.
//
// The field lies behind the hangar, at the east end of the concourse. The mini helicopter waits on its pad, the balloon
// stands beside it, and the big ring on the grass south of them is where a parachute should come down.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const SITE = LAYOUT.halls.find((h) => h.id === 'sky')!;
export const NAME: string = SITE.name;
export const AREA: Area = SITE.area;
/** the opening at the end of the concourse, in the west side */
export const GAP = { side: 'w' as const, from: -38.5, to: -32.5 };
/** a few steps inside the opening */
export const ENTRANCE = { x: 118, z: -35.5 };
/** Where each exhibit stands, by station id. */
export const ANCHORS: Record<string, Anchor> = {};
