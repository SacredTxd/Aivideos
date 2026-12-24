// Metals in acid, and metals in the solutions of other metals' salts: which metal is in which tube, how much hydrogen
// has been collected, the order the student gives, and what each metal does in copper(II) sulfate and in zinc
// sulfate. No three.js here: chem-metals.ts reads the hands and moves the exhibit.
//
// MODEL: four strips of the same size in the same volume of the same dilute hydrochloric acid. Each gives off hydrogen
// at a steady rate, a model value that keeps the order of reactivity. (A real strip slows down as the acid is used up.)
import { METALS as M, type Metal } from '../../data/chem/chem-metals';

export type Solution = 'copper' | 'zinc';
export type Step = 'drop' | 'join' | 'collect' | 'test' | 'rank' | 'change' | 'dip' | 'watch' | 'done';

/** The reactivity series of the metals here, most reactive first. Hydrogen stands between iron and copper. */
export const SERIES: readonly (Metal | 'hydrogen')[] = ['magnesium', 'zinc', 'iron', 'hydrogen', 'copper'];
export const ORDER = SERIES.filter((x): x is Metal => x !== 'hydrogen');
const place = (m: Metal | 'hydrogen'): number => SERIES.indexOf(m);

/** Does a metal react with dilute hydrochloric acid? It has to be above hydrogen. */
export const reactsWithAcid = (m: Metal): boolean => place(m) < place('hydrogen');
/** Does a metal displace another from a solution of its salt? It has to be above it. */
export const displaces = (metal: Metal, from: Metal): boolean => place(metal) < place(from);
/** Volume of hydrogen in cm³ given off in a time in s. */
export const gasIn = (m: Metal, seconds: number): number => M.rate[m] * seconds;
/** Volume of hydrogen at r.t.p., in cm³, from a mass of magnesium in g with excess acid: Mg + 2HCl → MgCl₂ + H₂, 1 mol to 1 mol. */
export const hydrogenFrom = (grams: number): number => (grams / M.magnesiumAr) * M.molarVolume * 1000;

export const NAMES: Record<Metal, string> = { magnesium: 'magnesium', zinc: 'zinc', iron: 'iron', copper: 'copper' };
export const SOLUTIONS: Record<Solution, { name: string; formula: string }> = {
  copper: { name: 'copper(II) sulfate', formula: 'CuSO₄(aq)' },
  zinc: { name: 'zinc sulfate', formula: 'ZnSO₄(aq)' },
};
/** What is in the four tubes for the second half. */
export const REFILL: readonly Solution[] = ['copper', 'copper', 'zinc', 'zinc'];
/** The clean strips for the second half. */
export const FRESH: readonly Metal[] = ['zinc', 'iron', 'iron', 'copper'];

export interface Dip {
  metal: Metal;
  /** which of the four strips it is */
  strip: number;
  /** how far the reaction has gone, 0 to 1 (or how long it has been watched, if nothing happens) */
  t: number;
}

export class MetalsModel {
  /** which metal is in each tube of acid */
  readonly acid: (Metal | null)[] = [null, null, null, null];
  /** the tube the delivery tube is joined to, or -1 */
  joined = -1;
  /** gas in the collecting tube in cm³, the metal it came from, and how long it has been collected */
  gas = 0;
  gasFrom: Metal | null = null;
  time = 0;
  /** by metal: the volume given off in 10 s, once measured */
  readonly measured: Partial<Record<Metal, number>> = {};
  popped = false;
  /** the student's order: which metal's card is in each place, most reactive first */
  readonly slots: (Metal | null)[] = [null, null, null, null];
  ranked = false;
  /** the second half has begun */
  changed = false;
  readonly dips: (Dip | null)[] = [null, null, null, null];

  get step(): Step {
    if (!this.changed) {
      if (this.acid.some((x) => !x)) return 'drop';
      if (!this.popped) return this.gas >= M.enough && this.time >= M.seconds ? 'test' : this.joined >= 0 && this.gasFrom && reactsWithAcid(this.gasFrom) && this.time < M.seconds ? 'collect' : 'join';
      return this.ranked ? 'change' : 'rank';
    }
    if (this.dips.some((x) => !x)) return 'dip';
    return this.dips.every((x) => x!.t >= 1) ? 'done' : 'watch';
  }

  get solved(): boolean {
    return this.step === 'done';
  }

  /** Put a strip into a tube of acid. Null when it is in, or why not. */
  drop(metal: Metal, tube: number): string | null {
    if (this.acid.includes(metal)) return `The ${metal} is in its tube already.`;
    if (this.acid[tube]) return 'One strip to a tube, so that the bubbles can be compared.';
    this.acid[tube] = metal;
    return null;
  }

  /** Join the delivery tube to a tube: a fresh collecting tube, full of water, stands ready. */
  join(tube: number): string | null {
    const m = this.acid[tube];
    if (!m) return 'There is no metal in that tube yet, so no gas comes from it.';
    this.joined = tube;
    this.gas = 0;
    this.time = 0;
    this.gasFrom = m;
    return null;
  }

  whyNoTest(): string | null {
    if (!this.gasFrom) return 'The tube is full of water. Collect some gas in it first.';
    if (!reactsWithAcid(this.gasFrom)) return 'No gas has come from the copper, so there is nothing to test.';
    if (this.time < M.seconds) return `Collect the gas for ${M.seconds} s first.`;
    if (this.gas < M.enough) return `Only ${this.gas.toFixed(0)} cm³ of gas came from the ${this.gasFrom}. That is too little to test well. Collect from a tube that bubbles faster.`;
    return null;
  }

  /** Hold the open end of the tube of gas over the lighted splint. */
  pop(): boolean {
    if (this.whyNoTest()) return false;
    this.popped = true;
    this.gas = 0;
    this.time = 0;
    this.gasFrom = null;
    this.joined = -1;
    return true;
  }

  /** Hang a metal's card in a place, 0 (most reactive) to 3. A card that is there already changes places with it. */
  rank(metal: Metal, slot: number): string | null {
    if (this.ranked) return null;
    const was = this.slots.indexOf(metal);
    const there = this.slots[slot];
    if (was >= 0) this.slots[was] = there === metal ? null : there;
    this.slots[slot] = metal;
    if (this.slots.some((x) => !x)) return null;
    for (let i = 0; i < 3; i++) {
      const [a, b] = [this.slots[i]!, this.slots[i + 1]!];
      if (place(a) > place(b)) return `Look again at the ${a} and the ${b}. ${b === 'iron' && a === 'copper' ? 'One of them gives a few bubbles and the other gives none.' : 'Which of the two gives off gas faster?'}`;
    }
    this.ranked = true;
    return null;
  }

  /** Take a card back off the board. */
  unrank(metal: Metal): void {
    const i = this.slots.indexOf(metal);
    if (i >= 0 && !this.ranked) this.slots[i] = null;
  }

  /** The tubes are rinsed. Two now hold copper(II) sulfate solution and two hold zinc sulfate solution. */
  change(): string | null {
    if (!this.popped) return 'Test the gas first.';
    if (!this.ranked) return 'Put the four metals in order first.';
    this.changed = true;
    this.joined = -1;
    return null;
  }

  /** Put a clean strip (its number in FRESH) into a tube of the second half. */
  dip(strip: number, tube: number): string | null {
    const metal = FRESH[strip];
    if (this.dips.some((d) => d?.strip === strip)) return 'That strip is in its tube already.';
    if (this.dips[tube]) return 'One strip to a tube.';
    const salt = REFILL[tube];
    if (metal === salt) return `That solution holds ${metal} ions already, so a ${metal} strip cannot show anything. Try another tube.`;
    if (metal === 'iron' && this.dips.some((d, i) => d?.metal === 'iron' && REFILL[i] === salt)) return `Iron is in ${SOLUTIONS[salt].name} already. Try the other solution.`;
    this.dips[tube] = { metal, strip, t: 0 };
    return null;
  }

  /** The tube a strip of the second half should go to: the first free one it can be tried in, or -1. */
  tubeFor(strip: number): number {
    const metal = FRESH[strip];
    return REFILL.findIndex((salt, i) => !this.dips[i] && metal !== salt && !(metal === 'iron' && this.dips.some((d, k) => d?.metal === 'iron' && REFILL[k] === salt)));
  }

  /** How far a displacement has gone in a tube, 0 to 1. Zero where nothing happens. */
  shown(tube: number): number {
    const d = this.dips[tube];
    return d && displaces(d.metal, REFILL[tube]) ? d.t : 0;
  }

  update(dt: number): void {
    if (this.joined >= 0 && this.gasFrom && this.time < M.seconds) {
      const step = Math.min(dt, M.seconds - this.time);
      this.time += step;
      this.gas += gasIn(this.gasFrom, step);
      if (this.time >= M.seconds - 1e-9) {
        this.time = M.seconds;
        this.gas = this.measured[this.gasFrom] = gasIn(this.gasFrom, M.seconds);
      }
    }
    for (const d of this.dips) if (d) d.t = Math.min(1, d.t + dt / M.fade);
  }
}
