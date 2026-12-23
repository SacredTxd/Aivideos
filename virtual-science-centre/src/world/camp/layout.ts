// Where everything in the stargazers' camp stands, in metres. Plain numbers only: station data files read the anchors.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const SITE = LAYOUT.halls.find((h) => h.id === 'camp')!;
export const NAME = SITE.name;
export const AREA: Area = SITE.area;
/** the opening in the wall round it */
export const GAP = { side: 'n' as const, from: 66, to: 72 };
/** a few steps inside the opening */
export const ENTRANCE = { x: 69, z: 69 };
/** Where each exhibit stands, by station id. */
export const ANCHORS: Record<string, Anchor> = {};
