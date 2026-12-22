// Where everything in the Mangrove boardwalk and water works stands, in metres. Plain numbers only: station data files read the anchors.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const PART = LAYOUT.halls.find((h) => h.id === 'mangrove')!;
export const NAME: string = PART.name;
/** the level ground this part stands on */
export const AREA: Area = PART.area;
/** the opening onto the west end of the north concourse, in the east side, as wide as the concourse */
export const GAP = { side: 'e', from: -38.5, to: -32.5 } as const;
/** where the path arrives, a few steps inside the opening */
export const ENTRANCE = { x: -62, z: -35.5 };
/** where each exhibit stands, by station id */
export const ANCHORS: Record<string, Anchor> = {};
