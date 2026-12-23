// Where everything in the main building stands, in metres. Plain numbers only: station data files read the anchors.
import type { Anchor, Area } from '../../core/types';
import { LAYOUT } from '../campus/layout';

const SITE = LAYOUT.halls.find((h) => h.id === 'main')!;
export const NAME = SITE.name;
/** the ground inside its walls */
export const AREA: Area = SITE.area;
/** where a student has just come in from the forecourt */
export const ENTRANCE = { x: 0, z: -21.5 };
/** Where each exhibit stands, by station id. */
export const ANCHORS: Record<string, Anchor> = {};
