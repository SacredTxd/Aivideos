// End point: the rules, the chemistry and the score of the titration game. No three.js here: end-point.ts reads the
// hands and moves the titration bench.
//
// Three flasks each hold 25.0 cm³ of hydrochloric acid with phenolphthalein, and the burette holds 0.100 mol/dm³
// sodium hydroxide, as at the station. Each acid has a concentration of its own, so each flask needs its own volume.
// The first pale pink that stays after swirling is the end-point. The tap runs faster than a real one.
import { rng } from '../../core/math';

export const RULES = {
  flasks: 3,
  /** a drop, and the full stream in cm³/s */
  drop: 0.05,
  stream: 3,
  /** the volumes the flasks need lie between these, and differ by at least `apart`, in cm³ */
  least: 12,
  most: 28,
  apart: 3,
  /** what the burette holds, in cm³ */
  burette: 50,
  /** a flask stopped within `close` cm³ of its end-point is worth `best`, and each cm³ further away costs `perCm3` */
  best: 250,
  close: 0.1,
  perCm3: 125,
  /** when all three flasks have scored, each whole second left is worth this much, up to `mostTime` */
  perSecond: 3,
  mostTime: 250,
  /** the clock stands still this long while a result is read and the next flask is set up, in s */
  between: 3,
} as const;
const R = RULES;

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
export const round2 = (v: number): number => Math.round(v * 100 + 1e-7) / 100;
/** The burette is read to the nearest 0.05 cm³. */
export const reading = (v: number): number => round2(Math.round(v / R.drop + 1e-7) * R.drop);

/** The concentration of an acid in mol/dm³ whose 25.0 cm³ needs this volume of 0.100 mol/dm³ NaOH: 1 mol to 1 mol. */
export const acidFor = (volume: number): number => (0.1 * volume) / 25;

/** The end-points of the three flasks, in cm³. The same seed gives the same flasks. */
export function endPoints(seed: number): number[] {
  const r = rng(seed);
  const list: number[] = [];
  while (list.length < R.flasks) {
    const v = reading(R.least + r() * (R.most - R.least));
    if (list.every((x) => Math.abs(x - v) >= R.apart)) list.push(v);
  }
  return list;
}

/** Points for a flask stopped `over` cm³ past its end-point. */
export const pointsFor = (over: number): number => Math.round(clamp(R.best - Math.max(0, over - R.close) * R.perCm3, 0, R.best));
/** Points for the time left, once all three flasks have scored. */
export const timePoints = (left: number): number => Math.min(R.mostTime, Math.floor(left + 1e-9) * R.perSecond);

/** What the tap lets out for an opening from 0 (shut) to 1: a drop every so many seconds, or a stream in cm³/s. */
export function flowOf(tap: number): { stream: number; every: number } {
  if (tap < 0.06) return { stream: 0, every: 0 };
  if (tap < 0.35) return { stream: 0, every: 0.7 - ((tap - 0.06) / 0.29) * 0.5 };
  return { stream: 0.4 + ((tap - 0.35) / 0.65) * (R.stream - 0.4), every: 0 };
}

export interface Outcome {
  flask: number;
  /** the reading at which the player stopped, and where the end-point was, in cm³ */
  stopped: number;
  end: number;
  over: number;
  points: number;
}
export type Phase = 'idle' | 'pour' | 'result' | 'over';

export class EndPointModel {
  phase: Phase = 'idle';
  timeLeft: number;
  readonly ends: readonly number[];
  readonly results: Outcome[] = [];
  /** the tap: 0 shut, 1 fully open */
  tap = 0;
  /** sodium hydroxide run into this flask, and how much of it is stirred in, in cm³ */
  added = 0;
  mixed = 0;
  swirl = 0;
  /** drops fallen since the start, for the sound of each */
  drops = 0;
  bonus = 0;
  private wait = 0;
  private drip = 0;
  private queued = 0;
  private swirlLeft = 0;

  constructor(seed: number, seconds: number) {
    this.timeLeft = seconds;
    this.ends = endPoints(seed);
  }

  /** the flask on the tile, from 0 */
  get flask(): number {
    return Math.min(R.flasks - 1, this.phase === 'result' || this.phase === 'over' ? Math.max(0, this.results.length - 1) : this.results.length);
  }
  get end(): number {
    return this.ends[this.flask];
  }
  get unmixed(): number {
    return this.added - this.mixed;
  }
  get pink(): boolean {
    return this.mixed >= this.end - 1e-6;
  }
  /** how pink the flask is drawn: 0 colourless, about 0.3 at the end-point, 1 when well past it */
  get pinkness(): number {
    return this.pink ? clamp(0.3 + (this.mixed - this.end) * 0.5, 0.3, 1) : 0;
  }
  get score(): number {
    return this.results.reduce((n, r) => n + r.points, 0) + this.bonus;
  }
  get over(): boolean {
    return this.phase === 'over';
  }
  get playing(): boolean {
    return this.phase === 'pour';
  }

  start(): void {
    if (this.phase === 'idle') this.phase = 'pour';
  }
  setTap(opening: number): void {
    if (!this.playing) return;
    this.tap = clamp(opening, 0, 1);
    if (this.tap < 0.06) this.tap = 0;
  }
  /** A flick of the shut tap lets one drop fall. */
  oneDrop(): void {
    if (this.playing && this.tap === 0 && this.added < R.burette) this.queued++;
  }
  /** Swirl by hand: `amount` is how far the flask was moved, in metres. */
  shake(amount: number): void {
    if (this.playing) this.swirl = clamp(this.swirl + amount * 6, 0, 1);
  }
  swirlFor(seconds: number): void {
    if (this.playing) this.swirlLeft = Math.max(this.swirlLeft, seconds);
  }

  /** The player says that this is the end-point. Null, or why it cannot be yet. */
  press(): string | null {
    if (!this.playing) return '';
    if (!this.pink) return this.unmixed > 0.05 ? 'The pink has not stayed. Swirl the flask first.' : 'Still colourless. This is not the end-point yet.';
    const over = Math.max(0, round2(reading(this.added) - this.end));
    this.results.push({ flask: this.results.length + 1, stopped: reading(this.added), end: this.end, over, points: pointsFor(over) });
    this.tap = 0;
    this.queued = 0;
    this.phase = 'result';
    this.wait = R.between;
    if (this.results.length === R.flasks && this.results.every((r) => r.points > 0)) this.bonus = timePoints(this.timeLeft);
    return null;
  }

  step(dt: number): void {
    if (this.phase === 'result') {
      this.wait -= dt;
      this.stir(dt, 0);
      if (this.wait > 0) return;
      if (this.results.length >= R.flasks) {
        this.phase = 'over';
        return;
      }
      this.added = this.mixed = this.swirl = this.swirlLeft = this.drip = 0;
      this.phase = 'pour';
      return;
    }
    if (this.phase !== 'pour') return;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    const f = flowOf(this.tap);
    let add = f.stream * dt;
    if (f.every > 0) {
      this.drip += dt;
      if (this.drip >= f.every) {
        this.drip -= f.every;
        add += R.drop;
        this.drops++;
      }
    } else this.drip = 0;
    if (this.queued > 0) {
      add += R.drop * this.queued;
      this.drops += this.queued;
      this.queued = 0;
    }
    this.added = Math.min(R.burette, this.added + add);
    if (this.added >= R.burette) this.tap = 0;
    this.stir(dt, f.stream);
    if (this.timeLeft <= 0) {
      this.tap = 0;
      this.phase = 'over';
    }
  }

  /** Stirring in: slowly by itself, quickly when swirled, and more slowly close to the end-point, where the pink lingers. */
  private stir(dt: number, stream: number): void {
    if (this.swirlLeft > 0) {
      this.swirlLeft -= dt;
      this.swirl = Math.min(1, this.swirl + dt * 6);
    }
    const left = this.end - this.mixed;
    const slow = left > 1.5 || left < 0 ? 1 : 0.35 + 0.43 * left;
    const rate = 0.15 + (stream > 0 ? 0.6 : 0) + 7 * this.swirl * slow;
    this.mixed += (this.added - this.mixed) * (1 - Math.exp(-rate * dt));
    if (this.added - this.mixed < 0.004) this.mixed = this.added;
    this.swirl *= Math.exp(-dt / 0.5);
  }
}
