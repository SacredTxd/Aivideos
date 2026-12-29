// Put it in orbit: the motion of the satellite and the score, without the 3D code so the unit tests can fly it.
//
// Only one force acts on the satellite, the Earth's gravity: g = GM/r² towards the Earth's centre. Its path is worked out
// from its place and velocity in steps of time. Simplifications, said in the rules or here: the Earth is a perfect sphere, the
// orbits lie over the equator (Singapore, 1.35° north of it, is taken to be on it), and a burn of the engine changes the speed
// at once. Distances are in km, times in s, speeds in km/s.
import { EARTH } from '../../stations/sims/rocket/rocket-gravity.model';

/** GM in km³/s² */
export const GM = EARTH.gm / 1e9;
export const R = EARTH.radius;
/** the satellite is let go this high, km */
export const LOW_HEIGHT = 1000;
export const LOW = R + LOW_HEIGHT;
/** one turn of the Earth against the stars, s: 23 h 56 min 4 s */
export const DAY = 86164;
/** the radius of the orbit that takes one turn of the Earth, km */
export const GEO = Math.cbrt(GM * (DAY / (2 * Math.PI)) ** 2);
/** below this height a satellite dips into the air and burns up, km */
export const AIR = 100;

export const circular = (r: number): number => Math.sqrt(GM / r);
export const period = (a: number): number => 2 * Math.PI * Math.sqrt(a ** 3 / GM);

export interface Path {
  /** half the long axis, km; infinite if it never comes back */
  a: number;
  /** 0 is a circle, 1 or more never comes back */
  e: number;
  /** the nearest and the furthest distance from the Earth's centre, km */
  near: number;
  far: number;
}
/** The path of a satellite that leaves a distance `r` with a speed `v` square to the line from the Earth's centre. */
export function pathOf(r: number, v: number): Path {
  const s = (v / circular(r)) ** 2;
  if (s >= 2 - 1e-9) return { a: Infinity, e: s - 1, near: r, far: Infinity };
  const a = r / (2 - s);
  const other = 2 * a - r;
  return { a, e: Math.abs(s - 1), near: Math.min(r, other), far: Math.max(r, other) };
}

/** the cheapest way up: from the low circle to the high one by two burns, km/s, and the time from one to the other, s */
export const HALF = (LOW + GEO) / 2;
export const BURN_1 = Math.sqrt(GM * (2 / LOW - 1 / HALF)) - circular(LOW);
export const BURN_2 = circular(GEO) - Math.sqrt(GM * (2 / GEO - 1 / HALF));
export const CLIMB = period(HALF) / 2;
/** degrees that the Earth turns while the satellite climbs, and how far ahead of the satellite Singapore must be when it sets off */
export const TURNS = (CLIMB / DAY) * 360;
export const LEAD = 180 - TURNS;

export const ROUNDS = [
  { id: 'circle', worth: 300 },
  { id: 'climb', worth: 300 },
  { id: 'singapore', worth: 400 },
] as const;

/** what the lever sets in each part: from 0 to `most` km/s, in steps */
export const DIALS = {
  throw: { most: 12, step: 0.05, start: 4 },
  burn1: { most: 2.6, step: 0.01, start: 0.8 },
  burn2: { most: 2.2, step: 0.01, start: 0.4 },
} as const;

/** a throw counts as a circle when its path is no more out of round than this */
export const ROUND = 0.02;
/** the points of a circle at the first, second, third and fourth try */
export const TRIES = [300, 230, 160, 90] as const;

/** The points of the climb: 300 when the last orbit lies on the ring, less for each hundredth that its near and far points are off. */
export function climbPoints(end: Path): number {
  if (!Number.isFinite(end.far) || end.near < R + AIR) return 0;
  const off = (Math.abs(end.near - GEO) + Math.abs(end.far - GEO)) / GEO;
  return Math.round(ROUNDS[1].worth * Math.max(0, 1 - Math.max(0, off - 0.03) / 0.6));
}
/** The points of the third round, from how many degrees beside Singapore the satellite arrives. */
export const singaporePoints = (off: number): number => Math.round(ROUNDS[2].worth * Math.max(0, 1 - Math.max(0, Math.abs(off) - 3) / 60));

/** an angle in degrees from -180 to 180 */
export const turn = (deg: number): number => ((((deg + 180) % 360) + 360) % 360) - 180;

export type Phase =
  /** round 1: the student sets the speed / the satellite flies */
  | 'throw'
  | 'flight'
  /** round 2: the first burn is set, the climb, the second burn is set */
  | 'burn1'
  | 'rise'
  | 'burn2'
  /** round 3: waiting for the moment, and the climb */
  | 'wait'
  | 'chase'
  /** how a round went, for a few seconds */
  | 'shown'
  | 'done';

export type Fate = 'circle' | 'slow' | 'fast' | 'fell' | 'gone';

/** seconds that a result stays on show */
const SHOW = 4;
/** seconds of the orbit for one second on the screen */
const RATE = { flight: 900, fall: 380, rise: 2600, wait: 300, chase: 2600 } as const;
/** no throw takes longer to show than this, s */
const LONGEST = 9;

export class OrbitModel {
  round = 0;
  phase: Phase = 'throw';
  /** place and velocity: x and y in the plane of the equator, seen from above the North Pole; the satellite goes anticlockwise, as the Earth turns */
  x: number = LOW;
  y = 0;
  vx = 0;
  vy = 0;
  /** what the lever is set to, km/s */
  dial: number = DIALS.throw.start;
  tries = 0;
  fate: Fate | null = null;
  points = [0, 0, 0];
  /** the change of speed that was used in round 2, km/s */
  used = 0;
  /** how far ahead Singapore was when the satellite left in round 3, degrees */
  left = 0;
  /** degrees beside Singapore at the end, east is positive */
  off = 0;
  /** the way Singapore points from the Earth's centre, degrees */
  singapore = 0;
  /** seconds of the orbit since the round began */
  clock = 0;
  /** the path that was flown, x and y in turn, km */
  trail: number[] = [];
  private wait = 0;
  private rate: number = RATE.flight;
  private flown = 0;
  private apart = 0;

  constructor(private readonly random: () => number = Math.random) {}

  get r(): number {
    return Math.hypot(this.x, this.y);
  }
  get v(): number {
    return Math.hypot(this.vx, this.vy);
  }
  /** where the satellite is round the Earth, degrees */
  get angle(): number {
    return (Math.atan2(this.y, this.x) * 180) / Math.PI;
  }
  /** how far Singapore is ahead of the satellite, 0 to 360 degrees */
  get ahead(): number {
    return (((this.singapore - this.angle) % 360) + 360) % 360;
  }
  get score(): number {
    return this.points.reduce((a, b) => a + b, 0);
  }
  get over(): boolean {
    return this.phase === 'done';
  }
  get dials(): { most: number; step: number } | null {
    return this.phase === 'throw' ? DIALS.throw : this.phase === 'burn1' ? DIALS.burn1 : this.phase === 'burn2' ? DIALS.burn2 : null;
  }
  /** the speed the satellite would leave with now, km/s */
  get leaves(): number {
    return this.phase === 'throw' ? this.dial : this.v + (this.dials ? this.dial : 0);
  }
  /** the path it would take after the burn that is set: shown in round 2 only, for in round 1 the student is to find the speed */
  get plan(): Path | null {
    return this.phase === 'burn1' || this.phase === 'burn2' ? pathOf(this.r, this.leaves) : null;
  }
  get canGo(): boolean {
    return this.phase === 'throw' ? this.dial > 0 : this.phase === 'burn1' || this.phase === 'burn2' ? this.dial > 0 : this.phase === 'wait';
  }

  set(v: number): void {
    const d = this.dials;
    if (!d) return;
    this.dial = Math.min(d.most, Math.max(0, Math.round(v / d.step) * d.step));
  }
  nudge(dir: 1 | -1): void {
    if (this.dials) this.set(this.dial + dir * this.dials.step);
  }

  /** The big button: let the satellite go, or burn. */
  go(): boolean {
    if (!this.canGo) return false;
    if (this.phase === 'throw') {
      this.tries++;
      this.vx = 0;
      this.vy = this.dial;
      this.fate = null;
      this.start('flight');
      const p = pathOf(LOW, this.dial);
      // a throw that falls back is over soon, so it is shown more slowly; a long way out and back is shown faster
      this.rate = p.near < R ? RATE.fall : Number.isFinite(p.a) ? Math.min(4000, Math.max(RATE.flight, period(p.a) / LONGEST)) : 2400;
    } else if (this.phase === 'burn1') {
      this.boost(this.dial);
      this.used = this.dial;
      this.start('rise');
      this.rate = Math.max(RATE.rise, period(pathOf(LOW, this.v).a) / 2 / LONGEST);
    } else if (this.phase === 'burn2') {
      this.boost(this.dial);
      this.used += this.dial;
      const end = pathOf(this.r, this.v);
      this.points[1] = climbPoints(end);
      this.show();
    } else {
      this.left = this.ahead;
      this.boost(BURN_1);
      this.start('chase');
      this.rate = RATE.chase;
    }
    return true;
  }

  private boost(dv: number): void {
    const k = (this.v + dv) / this.v;
    this.vx *= k;
    this.vy *= k;
  }

  private start(p: Phase): void {
    this.phase = p;
    this.flown = 0;
    this.apart = 0;
    this.trail = [this.x, this.y];
  }

  private show(): void {
    this.phase = 'shown';
    this.wait = SHOW;
  }

  /** the satellite on the low circle, at an angle in degrees */
  private low(deg: number): void {
    const a = (deg * Math.PI) / 180;
    this.x = LOW * Math.cos(a);
    this.y = LOW * Math.sin(a);
    const v = circular(LOW);
    this.vx = -v * Math.sin(a);
    this.vy = v * Math.cos(a);
  }

  /** what comes after a result */
  private next(): void {
    this.trail = [];
    if (this.round === 0 && this.fate !== 'circle' && this.tries < TRIES.length) {
      // the same again, with the speed as it was: the student changes it
      this.phase = 'throw';
      this.x = LOW;
      this.y = this.vx = this.vy = 0;
      return;
    }
    this.round++;
    if (this.round === 1) {
      this.phase = 'burn1';
      this.low(0);
      this.dial = DIALS.burn1.start;
    } else if (this.round === 2) {
      this.phase = 'wait';
      this.rate = RATE.wait;
      this.low(0);
      // Singapore starts a little past the right place, so that there is time to work it out
      this.singapore = LEAD - 40 - this.random() * 80;
    } else {
      this.round = 2;
      this.phase = 'done';
    }
  }

  step(dt: number): void {
    if (this.phase === 'shown') {
      this.wait -= dt;
      // at the end of a good round the satellite goes on along its new orbit
      if (this.round !== 0 || this.fate === 'circle') this.move(dt * (this.round === 0 ? RATE.flight : RATE.rise));
      if (this.wait <= 0) this.next();
      return;
    }
    if (this.phase !== 'flight' && this.phase !== 'rise' && this.phase !== 'wait' && this.phase !== 'chase') return;
    this.move(dt * this.rate);
  }

  private move(seconds: number): void {
    let left = seconds;
    while (left > 1e-9) {
      // short steps near the Earth, where the path bends fast
      const d = Math.min(left, 4 + (this.r - LOW) / 900);
      left -= Math.max(1, d);
      if (this.tick(Math.max(1, d))) return;
    }
  }

  /** One step of the motion (velocity Verlet). True when the part is over. */
  private tick(dt: number): boolean {
    const pull = (x: number, y: number): [number, number] => {
      const k = -GM / Math.hypot(x, y) ** 3;
      return [k * x, k * y];
    };
    const before = this.angle;
    const out = this.x * this.vx + this.y * this.vy;
    const [ax, ay] = pull(this.x, this.y);
    this.x += this.vx * dt + (ax * dt * dt) / 2;
    this.y += this.vy * dt + (ay * dt * dt) / 2;
    const [bx, by] = pull(this.x, this.y);
    this.vx += ((ax + bx) * dt) / 2;
    this.vy += ((ay + by) * dt) / 2;
    this.clock += dt;
    this.singapore += (360 * dt) / DAY;
    this.flown += turn(this.angle - before);
    const n = this.trail.length;
    if (this.phase !== 'wait' && this.phase !== 'shown' && n < 6000 && Math.hypot(this.x - this.trail[n - 2], this.y - this.trail[n - 1]) > this.r * 0.02) this.trail.push(this.x, this.y);
    const now = this.x * this.vx + this.y * this.vy;
    if (this.phase === 'flight') {
      if (this.r <= R) return this.land('fell');
      if (this.r > 62000) return this.land(Number.isFinite(pathOf(LOW, this.dial).a) ? 'fast' : 'gone');
      if (this.flown >= 359) {
        const p = pathOf(LOW, this.dial);
        return this.land(p.e <= ROUND ? 'circle' : p.near < R + AIR ? 'fell' : this.dial > circular(LOW) ? 'fast' : 'slow');
      }
    } else if (this.phase === 'rise') {
      // the far point is where it stops moving outwards
      this.apart += dt;
      if (out > 0 && now <= 0 && this.apart > 600) {
        this.trail.push(this.x, this.y);
        this.phase = 'burn2';
        this.dial = DIALS.burn2.start;
        return true;
      }
    } else if (this.phase === 'chase') {
      this.apart += dt;
      if (out > 0 && now <= 0 && this.apart > 600) {
        this.boost(BURN_2);
        this.off = turn(this.angle - this.singapore);
        this.points[2] = singaporePoints(this.off);
        this.show();
        return true;
      }
    }
    return false;
  }

  private land(fate: Fate): true {
    this.fate = fate;
    if (fate === 'circle') this.points[0] = TRIES[this.tries - 1];
    this.show();
    return true;
  }
}
