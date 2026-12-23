// The Fun fair's two rides as plain numbers and formulas, with nothing drawn: the roller coaster's track and
// the speed of its car along it, and the drop tower's hoist, fall and braking. The rides (coaster.ts and
// tower.ts) and the boards beside them read everything from here, and tests/unit/fair-rides.test.ts works
// every figure the boards show.
//
// The models, and what they leave out:
// - Roller coaster. A chain hauls the car to the top of the lift hill at a steady speed and lets go. From there
//   the car runs by gravity alone: energy is transferred from its gravitational potential store to its kinetic
//   store on the way down and back on the way up, and friction and air resistance transfer some to the
//   surroundings. That loss is modelled as a constant resistive force of 6% of the car's weight, so every
//   100 m of track costs as much energy as a 6 m climb. With it
//       v² = v₀² + 2g(h₀ − h) − 2 × 0.06 × g × (distance travelled since the top)
//   and the car's mass cancels out. Real resistance grows with speed; this is a simplification.
// - Drop tower. Free fall with a = g = 10 m/s² for 2.0 s (air resistance ignored), then brakes that slow the
//   gondola evenly to rest: a deceleration of 10 m/s² over the next 20 m.
import { G } from '../../stations/physics';

const HALF = Math.PI / 2;

/* ------------------------------------------------------------------------------------------------------------
 * The roller coaster's track
 * ---------------------------------------------------------------------------------------------------------- */

/** One piece of the track as seen from above: a straight, or a turn (`turn` in radians: positive to the left). */
interface Piece {
  name: string;
  length: number;
  radius?: number;
  turn?: number;
}
const line = (name: string, length: number): Piece => ({ name, length });
const turn = (name: string, radius: number, angle: number): Piece => ({ name, radius, turn: angle, length: radius * Math.abs(angle) });

export const COASTER = {
  /** where the car waits: the middle of the platform. Headings are radians about y (0 = south, +z; west = -90°). */
  start: { x: -6, z: -129, heading: -HALF },
  /** height of the rails at the platform, and at the top of the lift hill, in metres above the ground */
  railLow: 0.75,
  top: 30,
  /** the chain: metres per second, from the platform to the top of the lift hill */
  liftSpeed: 5,
  /** how briskly the car pulls out of the station, in m/s² */
  dispatch: 1.25,
  /** friction and air resistance, as a fraction of the car's weight (see the head of this file) */
  resistance: 0.06,
  /** the speed the brakes bring the car down to, and at which it rolls into the station, in m/s */
  creep: 2,
  /** the car's last metres into the station, slowing evenly to rest */
  parking: 3,
  /** the steepest the track is banked, in radians */
  maxBank: 1.15,
} as const;

/** The track from above, from the platform round and back to it. */
const PLAN: Piece[] = [
  line('station', 3),
  turn('west turn', 6, -HALF),
  line('west side', 29),
  turn('north-west turn', 6, -HALF),
  line('lift hill', 65),
  line('crest', 2),
  turn('first turn', 8, -Math.PI),
  line('first drop and second hill', 63),
  turn('banked turn', 7, Math.PI),
  line('third hill', 49),
  turn('last turn', 5.5, -Math.PI),
  line('brake run', 50),
];
/** distance along the plan at which each piece starts */
const AT: Record<string, number> = {};
{
  let u = 0;
  for (const p of PLAN) {
    AT[p.name] = u;
    u += p.length;
  }
  AT.end = u;
}

/** A height the track passes through: distance along the plan, height of the rails, and slope there (rise per metre of plan). */
type Key = [u: number, y: number, slope: number];
const LIFT = AT['lift hill'];
const LIFT_RUN = 65;
/** the lift hill eases in and out over this many metres and is a straight slope between */
const EASE = 9;
const LIFT_SLOPE = (COASTER.top - COASTER.railLow) / (LIFT_RUN - EASE);

/**
 * The heights of the track, laid out as a road engineer lays out hills: stretches of steady slope joined by
 * curves along which the slope changes evenly (so the bend of every dip and crest is spread out, not sharp).
 * Each stretch ends with the slope given; its height follows from the slopes.
 */
const PROFILE: Key[] = [[0, COASTER.railLow, 0]];
const MARK = { brake: 0, firstValley: 0, secondHill: 0, lastHill: 0 };
{
  const last = () => PROFILE[PROFILE.length - 1];
  /** go on for `length` metres, ending with `slope` */
  const run = (length: number, slope: number) => {
    const [u, y, m] = last();
    if (length > 1e-9) PROFILE.push([u + length, y + ((m + slope) / 2) * length, slope]);
  };
  /** keep the present slope for as long as it takes, then level out over `ease` metres, to arrive level at height `y` */
  const levelAt = (y: number, ease: number) => {
    const [, y0, m] = last();
    run((y - y0 - (m * ease) / 2) / m, m);
    run(ease, 0);
  };
  /** keep the present slope, then level out over `ease` metres, to arrive level at distance `u` */
  const levelBy = (u: number, ease: number) => {
    const [u0, , m] = last();
    run(u - ease - u0, m);
    run(ease, 0);
  };
  const until = (u: number, slope: number) => run(u - last()[0], slope);

  // level from the platform to the foot of the lift hill, then up it to the top
  run(LIFT, 0);
  run(EASE, LIFT_SLOPE);
  run(LIFT_RUN - 2 * EASE, LIFT_SLOPE);
  run(EASE, 0);
  until(AT['first turn'], 0);
  // the first turn sweeps down and round into the first drop: 45° at its steepest, almost to the ground
  until(AT['first drop and second hill'], -0.6);
  run(4, -1);
  levelAt(2, 16);
  MARK.firstValley = last()[0];
  // the second hill: its top is where the banked turn begins
  run(13, 0.9);
  levelBy(AT['banked turn'], 14);
  MARK.secondHill = last()[0];
  // the banked turn, high up where the car is slower, sloping down a little
  run(8, -0.3);
  until(AT['third hill'], -0.3);
  // a dip
  run(6, -0.9);
  levelAt(3, 12);
  // up into the last turn: the third hill, with the turn at its top
  run(11, 0.8);
  run(1, 0.8);
  until(AT['last turn'], 0.15);
  run(6, 0);
  MARK.lastHill = last()[0];
  until(AT['brake run'], -0.4);
  // down to the brake run and level into the station
  run(5, -0.9);
  levelAt(COASTER.railLow, 14);
  MARK.brake = last()[0];
  until(AT.end, 0);
}

/** Height of the rails and their slope at a distance along the plan (a cubic between the keys). */
function profile(u: number): { y: number; slope: number } {
  let i = 0;
  while (i < PROFILE.length - 2 && u > PROFILE[i + 1][0]) i++;
  const [u0, y0, m0] = PROFILE[i];
  const [u1, y1, m1] = PROFILE[i + 1];
  const h = u1 - u0;
  const t = Math.min(1, Math.max(0, (u - u0) / h));
  const t2 = t * t;
  const t3 = t2 * t;
  const y = (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m1;
  const slope = ((6 * t2 - 6 * t) * y0 + (3 * t2 - 4 * t + 1) * h * m0 + (-6 * t2 + 6 * t) * y1 + (3 * t2 - 2 * t) * h * m1) / h;
  return { y, slope };
}

/** Where the plan is at a distance along it: position on the map, heading, and how sharply it turns (1/radius, positive to the left). */
function plan(u: number): { x: number; z: number; heading: number; curve: number } {
  let x: number = COASTER.start.x;
  let z: number = COASTER.start.z;
  let heading: number = COASTER.start.heading;
  let left = u;
  for (const p of PLAN) {
    const d = Math.min(left, p.length);
    if (p.radius === undefined || p.turn === undefined) {
      x += Math.sin(heading) * d;
      z += Math.cos(heading) * d;
      if (left <= p.length) return { x, z, heading, curve: 0 };
    } else {
      const side = Math.sign(p.turn);
      // the centre of the turn lies to the left of the heading for a left turn
      const cx = x + side * p.radius * Math.cos(heading);
      const cz = z - side * p.radius * Math.sin(heading);
      const now = heading + (side * d) / p.radius;
      x = cx - side * p.radius * Math.cos(now);
      z = cz + side * p.radius * Math.sin(now);
      heading = now;
      if (left <= p.length) return { x, z, heading, curve: side / p.radius };
    }
    left -= p.length;
  }
  return { x, z, heading, curve: 0 };
}

/** One point of the track. */
export interface TrackPoint {
  /** distance along the rails from the platform, in metres */
  s: number;
  x: number;
  /** height of the rails above the ground */
  y: number;
  z: number;
  /** the way the car travels: a unit vector */
  tx: number;
  ty: number;
  tz: number;
  /** how sharply the track turns on the map: 1/radius, positive to the left */
  curve: number;
  /** how far the track leans into the turn, in radians: positive leans to the left */
  bank: number;
}

/** how far apart the track's points are along the plan, in metres */
const STEP = 0.25;

interface Track {
  points: TrackPoint[];
  /** length of the rails, once round */
  length: number;
  /** distance along the rails to: the foot of the lift hill, the top where the chain lets go, the brakes, the end of the brakes */
  lift: number;
  release: number;
  brake: number;
  brakeEnd: number;
}

function buildTrack(): Track {
  const n = Math.round(AT.end / STEP);
  const points: TrackPoint[] = [];
  const mark = { lift: 0, release: 0, brake: 0, brakeEnd: 0 };
  let s = 0;
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * AT.end;
    const p = plan(u);
    const h = profile(u);
    if (i > 0) {
      const q = points[i - 1];
      s += Math.hypot(p.x - q.x, h.y - q.y, p.z - q.z);
    }
    const len = Math.hypot(1, h.slope);
    points.push({ s, x: p.x, y: h.y, z: p.z, tx: Math.sin(p.heading) / len, ty: h.slope / len, tz: Math.cos(p.heading) / len, curve: p.curve, bank: 0 });
    if (u <= LIFT) mark.lift = s;
    if (u <= LIFT + LIFT_RUN) mark.release = s;
    if (u <= MARK.brake) mark.brake = s;
    if (u <= AT.end - COASTER.parking - 1) mark.brakeEnd = s;
  }
  return { points, length: s, ...mark };
}

/** the track, worked out once */
export const TRACK: Track = buildTrack();

/** The point of the track at a distance along the rails (the distance wraps round at the platform). */
export function trackAt(s: number): TrackPoint {
  const L = TRACK.length;
  const d = ((s % L) + L) % L;
  const pts = TRACK.points;
  // the points are evenly spaced along the plan, and nearly so along the rails: guess, then walk
  let i = Math.min(pts.length - 2, Math.floor((d / L) * (pts.length - 1)));
  while (i > 0 && pts[i].s > d) i--;
  while (i < pts.length - 2 && pts[i + 1].s <= d) i++;
  const a = pts[i];
  const b = pts[i + 1];
  const k = Math.min(1, Math.max(0, (d - a.s) / (b.s - a.s)));
  const mix = (p: number, q: number) => p + (q - p) * k;
  const tx = mix(a.tx, b.tx);
  const ty = mix(a.ty, b.ty);
  const tz = mix(a.tz, b.tz);
  const len = Math.hypot(tx, ty, tz);
  return { s: d, x: mix(a.x, b.x), y: mix(a.y, b.y), z: mix(a.z, b.z), tx: tx / len, ty: ty / len, tz: tz / len, curve: mix(a.curve, b.curve), bank: mix(a.bank, b.bank) };
}

/** Height of the rails at a distance along them. */
export const heightAt = (s: number): number => trackAt(s).y;

/**
 * The car's speed while it runs by gravity alone, from the energy it has left:
 * v² = v₀² + 2g(h₀ − h) − 2 × resistance × g × distance since the chain let go.
 */
export function freeSpeed(s: number): number {
  const v2 = COASTER.liftSpeed ** 2 + 2 * G * (COASTER.top - heightAt(s)) - 2 * COASTER.resistance * G * (s - TRACK.release);
  return Math.sqrt(Math.max(0, v2));
}

/** The same with nothing lost to the surroundings: v² = v₀² + 2g(h₀ − h). */
export const idealSpeed = (height: number): number => Math.sqrt(COASTER.liftSpeed ** 2 + 2 * G * (COASTER.top - height));

export type CoasterPhase = 'station' | 'lift' | 'run' | 'brakes' | 'home';

/** Which part of the ride a distance along the rails is in. */
export function phaseAt(s: number): CoasterPhase {
  if (s < TRACK.lift) return 'station';
  if (s < TRACK.release) return 'lift';
  if (s < TRACK.brake) return 'run';
  if (s < TRACK.brakeEnd) return 'brakes';
  return 'home';
}

/** The car's speed at a distance along the rails once it is up to speed (the pull out of the station aside). */
export function speedAt(s: number): number {
  const T = TRACK;
  if (s < T.release) return COASTER.liftSpeed;
  if (s < T.brake) return freeSpeed(s);
  const c = COASTER.creep;
  if (s < T.brakeEnd) {
    // the brakes take the car evenly from the speed it arrives with down to a crawl
    const vb = freeSpeed(T.brake);
    return Math.sqrt(vb * vb - (vb * vb - c * c) * ((s - T.brake) / (T.brakeEnd - T.brake)));
  }
  // and it slows evenly to rest over its last metres
  const left = T.length - s;
  return left >= COASTER.parking ? c : c * Math.sqrt(Math.max(0, left) / COASTER.parking);
}

// how far the track leans in a turn: so that, at the speed the car passes, the push of the seat is straight
// up through the rider. Worked out once, then smoothed along the rails so the lean comes on gradually.
{
  const pts = TRACK.points;
  const raw = pts.map((p) => Math.max(-COASTER.maxBank, Math.min(COASTER.maxBank, Math.atan((speedAt(p.s) ** 2 * p.curve) / G))));
  const reach = Math.round(6 / STEP);
  let pass = raw;
  for (let k = 0; k < 2; k++) {
    const next = new Array<number>(pass.length);
    let sum = 0;
    const n = pass.length - 1;
    for (let j = -reach; j <= reach; j++) sum += pass[(((j % n) + n) % n)];
    for (let i = 0; i < pass.length; i++) {
      next[i] = sum / (2 * reach + 1);
      sum += pass[(((i + reach + 1) % n) + n) % n] - pass[(((i - reach) % n) + n) % n];
    }
    pass = next;
  }
  pts.forEach((p, i) => (p.bank = pass[i]));
  // the ends are the same point
  pts[pts.length - 1].bank = pts[0].bank;
}

/** One ride, stepped through time. */
export class CoasterRun {
  /** distance along the rails from the platform, in metres */
  s = 0;
  /** speed in m/s */
  v = 0;
  /** seconds since the car set off */
  time = 0;
  done = false;
  /** the highest and the fastest the car has been, and where it was fastest */
  maxHeight: number = COASTER.railLow;
  maxSpeed = 0;
  maxSpeedAt: { s: number; height: number } = { s: 0, height: COASTER.railLow };

  get phase(): CoasterPhase {
    return phaseAt(this.s);
  }
  get height(): number {
    return heightAt(this.s);
  }

  step(dt: number): void {
    if (this.done) return;
    // short steps, so the car does not skip over the top of a hill
    const n = Math.max(1, Math.ceil(dt / (1 / 240)));
    const h = dt / n;
    for (let i = 0; i < n && !this.done; i++) {
      const want = speedAt(this.s);
      // pulling out of the station the car gathers speed; after that its speed is set by where it is
      if (this.s < TRACK.release && this.v < want) this.v = Math.min(want, this.v + COASTER.dispatch * h);
      else this.v = want;
      this.s += Math.max(this.v, 0.06) * h;
      this.time += h;
      if (this.s >= TRACK.length - 0.004) {
        this.s = TRACK.length;
        this.v = 0;
        this.done = true;
      }
      const y = heightAt(this.s);
      if (y > this.maxHeight) this.maxHeight = y;
      if (this.v > this.maxSpeed) {
        this.maxSpeed = this.v;
        this.maxSpeedAt = { s: this.s, height: y };
      }
    }
  }
}

export interface CoasterFigures {
  /** length of the track, in metres */
  length: number;
  /** the greatest height: the top of the lift hill */
  top: number;
  /** the greatest speed, in m/s, and the height of the rails where the car reaches it */
  topSpeed: number;
  topSpeedHeight: number;
  /** how long one ride lasts, in seconds */
  time: number;
}

let figures: CoasterFigures | null = null;
/** The figures of one whole ride, for the board beside the platform. */
export function coasterFigures(): CoasterFigures {
  if (figures) return figures;
  const run = new CoasterRun();
  while (!run.done && run.time < 600) run.step(1 / 60);
  figures = { length: TRACK.length, top: run.maxHeight, topSpeed: run.maxSpeed, topSpeedHeight: run.maxSpeedAt.height, time: run.time };
  return figures;
}

/** metres per second as kilometres per hour */
export const kmh = (v: number): number => v * 3.6;

/* ------------------------------------------------------------------------------------------------------------
 * The drop tower
 * ---------------------------------------------------------------------------------------------------------- */

export const TOWER = {
  /** how high the gondola is hoisted, in metres above where the riders get on */
  top: 45,
  /** the hoist's speed, in m/s, and how briskly it starts and stops, in m/s² */
  hoistSpeed: 3.5,
  hoistAccel: 1.2,
  /** how long the gondola hangs at the top before it is let go, in seconds */
  hold: 3.5,
  /** the free fall lasts this long, in seconds */
  fallTime: 2,
  /** the brakes' deceleration, in m/s² */
  braking: 10,
  /** the speed the gondola is lowered at for the last metres, in m/s */
  lowerSpeed: 1.6,
} as const;

/** Distance fallen from rest in free fall: s = ½gt². */
export const fallen = (t: number): number => 0.5 * G * t * t;
/** Speed after falling from rest for a time: v = gt. */
export const fallSpeed = (t: number): number => G * t;
/** Distance needed to stop from a speed with a steady deceleration: v² = 2ad. */
export const stoppingDistance = (v: number, a: number): number => (v * v) / (2 * a);

export interface TowerFigures {
  /** the free fall: how far, for how long, and the speed at the end of it */
  fall: number;
  fallTime: number;
  topSpeed: number;
  /** the brakes: how far and for how long */
  brakeDistance: number;
  brakeTime: number;
  /** the height at which the gondola is let go, at which the brakes come on, and at which it has stopped */
  top: number;
  brakeAt: number;
  restAt: number;
}

export function towerFigures(): TowerFigures {
  const fall = fallen(TOWER.fallTime);
  const topSpeed = fallSpeed(TOWER.fallTime);
  const brakeDistance = stoppingDistance(topSpeed, TOWER.braking);
  return { fall, fallTime: TOWER.fallTime, topSpeed, brakeDistance, brakeTime: topSpeed / TOWER.braking, top: TOWER.top, brakeAt: TOWER.top - fall, restAt: TOWER.top - fall - brakeDistance };
}

export type TowerPhase = 'hoist' | 'hold' | 'fall' | 'brakes' | 'lower' | 'home';

/** One ride on the drop tower, stepped through time. Height is in metres above where the riders get on. */
export class TowerRun {
  height = 0;
  /** velocity in m/s: positive going up, negative coming down */
  v = 0;
  phase: TowerPhase = 'hoist';
  /** seconds in the present phase, and since the ride began */
  clock = 0;
  time = 0;
  done = false;
  /** the greatest speed on the way down */
  maxSpeed = 0;

  step(dt: number): void {
    const n = Math.max(1, Math.ceil(dt / (1 / 240)));
    const h = dt / n;
    for (let i = 0; i < n && !this.done; i++) this.tick(h);
  }

  private to(phase: TowerPhase): void {
    this.phase = phase;
    this.clock = 0;
  }

  private tick(h: number): void {
    const F = towerFigures();
    this.clock += h;
    this.time += h;
    if (this.phase === 'hoist') {
      // speed up gently, and slow down so as to stop at the top
      const left = TOWER.top - this.height;
      const cap = Math.min(TOWER.hoistSpeed, Math.sqrt(2 * TOWER.hoistAccel * Math.max(0, left)) + 0.05);
      this.v = Math.min(cap, this.v + TOWER.hoistAccel * h);
      this.height += this.v * h;
      if (this.height >= TOWER.top - 1e-4) {
        this.height = TOWER.top;
        this.v = 0;
        this.to('hold');
      }
    } else if (this.phase === 'hold') {
      if (this.clock >= TOWER.hold) this.to('fall');
    } else if (this.phase === 'fall') {
      // free fall: the height and the speed come straight from s = ½gt² and v = gt
      const t = Math.min(this.clock, TOWER.fallTime);
      this.height = TOWER.top - fallen(t);
      this.v = -fallSpeed(t);
      if (this.clock >= TOWER.fallTime) this.to('brakes');
    } else if (this.phase === 'brakes') {
      const t = Math.min(this.clock, F.brakeTime);
      this.height = F.brakeAt - (F.topSpeed * t - 0.5 * TOWER.braking * t * t);
      this.v = -(F.topSpeed - TOWER.braking * t);
      if (this.clock >= F.brakeTime) {
        this.height = F.restAt;
        this.v = 0;
        this.to('lower');
      }
    } else if (this.phase === 'lower') {
      const cap = Math.min(TOWER.lowerSpeed, Math.sqrt(2 * TOWER.hoistAccel * Math.max(0, this.height)) + 0.05);
      this.v = -Math.min(cap, -this.v + TOWER.hoistAccel * h);
      this.height += this.v * h;
      if (this.height <= 1e-4) {
        this.height = 0;
        this.v = 0;
        this.to('home');
        this.done = true;
      }
    }
    if (-this.v > this.maxSpeed) this.maxSpeed = -this.v;
  }
}
