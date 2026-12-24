// The parts of the museum as the interface names and colours them: the campus grounds and the halls joined to
// it. Everything comes from the layout, so a hall that is renamed or moved there is renamed and moved here.
import type { HallId } from '../core/types';
import { LAYOUT } from '../world/campus/layout';
import { placeOf } from '../world/campus/order';

export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface Part {
  id: HallId;
  /** its number on the map and on every board: the arrival plaza is 1 */
  number: number;
  name: string;
  /** the name on a sign or a small label */
  short: string;
  /** main: fills and lines; dark: text on a light ground; light: a soft tint */
  colour: { main: string; dark: string; light: string };
  /** the ground it stands on, in metres (x east, z south) */
  area: Rect;
}

/** in the order of the game's data, the campus first; the map lists them by number */
export const PARTS: Part[] = ['campus', ...LAYOUT.halls.map((h) => h.id)].map(placeOf);

export const inside = (r: Rect, x: number, z: number): boolean => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;

export const partOf = (id: string | undefined): Part => PARTS.find((p) => p.id === id) ?? PARTS[0];

/** The part of the museum a spot on the ground belongs to: a hall's ground, the court round the main building, or else the campus. */
export function partAt(x: number, z: number): Part {
  for (const p of PARTS) if (p.id !== 'campus' && inside(p.area, x, z)) return p;
  // the court belongs to the building that stands in it
  return inside(LAYOUT.court, x, z) ? partOf('main') : PARTS[0];
}

/** Sets --part, --part-dark and --part-light on an element, for rules that draw in a part's colour. */
export function tintOf<T extends HTMLElement | SVGElement>(el: T, part: Part): T {
  el.style.setProperty('--part', part.colour.main);
  el.style.setProperty('--part-dark', part.colour.dark);
  el.style.setProperty('--part-light', part.colour.light);
  return el;
}
