// Where everything in the Aviation hangar stands, in metres. Plain numbers only: station data files read the anchors.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

/** the level ground this hall stands on */
export const AREA: Area = LAYOUT.halls[0].area;
/** where the path from the campus arrives */
export const ENTRANCE = { x: 43, z: 1 };
/** where each exhibit stands, by station id */
export const ANCHORS: Record<string, Anchor> = {};
