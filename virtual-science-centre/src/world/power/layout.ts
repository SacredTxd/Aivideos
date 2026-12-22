// Where everything in the Power station stands, in metres. Plain numbers only: station data files read the anchors.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const PART = LAYOUT.halls.find((h) => h.id === 'power')!;
export const NAME: string = PART.name;
/** the level ground this part stands on */
export const AREA: Area = PART.area;
/** the opening onto the north concourse, 7.3 m wide, in the middle of the south side */
export const GAP = { side: 's', from: 87.85, to: 95.15 } as const;
/** where the path arrives, a few steps inside the opening */
export const ENTRANCE = { x: 91.5, z: -43.5 };
/** where each exhibit stands, by station id */
export const ANCHORS: Record<string, Anchor> = {};
