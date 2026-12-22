// Where everything in the Launch pad stands, in metres. Plain numbers only: station data files read the anchors.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

/** the level ground this hall stands on */
export const AREA: Area = LAYOUT.halls[1].area;
/** where the path from the campus arrives */
export const ENTRANCE = { x: 0, z: 38.5 };
/** where each exhibit stands, by station id */
export const ANCHORS: Record<string, Anchor> = {};
