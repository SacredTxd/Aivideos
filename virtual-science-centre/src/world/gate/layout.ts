// Where everything in the arrival plaza stands, in metres. Plain numbers only: station data files read the anchors.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const SITE = LAYOUT.halls.find((h) => h.id === 'gate')!;
export const NAME = SITE.name;
export const AREA: Area = SITE.area;
/** the opening in the wall round it */
export const GAP = { side: 'w' as const, from: 30.4, to: 34 };
/** a few steps inside the opening */
export const ENTRANCE = { x: 43, z: 32.6 };
/** Where each exhibit stands, by station id. */
export const ANCHORS: Record<string, Anchor> = {};
