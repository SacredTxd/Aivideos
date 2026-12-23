// Half-life tray: the chances and the counting, without the 3D code so the unit tests can work them.
//
// Each coin (or die) stands for one unstable nucleus and each shake of the tray stands for one step of time.
// A coin decays when it lands heads up: chance 1 in 2. A die decays when it lands six up: chance 1 in 6.
// What is left after n shakes is therefore, on average, N0 × (1 − p)^n, and the half-life is the n for which
// (1 − p)^n = 0.5: exactly 1 shake for the coins and ln 0.5 ÷ ln(5/6) = 3.80 shakes for the dice.
// Simplification: real nuclei do not decay in steps, they may decay at any moment. The curve is the same.
import { rng } from '../../../core/math';

export type Kind = 'coins' | 'dice';

export const HL = {
  /** how many coins, or dice, are in the tray to begin with */
  n0: 200,
  /** the chance that one of them decays in one shake */
  chance: { coins: 1 / 2, dice: 1 / 6 } as Record<Kind, number>,
  /** how many coins or dice the student marks before the first shake */
  guesses: 5,
  /** shakes to plot before the graph can be read */
  need: { coins: 4, dice: 7 } as Record<Kind, number>,
  /** the graph's time axis ends here */
  axis: 12,
  /** the cursor is on the half-life when the line through the points is within this many dice of half */
  within: 5,
  /** carbon-14: half-life in years */
  carbon: 5730,
} as const;

/** Half-life in shakes for a chance p of decaying in each shake. */
export const halfLife = (p: number): number => Math.log(0.5) / Math.log(1 - p);

/** How many are left on average after n shakes. */
export const expected = (kind: Kind, n: number): number => HL.n0 * Math.pow(1 - HL.chance[kind], n);

/** The age of a sample, in years, from the fraction of its carbon-14 that is left. */
export const carbonAge = (fraction: number): number => HL.carbon * (Math.log(fraction) / Math.log(0.5));

/** The number left at any point along the graph: straight lines between the points that were plotted. */
export function leftAt(points: number[], t: number): number {
  const last = points.length - 1;
  if (t <= 0) return points[0];
  if (t >= last) return points[last];
  const i = Math.floor(t);
  return points[i] + (points[i + 1] - points[i]) * (t - i);
}

/** Where the line through the points first comes down to `value`, or null if it does not get there. */
export function crossing(points: number[], value: number): number | null {
  for (let i = 1; i < points.length; i++) if (points[i] <= value && points[i - 1] > value) return i - 1 + (points[i - 1] - value) / (points[i - 1] - points[i]);
  return null;
}

export type Phase = 'ready' | 'thrown';

export class HalfLifeModel {
  kind: Kind = 'coins';
  phase: Phase = 'ready';
  /** by coin: still in the sample */
  present: boolean[] = [];
  /** by coin: it decayed in the shake that has just been made, and has not been swept away yet */
  decayed: boolean[] = [];
  /** how many were left after each shake, the start included */
  points: Record<Kind, number[]> = { coins: [HL.n0], dice: [HL.n0] };
  /** the ones the student marked as "next to decay" */
  marks = new Set<number>();
  /** how the first guess turned out, once the first shake has been swept */
  verdict: { marked: number; right: number } | null = null;
  /** the cursor on the graph, in shakes */
  cursor = 1;
  /** the half-life read from the dice's graph, once it has been found */
  read: number | null = null;
  private random: () => number;

  constructor(seed: number) {
    this.random = rng(seed);
    this.fill('coins');
  }

  /** Empty the tray and put a fresh set in. */
  fill(kind: Kind): void {
    this.kind = kind;
    this.phase = 'ready';
    this.present = Array.from({ length: HL.n0 }, () => true);
    this.decayed = Array.from({ length: HL.n0 }, () => false);
    this.points[kind] = [HL.n0];
    this.marks.clear();
  }

  get left(): number {
    return this.points[this.kind][this.points[this.kind].length - 1];
  }
  get shakes(): number {
    return this.points[this.kind].length - 1;
  }
  /** decayed ones that still lie in the tray */
  get toSweep(): number {
    return this.decayed.reduce((n, d) => n + (d ? 1 : 0), 0);
  }
  /** true when the five marks must be placed before the tray is shaken for the first time */
  get wantsMarks(): boolean {
    return this.kind === 'coins' && !this.verdict && this.shakes === 0 && this.marks.size < HL.guesses;
  }
  get canShake(): boolean {
    return this.phase === 'ready' && this.left > 0 && this.shakes < HL.axis && !this.wantsMarks;
  }

  /** Put a mark on a coin, or take it off again. */
  mark(i: number): boolean {
    if (this.phase !== 'ready' || !this.present[i] || this.shakes > 0) return false;
    if (this.marks.has(i)) this.marks.delete(i);
    else if (this.marks.size < HL.guesses) this.marks.add(i);
    else return false;
    return true;
  }

  /** One shake: every one that is left has the same chance. Returns how many decayed. */
  shake(): number {
    if (!this.canShake) return 0;
    const p = HL.chance[this.kind];
    for (let i = 0; i < HL.n0; i++) this.decayed[i] = this.present[i] && this.random() < p;
    this.phase = 'thrown';
    if (this.toSweep === 0) this.settle();
    return this.toSweep;
  }

  /** Take one decayed coin out of the tray. When the last one has gone, the count goes on the graph. */
  take(i: number): boolean {
    if (this.phase !== 'thrown' || !this.decayed[i]) return false;
    this.decayed[i] = false;
    this.present[i] = false;
    if (this.toSweep === 0) this.settle();
    return true;
  }

  private settle(): void {
    this.phase = 'ready';
    this.points[this.kind].push(this.present.reduce((n, x) => n + (x ? 1 : 0), 0));
    if (this.kind === 'coins' && !this.verdict && this.marks.size) {
      let right = 0;
      for (const i of this.marks) if (!this.present[i]) right++;
      this.verdict = { marked: this.marks.size, right };
    }
  }

  /** enough points to see the shape of the curve */
  ready(kind: Kind): boolean {
    const p = this.points[kind];
    return p.length - 1 >= HL.need[kind] && p[p.length - 1] <= HL.n0 / 2;
  }
  get coinsDone(): boolean {
    return this.verdict !== null && this.coinsSeen;
  }
  /** the coins' run was finished once: a later refill does not undo it */
  private coinsSeen = false;
  /** Called every frame by the simulation: remembers what has been done. */
  note(): void {
    if (this.ready('coins')) this.coinsSeen = true;
  }

  moveCursor(t: number): void {
    this.cursor = Math.min(HL.axis, Math.max(0, t));
  }
  /** Is the cursor where the dice's line comes down to half? If so, that reading is kept. */
  tryRead(): boolean {
    if (this.kind !== 'dice' || !this.ready('dice')) return false;
    if (Math.abs(leftAt(this.points.dice, this.cursor) - HL.n0 / 2) > HL.within) return false;
    this.read = this.cursor;
    return true;
  }
  get solved(): boolean {
    return this.coinsDone && this.read !== null;
  }
}
