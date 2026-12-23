// The pendulum's rules, with no graphics: how it swings, the stop-clock, and what the student's timings show.
//
// The model: a small ball on a light string, pulled aside by 5° or 10°, swings with the period T = 2π√(l/g). That is the
// result for small swings. The full result is longer by a factor of about 1 + θ²/16 (θ in radians): 0.19 % for 10°,
// which is far less than anyone can time by hand, so it is left out. Air resistance makes the swing die away slowly;
// its effect on the period is far smaller still.
// The ball is treated as a point at the end of the string. It is drawn large (0.2 m in radius) so that it can be seen
// and taken hold of: a solid ball of that size would really take 0.8 % longer on the string of 1.00 m, 0.16 % longer
// on 2.25 m and 0.05 % longer on 4.00 m (its own turning, a factor of √(1 + 2r²/5l²)), which is left out too.
import { G } from '../../physics';

/** lengths of the string, from the clamp to the middle of the ball, in metres */
export const LENGTHS = [1.0, 2.25, 4.0] as const;
/** masses of the three balls, in kilograms: all the same size */
export const MASSES = [5, 10, 20] as const;
/** how far aside the ball is pulled, in degrees */
export const PULLS = [5, 10] as const;
/** how many swings are timed */
export const SWINGS = 10;
/** the swing's size falls by this fraction each second, about: a model value */
const FADE = 0.004;
/** how far from the end of the tenth swing the clock may be stopped, in seconds, for the timing to count */
export const GRACE = 0.55;
/** two periods closer than this, in seconds, are the same as far as hand timing can tell */
export const SAME = 0.13;

const RAD = Math.PI / 180;

/** the time for one complete swing, there and back, in seconds */
export const period = (length: number): number => 2 * Math.PI * Math.sqrt(length / G);
/** by what factor the period is longer for a swing of this size (the first term left out of the model) */
export const stretch = (degrees: number): number => 1 + (degrees * RAD) ** 2 / 16;

export interface Run {
  mass: number;
  length: number;
  pull: number;
  /** the time on the stop-clock for ten swings, in seconds, to a tenth */
  ten: number;
  /** one swing: that time divided by ten */
  one: number;
}

/** What two timings that differ in one thing only have to say about it. */
export type Finding = 'mass' | 'length' | 'pull';

export class PendulumModel {
  length: number = LENGTHS[2];
  mass: number = MASSES[0];
  /** the size of the swing, in degrees */
  pull = 0;
  state: 'rest' | 'held' | 'swinging' = 'rest';
  /** seconds since the ball was let go */
  t = 0;
  /** the angle in the hand while the ball is held, in degrees, positive to the visitor's right */
  private hand = 0;

  /** the stop-clock: seconds shown, and whether it is running */
  clock = 0;
  timing = false;
  /** what went wrong with the last timing, if anything */
  slip: 'early' | 'late' | null = null;
  readonly runs: Run[] = [];
  readonly found = new Set<Finding>();
  /** the last two timings changed more than one thing at once, so they cannot be compared */
  mixed = false;

  get period(): number {
    return period(this.length);
  }
  /** the string's angle from the vertical, in degrees, positive to the visitor's right */
  get angle(): number {
    if (this.state === 'held') return this.hand;
    if (this.state === 'rest') return 0;
    return this.pull * Math.exp(-FADE * this.t) * Math.cos((2 * Math.PI * this.t) / this.period);
  }
  /** complete swings since the clock was started; a clock stopped a moment before the end of the tenth has timed ten */
  get swings(): number {
    if (!this.timing && this.clock > 0 && !this.slip) return SWINGS;
    return Math.floor(this.clock / this.period + 1e-6);
  }
  get last(): Run | null {
    return this.runs[this.runs.length - 1] ?? null;
  }

  /** Take hold of the ball, or move it while it is held. It goes no further aside than the larger mark. */
  hold(degrees: number): void {
    if (this.state !== 'held') this.dropClock();
    this.state = 'held';
    const most = PULLS[PULLS.length - 1];
    this.hand = Math.max(-most, Math.min(most, degrees));
  }
  /** Let go, from the nearer of the two marks. A ball that was hardly moved just hangs. */
  release(): void {
    if (this.state !== 'held') return;
    const a = Math.abs(this.hand);
    if (a < PULLS[0] / 2) {
      this.rest();
      return;
    }
    const mark = a < (PULLS[0] + PULLS[1]) / 2 ? PULLS[0] : PULLS[1];
    this.pull = Math.sign(this.hand) * mark;
    this.t = 0;
    this.state = 'swinging';
  }
  /** The ball is steadied and hangs still. */
  rest(): void {
    this.state = 'rest';
    this.pull = 0;
    this.hand = 0;
    this.dropClock();
  }
  setMass(mass: number): void {
    if (mass === this.mass) return;
    this.rest();
    this.mass = mass;
  }
  /** Wind the clamp up or down to any height; the ball hangs still meanwhile. */
  setLength(length: number): void {
    const next = Math.max(LENGTHS[0], Math.min(LENGTHS[LENGTHS.length - 1], length));
    if (next === this.length) return;
    this.rest();
    this.length = next;
  }
  /** The clamp settles on the nearest of the three marks. */
  settle(): void {
    this.length = LENGTHS.reduce((best, l) => (Math.abs(l - this.length) < Math.abs(best - this.length) ? l : best), LENGTHS[0] as number);
  }

  private dropClock(): void {
    this.timing = false;
    this.clock = 0;
  }

  /** Press the button of the stop-clock. Returns the run if one was completed. */
  press(): Run | null {
    if (!this.timing) {
      if (this.state !== 'swinging') return null;
      this.timing = true;
      this.clock = 0;
      this.slip = null;
      return null;
    }
    this.timing = false;
    const off = this.clock - SWINGS * this.period;
    this.slip = off < -GRACE ? 'early' : off > GRACE ? 'late' : null;
    if (this.slip) return null;
    const ten = Math.round(this.clock * 10) / 10;
    const run: Run = { mass: this.mass, length: this.length, pull: Math.abs(this.pull), ten, one: ten / SWINGS };
    this.compare(run);
    this.runs.push(run);
    return run;
  }

  /** Set a new timing beside those before it. */
  private compare(run: Run): void {
    let fair = false;
    for (const r of this.runs) {
      const dm = r.mass !== run.mass;
      const dl = r.length !== run.length;
      const dp = r.pull !== run.pull;
      if (Number(dm) + Number(dl) + Number(dp) !== 1) continue;
      fair = true;
      const gap = Math.abs(r.one - run.one);
      if (dl && gap > SAME) this.found.add('length');
      if (dm && gap <= SAME) this.found.add('mass');
      if (dp && gap <= SAME) this.found.add('pull');
    }
    this.mixed = this.runs.length > 0 && !fair;
  }

  /** While the clock runs: on to the ninth swing, by whole swings, so the ball is at the same place on its path. */
  skip(): boolean {
    const n = SWINGS - 1 - this.swings;
    if (!this.timing || n <= 0) return false;
    this.t += n * this.period;
    this.clock += n * this.period;
    return true;
  }

  step(dt: number): void {
    if (this.state !== 'swinging') return;
    this.t += dt;
    if (this.timing) this.clock += dt;
  }

  get solved(): boolean {
    return this.found.has('mass') && this.found.has('length');
  }
}
