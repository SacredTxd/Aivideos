// Where everything at the dome theatre stands, in metres. Plain numbers only: station data files read the anchors.
//
// The walk from the main building's back doors comes in from the west, across the green, and ends at the theatre's own
// doors. The ticket machine stands beside it on the forecourt. Inside, a low foyer leads into the round hall, where rows of
// seats climb towards the back under a screen that goes all the way round and overhead.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const SITE = LAYOUT.halls.find((h) => h.id === 'dome')!;
export const NAME: string = SITE.name;
export const AREA: Area = SITE.area;
/** the opening the walk comes in by, in the west side */
export const GAP = { side: 'w' as const, from: 29, to: 35 };
/** a few steps inside the opening */
export const ENTRANCE = { x: 117.5, z: 32 };
/** Where each exhibit stands, by station id. */
export const ANCHORS: Record<string, Anchor> = {};
