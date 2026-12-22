// Where everything in the Fun fair stands, in metres. Plain numbers only: station data files read the anchors.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const PART = LAYOUT.halls.find((h) => h.id === 'fair')!;
export const NAME: string = PART.name;
/** the level ground this part stands on */
export const AREA: Area = PART.area;
/** the opening at the head of the avenue, in the south side: 7.3 m wide here, of which the avenue's own walls leave the middle 6 m */
export const GAP = { side: 's', from: 22.35, to: 29.65 } as const;
/** where the path arrives, a few steps inside the opening */
export const ENTRANCE = { x: 26, z: -112 };
/** where each exhibit stands, by station id */
export const ANCHORS: Record<string, Anchor> = {};
