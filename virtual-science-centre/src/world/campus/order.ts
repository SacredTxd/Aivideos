// The number of every place in the museum, in the order a visitor meets them: the arrival plaza is 1 and the main
// building straight ahead of it is 2. The map, the banners in the main building and every printed plan and key take
// their numbers from here, so that they always agree. (The order of `LAYOUT.halls` is a different thing: the game's data go by it.)
import type { HallId } from '../../core/types';
import { HALL_COLOURS } from './colours';
import { LAYOUT, type Ground } from './layout';

export interface Place {
  id: HallId;
  /** 1 is the arrival plaza */
  number: number;
  name: string;
  /** the name on a sign or a small label */
  short: string;
  colour: { main: string; dark: string; light: string };
  /** the ground it stands on */
  area: Ground;
}

const ORDER: HallId[] = ['gate', 'main', 'campus', 'plane', 'rocket', 'tcm', 'ocean', 'aqua', 'mangrove', 'body', 'chem', 'light', 'power', 'fair', 'camp', 'hotel', 'dome', 'sky', 'beach'];

export const PLACES: Place[] = ORDER.map((id, i) => {
  const hall = LAYOUT.halls.find((h) => h.id === id);
  return { id, number: i + 1, name: hall?.name ?? 'Campus grounds', short: hall?.short ?? 'Campus', colour: HALL_COLOURS[id], area: hall?.area ?? LAYOUT.bounds };
});
export const placeOf = (id: string): Place => PLACES.find((p) => p.id === id)!;
