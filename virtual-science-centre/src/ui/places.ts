// The parts of the museum as the interface names and colours them: the campus grounds and the halls joined to
// it. Everything comes from the layout, so a hall that is renamed or moved there is renamed and moved here.
import type { HallId } from '../core/types';
import { HALL_COLOURS } from '../world/campus/base/signs';
import { LAYOUT } from '../world/campus/layout';

export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface Part {
  id: HallId;
  name: string;
  /** the name on a sign or a small label */
  short: string;
  /** main: fills and lines; dark: text on a light ground; light: a soft tint */
  colour: { main: string; dark: string; light: string };
  /** the ground it stands on, in metres (x east, z south) */
  area: Rect;
}

/** a green that sits with the three hall colours */
const CAMPUS_COLOUR = { main: '#2f7d3b', dark: '#1d5127', light: '#d5ecc9' };
const PLAIN = { main: '#44506a', dark: '#14213a', light: '#e3e7ef' };

export const PARTS: Part[] = [
  { id: 'campus', name: 'Campus grounds', short: 'Campus', colour: CAMPUS_COLOUR, area: LAYOUT.bounds },
  ...LAYOUT.halls.map((h): Part => ({ id: h.id, name: h.name, short: h.short, colour: HALL_COLOURS[h.id] ?? PLAIN, area: h.area })),
];

export const inside = (r: Rect, x: number, z: number): boolean => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;

export const partOf = (id: string | undefined): Part => PARTS.find((p) => p.id === id) ?? PARTS[0];

/** The part of the museum a spot on the ground belongs to: a hall's ground, or else the campus. */
export function partAt(x: number, z: number): Part {
  for (const p of PARTS) if (p.id !== 'campus' && inside(p.area, x, z)) return p;
  return PARTS[0];
}

/** Sets --part, --part-dark and --part-light on an element, for rules that draw in a part's colour. */
export function tintOf<T extends HTMLElement | SVGElement>(el: T, part: Part): T {
  el.style.setProperty('--part', part.colour.main);
  el.style.setProperty('--part-dark', part.colour.dark);
  el.style.setProperty('--part-light', part.colour.light);
  return el;
}
