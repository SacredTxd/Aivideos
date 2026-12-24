// The skydive on plain numbers: the fall, the parachute, the landing, the phases of the graph and the points. No
// three.js here, so the unit tests can work every figure that is shown.
//
//   Downwards is positive.
//   weight            W = m g                        80 kg × 10 N/kg = 800 N, the same all the way down
//   air resistance    R = b v²                       upwards, against the motion
//   resultant force   F = W - R                      downwards when positive
//   acceleration      a = F ÷ m
//   terminal velocity where R = W:  v = √(W ÷ b)     50 m/s falling flat, 5 m/s under the open parachute
//
// The model keeps the density of the air the same at every height, and it follows the downward motion only: what the
// student does with the steering handles moves them over the ground and changes nothing here.

export const DIVE = {
  /** the student and their kit, in kilograms */
  mass: 80,
  /** gravitational field strength, in newtons per kilogram */
  g: 10,
  /** air resistance = b × speed², in newtons with the speed in metres per second */
  bFlat: 0.32,
  bOpen: 32,
  /** seconds the parachute takes to fill once the handle is pulled */
  fill: 4,
  /** metres above the field where the helicopter hovers */
  height: 1500,
  /** the line on the height gauge: open at this height */
  openAt: 500,
  /** below this many metres there is not enough height left to slow down */
  tooLow: 120,
  /** the fastest landing that is safe, in m/s */
  safe: 6,
  /** seconds between two points of the graph */
  every: 0.1,
} as const;

const HOUR = 1 / 200;

export const WEIGHT = DIVE.mass * DIVE.g;
/** air resistance in newtons at a speed in m/s */
export const resistance = (b: number, v: number): number => b * v * v;
/** where air resistance equals the weight, in m/s */
export const terminal = (b: number): number => Math.sqrt(WEIGHT / b);
/** b, t seconds after the handle was pulled: from 0.32 to 32 in 4 s, by the same factor every second */
export const filling = (t: number): number => DIVE.bFlat * Math.pow(DIVE.bOpen / DIVE.bFlat, Math.min(1, Math.max(0, t / DIVE.fill)));

/** One moment of the dive. */
export interface Moment {
  /** seconds since the student left the helicopter */
  t: number;
  /** metres above the ground */
  h: number;
  /** velocity downwards, m/s */
  v: number;
  /** air resistance, N */
  r: number;
  /** the factor in R = b v² */
  b: number;
}

export type Phase = 'A' | 'B' | 'C' | 'D' | 'E';
/** near enough to a steady speed: within 1% of the terminal velocity */
export const NEAR_TOP = 0.99 * terminal(DIVE.bFlat);
export const NEAR_LOW = 1.01 * terminal(DIVE.bOpen);
/** air resistance is still small while it is under a tenth of the weight */
export const SMALL = 0.1 * WEIGHT;

export class DiveModel {
  t = 0;
  h: number;
  v = 0;
  /** when the handle was pulled, and how high up; null until then */
  openedAt: { t: number; h: number; v: number } | null = null;
  /** the first moment the velocity was within 1% of the terminal velocity */
  topAt: number | null = null;
  /** the first moment under the parachute with the velocity within 1% of the new terminal velocity */
  lowAt: number | null = null;
  /** the largest air resistance met, in N, once the parachute was opened */
  peak = 0;
  /** true once the ground is reached */
  down = false;
  readonly samples: Moment[] = [];
  private next = 0;

  constructor(height: number = DIVE.height) {
    this.h = height;
    this.keep();
  }

  get b(): number {
    return this.openedAt ? filling(this.t - this.openedAt.t) : DIVE.bFlat;
  }
  get resistance(): number {
    return resistance(this.b, this.v);
  }
  /** resultant force, downwards when positive */
  get resultant(): number {
    return WEIGHT - this.resistance;
  }
  get acceleration(): number {
    return this.resultant / DIVE.mass;
  }
  get now(): Moment {
    return { t: this.t, h: this.h, v: this.v, r: this.resistance, b: this.b };
  }
  get phase(): Phase {
    return phaseAt(this, this.now);
  }

  open(): void {
    if (this.openedAt || this.down) return;
    this.openedAt = { t: this.t, h: this.h, v: this.v };
    this.keep();
  }

  /** @param floor the height of whatever is below the student: 0 on the field, more over a roof */
  step(dt: number, floor = 0): void {
    let left = dt;
    while (left > 1e-9 && !this.down) {
      const k = Math.min(HOUR, left);
      left -= k;
      // midpoint rule: air resistance changes with the speed during the step
      const a1 = this.acceleration;
      const half = this.v + (a1 * k) / 2;
      const b = this.openedAt ? filling(this.t + k / 2 - this.openedAt.t) : DIVE.bFlat;
      const a2 = (WEIGHT - resistance(b, half)) / DIVE.mass;
      this.v = Math.max(0, this.v + a2 * k);
      this.h -= half * k;
      this.t += k;
      if (!this.openedAt && this.topAt === null && this.v >= NEAR_TOP) this.topAt = this.t;
      if (this.openedAt) {
        this.peak = Math.max(this.peak, this.resistance);
        if (this.lowAt === null && this.v <= NEAR_LOW && this.t - this.openedAt.t > 1) this.lowAt = this.t;
      }
      if (this.h <= floor) {
        this.h = floor;
        this.down = true;
        this.keep();
      } else if (this.t >= this.next) this.keep();
    }
  }

  get landedSafely(): boolean {
    return this.down && this.v <= DIVE.safe;
  }

  private keep(): void {
    this.samples.push(this.now);
    this.next = this.t + DIVE.every - 1e-6;
  }

  /** The dive at a moment that has passed, between the two nearest points of the graph. */
  at(t: number): Moment {
    return momentAt(this.samples, t);
  }
}

export function momentAt<T extends { t: number }>(samples: readonly T[], t: number): T {
  let lo = 0;
  let hi = samples.length - 1;
  if (t <= samples[0].t) return samples[0];
  if (t >= samples[hi].t) return samples[hi];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const [a, b] = [samples[lo], samples[hi]];
  const k = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0;
  const out = { ...a } as Record<string, unknown>;
  for (const [key, from] of Object.entries(a)) {
    const to = (b as Record<string, unknown>)[key];
    if (typeof from === 'number' && typeof to === 'number') out[key] = from + (to - from) * k;
  }
  return out as T;
}

type Marks = Pick<DiveModel, 'openedAt' | 'topAt' | 'lowAt'>;

/**
 * The part of the graph a moment belongs to.
 *   A  air resistance is still less than a tenth of the weight
 *   B  air resistance grows, the acceleration gets smaller
 *   C  terminal velocity (within 1%)
 *   D  the parachute is open and slows the diver down
 *   E  the new, lower terminal velocity (within 1%)
 */
export function phaseAt(marks: Marks, m: Moment): Phase {
  if (marks.openedAt && m.t >= marks.openedAt.t) return marks.lowAt !== null && m.t >= marks.lowAt ? 'E' : 'D';
  if (marks.topAt !== null && m.t >= marks.topAt) return 'C';
  return m.r < SMALL ? 'A' : 'B';
}

/** Where each phase begins and ends, in seconds, for the marks on the graph. */
export function phases(d: DiveModel): { phase: Phase; from: number; to: number }[] {
  const out: { phase: Phase; from: number; to: number }[] = [];
  for (const m of d.samples) {
    const phase = phaseAt(d, m);
    const last = out[out.length - 1];
    if (last?.phase === phase) last.to = m.t;
    else {
      if (last) last.to = m.t;
      out.push({ phase, from: m.t, to: m.t });
    }
  }
  return out;
}

/* --------------------------------------------------------------------------------------------- under the canopy */

/** How the parachute moves over the ground. It has nothing to do with the fall, which goes on at its own speed. */
export const GLIDE = {
  /** speed forwards through the air, in m/s, with both handles up and with both pulled down */
  speed: 5,
  slow: 1.5,
  /** degrees turned in a second with one handle pulled right down */
  turn: 36,
  /** the wind near the ground, in m/s: it blows towards the east */
  wind: { x: 1.2, z: 0.3 },
  /** times faster while the student holds the "faster" control */
  hurry: 4,
  /** …and high up, where there is nothing to steer for yet, from this height in metres */
  high: { from: 260, hurry: 8 },
} as const;

/* ------------------------------------------------------------------------------------------------------- points */

/** the rings on the grass, from the middle outwards: radius in metres and points */
export const RINGS = [
  { r: 3, points: 200 },
  { r: 6, points: 170 },
  { r: 9, points: 140 },
  { r: 12, points: 110 },
] as const;
/** down on the field, but outside the rings */
export const ON_FIELD = 60;
export const SOFT = 200;
/** opened at the line or above it, a little below it, or late */
export const OPENING = { good: 300, late: 150, risky: 40 } as const;
export const CALL = 300;

/** Points for "Terminal velocity!": what share of 50 m/s the diver was falling at. A call long after the velocity stopped rising is worth a little less. */
export function callPoints(v: number, late = 0): number {
  const share = v / terminal(DIVE.bFlat);
  if (share >= 0.99) return Math.max(200, CALL - Math.floor(Math.max(0, late - 3)) * 10);
  if (share >= 0.95) return 220;
  if (share >= 0.9) return 140;
  if (share >= 0.75) return 60;
  return 0;
}
export const openPoints = (h: number): number => (h >= DIVE.openAt ? OPENING.good : h >= 400 ? OPENING.late : OPENING.risky);
export const landPoints = (metres: number, onField: boolean): number => RINGS.find((r) => metres <= r.r)?.points ?? (onField ? ON_FIELD : 0);
export const MAX_SCORE = CALL + OPENING.good + SOFT + RINGS[0].points;

/* -------------------------------------------------------------------------------------------------- the climb */

export const CLIMB = {
  /** how fast the helicopter climbs, in m/s */
  speed: 7.5,
  /** the climb is shown this many times faster than it is */
  clock: 5,
  /** seconds to gather speed at the start and to come to rest at the top, on the screen */
  ease: 3,
} as const;
/** Height of the helicopter on the screen's clock: it eases into its climb and out of it. */
export function climbHeight(seconds: number, top: number = DIVE.height): number {
  const v = CLIMB.speed * CLIMB.clock;
  const e = CLIMB.ease;
  const total = top / v + e;
  const t = Math.min(total, Math.max(0, seconds));
  if (t < e) return (v * t * t) / (2 * e);
  if (t > total - e) return top - (v * (total - t) * (total - t)) / (2 * e);
  return v * (t - e / 2);
}
/** seconds on the screen from the ground to the top */
export const climbTime = (top: number = DIVE.height): number => top / (CLIMB.speed * CLIMB.clock) + CLIMB.ease;
