// Where everything in the Chemistry works stands, in metres. Plain numbers only: station data files read the anchors.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const PART = LAYOUT.halls.find((h) => h.id === 'chem')!;
export const NAME: string = PART.name;
/** the level ground this part stands on */
export const AREA: Area = PART.area;
/** the opening onto the north concourse, 7.3 m wide, in the middle of the south side */
export const GAP = { side: 's', from: -0.65, to: 6.65 } as const;
/** where the path arrives, a few steps inside the opening */
export const ENTRANCE = { x: 3, z: -43.5 };
/** where each exhibit stands, by station id */
export const ANCHORS: Record<string, Anchor> = {};
