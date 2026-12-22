// Potato strips in three liquids: what osmosis does to them. Pure logic and numbers, no 3D, so the unit
// tests can check every figure.
//
// Osmosis is the net movement of water molecules from a region of higher water potential to a region of lower
// water potential, through a partially permeable membrane. So the direction for each beaker follows from one
// comparison: the water potential of the liquid against the water potential of the cell sap.
//
// The lengths and masses are MODEL VALUES (the figures are in the station's data file): a strip of 100 mm and
// 10.0 g, so that a change in mass in grams is ten times less than the percentage change. They are of the size a
// school experiment gives, not measurements. The change is quick at first and slows down, and is complete at
// the end of the soak.
import { clamp } from '../../../core/math';
import { OSMOSIS } from '../../data/mangrove/mangrove-roots';

export type Beaker = 'water' | 'equal' | 'sea';
export const BEAKERS: Beaker[] = ['water', 'equal', 'sea'];
export const LIQUID: Record<Beaker, string> = { water: 'Distilled water', equal: 'Dilute sugar solution', sea: 'Seawater' };
/** each liquid as it is named inside a sentence */
export const IN_WORDS: Record<Beaker, string> = { water: 'distilled water', equal: 'dilute sugar solution', sea: 'seawater' };

/** the water potential of each liquid compared with the water potential of the potato's cell sap */
export type Compared = 'higher' | 'same' | 'lower';
export const POTENTIAL: Record<Beaker, Compared> = { water: 'higher', equal: 'same', sea: 'lower' };

/** the net movement of water molecules, as seen from the potato cells */
export type Flow = 'in' | 'none' | 'out';
export const FLOWS: Flow[] = ['in', 'none', 'out'];
export const FLOW_WORD: Record<Flow, string> = { in: 'into the cells', none: 'no net movement', out: 'out of the cells' };
/** Osmosis: water molecules move, overall, from the higher water potential to the lower. */
export const flowFor = (outside: Compared): Flow => (outside === 'higher' ? 'in' : outside === 'lower' ? 'out' : 'none');
export const flowIn = (b: Beaker): Flow => flowFor(POTENTIAL[b]);

export type Cells = 'turgid' | 'unchanged' | 'plasmolysed';
/** A plant cell that takes in water becomes turgid; one that loses water is plasmolysed. */
export const cellsFor = (f: Flow): Cells => (f === 'in' ? 'turgid' : f === 'out' ? 'plasmolysed' : 'unchanged');
/** how the whole strip looks and feels */
export const STRIP_WORD: Record<Cells, string> = { turgid: 'longer, heavier and firm', unchanged: 'unchanged', plasmolysed: 'shorter, lighter and limp' };

/** How far a strip's change has gone after some minutes in its liquid: 0 at the start, 1 when the soak is over. */
export function progress(minutes: number): number {
  const p = clamp(minutes / OSMOSIS.soakMinutes, 0, 1);
  return 1 - (1 - p) * (1 - p);
}
/** the strip's length in mm after some minutes in a liquid */
export const lengthAfter = (b: Beaker, minutes: number = OSMOSIS.soakMinutes): number => OSMOSIS.length * (1 + OSMOSIS.change[b].length * progress(minutes));
/** the strip's mass in g after some minutes in a liquid */
export const massAfter = (b: Beaker, minutes: number = OSMOSIS.soakMinutes): number => OSMOSIS.mass * (1 + OSMOSIS.change[b].mass * progress(minutes));
/** percentage change = change ÷ value at the start × 100% */
export const percentChange = (before: number, after: number): number => ((after - before) / before) * 100;

export const mm = (n: number): string => `${n.toFixed(0)} mm`;
export const grams = (n: number): string => `${n.toFixed(1)} g`;
export const percent = (n: number): string => (Math.abs(n) < 0.05 ? '0%' : `${n > 0 ? '+' : '−'}${Math.abs(n).toFixed(0)}%`);

export interface Verdict {
  ok: boolean;
  reason: string;
}
const RIGHT: Record<Beaker, string> = {
  water: 'Distilled water has a higher water potential than the cell sap, so the net movement of water molecules is into the cells.',
  equal: 'This solution has the same water potential as the cell sap, so there is no net movement of water molecules.',
  sea: 'Seawater has a lower water potential than the cell sap, so the net movement of water molecules is out of the cells.',
};
const EVIDENCE: Record<Beaker, string> = {
  water: 'This strip became longer and heavier, so its cells gained water.',
  equal: 'This strip did not change in length or in mass, so its cells neither gained nor lost water overall.',
  sea: 'This strip became shorter and lighter, so its cells lost water.',
};

/** where a strip is: on the tile it was cut on, in its beaker, on the balance, or on the dish in front of its beaker */
export type Where = 'tile' | 'beaker' | 'balance' | 'dish';
export type Step = 'lower' | 'lift' | 'rest' | null;

export class OsmosisModel {
  where: Record<Beaker, Where> = { water: 'tile', equal: 'tile', sea: 'tile' };
  /** minutes each strip has spent in its liquid */
  minutes: Record<Beaker, number> = { water: 0, equal: 0, sea: 0 };
  measured: Record<Beaker, boolean> = { water: false, equal: false, sea: false };
  /** the direction the student has set on each beaker's arrow */
  flow: Record<Beaker, Flow | null> = { water: null, equal: null, sea: null };
  last: Verdict | null = null;

  /** Lower a fresh strip into a beaker. */
  lower(b: Beaker): boolean {
    if (this.where[b] !== 'tile') return false;
    this.where[b] = 'beaker';
    return true;
  }

  soaked(b: Beaker): boolean {
    return this.minutes[b] >= OSMOSIS.soakMinutes;
  }

  /** Let time pass: the strips in the beakers soak. `seconds` is time at the bench, where the soak is speeded up. */
  tick(seconds: number): void {
    for (const b of BEAKERS) if (this.where[b] === 'beaker') this.minutes[b] = Math.min(OSMOSIS.soakMinutes, this.minutes[b] + (seconds * OSMOSIS.soakMinutes) / OSMOSIS.soakSeconds);
  }

  /** Lift a soaked strip onto the balance and the ruler. A strip already there goes to its dish. */
  lift(b: Beaker): boolean {
    if (!((this.where[b] === 'beaker' && this.soaked(b)) || this.where[b] === 'dish')) return false;
    for (const o of BEAKERS) if (this.where[o] === 'balance') this.where[o] = 'dish';
    this.where[b] = 'balance';
    this.measured[b] = true;
    return true;
  }

  /** Take a strip off the balance and lay it on its dish. */
  rest(b: Beaker): boolean {
    if (this.where[b] !== 'balance') return false;
    this.where[b] = 'dish';
    return true;
  }

  /** what a tap on a beaker, or its button, would do now */
  step(b: Beaker): Step {
    if (this.where[b] === 'tile') return 'lower';
    if (this.where[b] === 'beaker') return this.soaked(b) ? 'lift' : null;
    return this.where[b] === 'balance' ? 'rest' : 'lift';
  }

  /** the strip on the balance, if there is one */
  get onBalance(): Beaker | null {
    return BEAKERS.find((b) => this.where[b] === 'balance') ?? null;
  }

  length(b: Beaker): number {
    return lengthAfter(b, this.minutes[b]);
  }

  mass(b: Beaker): number {
    return massAfter(b, this.minutes[b]);
  }

  /** The arrow for a beaker can be turned once its strip has been measured. */
  canAnswer(b: Beaker): boolean {
    return this.measured[b];
  }

  /** Set the direction of the net movement of water molecules for a beaker. The bench says whether it fits what was measured. */
  answer(b: Beaker, f: Flow): Verdict | null {
    if (!this.canAnswer(b)) return null;
    this.flow[b] = f;
    this.last = f === flowIn(b) ? { ok: true, reason: RIGHT[b] } : { ok: false, reason: `${EVIDENCE[b]} Turn the arrow again.` };
    return this.last;
  }

  /** Turn a beaker's arrow on to its next position. */
  turn(b: Beaker): Verdict | null {
    const i = this.flow[b] === null ? -1 : FLOWS.indexOf(this.flow[b]);
    return this.answer(b, FLOWS[(i + 1) % FLOWS.length]);
  }

  right(b: Beaker): boolean {
    return this.flow[b] === flowIn(b);
  }

  /** Every strip measured and the direction of the net movement of water given for each. */
  get solved(): boolean {
    return BEAKERS.every((b) => this.measured[b] && this.right(b));
  }
}
