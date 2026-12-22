// The stopping track as plain numbers, with nothing drawn.
//
// The model, and what it leaves out:
// - On the ramp the kart has no friction: all the energy that leaves its gravitational potential store goes to
//   its kinetic store, so mgh = ½mv² and v = √(2gh) at the bottom. (A real kart would arrive a little slower.)
// - The change of direction at the foot of the ramp costs nothing, and the kart rolls at a steady speed to the
//   brake line.
// - From the brake line a steady force of 100 N acts against the motion and nothing else does. The work done
//   against it, F × d, takes all the energy out of the kinetic store: d = ½mv² ÷ F. The deceleration is
//   a = F/m = 2.0 m/s², which gives the same distance: v² = 2ad.
import { STOP } from '../../data/fair/fair-stopping-track';
import { G } from '../../physics';

/** Speed at the bottom of a frictionless ramp, from a height: mgh = ½mv². */
export const speedFrom = (height: number): number => Math.sqrt(2 * G * height);
/** Energy in the kinetic store: ½mv². */
export const kinetic = (speed: number, mass: number = STOP.mass): number => 0.5 * mass * speed * speed;
/** Energy transferred to the gravitational potential store by raising the kart: mgh. */
export const potential = (height: number, mass: number = STOP.mass): number => mass * G * height;
/** The kart's deceleration under the brakes: a = F/m. */
export const deceleration = (force: number = STOP.brake, mass: number = STOP.mass): number => force / mass;
/** Distance to stop from a speed: F × d = ½mv². */
export const brakingDistance = (speed: number, force: number = STOP.brake, mass: number = STOP.mass): number => kinetic(speed, mass) / force;
/** Time to stop from a speed: t = v/a. */
export const brakingTime = (speed: number): number => speed / deceleration();
/** How far up the ramp a height is, measured along it. */
export const alongFor = (height: number): number => height / STOP.slope;
/** The kart's acceleration down the ramp: the part of g along the slope. */
export const rampAcceleration = G * STOP.slope;

export interface Run {
  height: number;
  speed: number;
  /** energy in the kinetic store at the brake line, in joules */
  energy: number;
  /** braking distance, in metres from the brake line */
  distance: number;
}

export type StopEvent = 'brakes' | 'stopped';
export type Release = 'run' | 'flag' | 'low' | 'no';

const MAX_ALONG = alongFor(STOP.heights[STOP.heights.length - 1]) + 0.2;

export class StopModel {
  /** ready: at the foot of the ramp. held: on the ramp, by a hand or by the catch at a mark. */
  phase: 'ready' | 'held' | 'ramp' | 'runin' | 'braking' | 'stopped' = 'ready';
  /** where the kart is along the track, in metres from the foot of the ramp: negative up the ramp */
  u = 0;
  speed = 0;
  /** the run in progress: what it was let go from, and the seconds since */
  private now: (Run & { clock: number; t1: number; t2: number; t3: number }) | null = null;
  /** the latest run from each height */
  runs = new Map<number, Run>();
  last: Run | null = null;
  /** where the flag stands on the tape, and whether it has been moved since the last run */
  flag = 0;
  flagFresh = false;
  /** the run that put a flag to the test: a height not tried before, with the flag placed first */
  prediction: { height: number; flag: number; distance: number } | null = null;

  /** the kart's height above the flat track */
  get height(): number {
    return this.u < 0 ? -this.u * STOP.slope : 0;
  }
  get moving(): boolean {
    return this.phase === 'ramp' || this.phase === 'runin' || this.phase === 'braking';
  }
  get compared(): boolean {
    return STOP.pair.every((h) => this.runs.has(h));
  }
  get solved(): boolean {
    return this.runs.size >= 3 && this.compared && this.prediction !== null;
  }

  /** The height mark nearest to where the kart is held, or null if it is hardly up the ramp at all. */
  get mark(): number | null {
    const h = this.height;
    if (h < STOP.heights[0] / 2) return null;
    return STOP.heights.reduce((best, x) => (Math.abs(x - h) < Math.abs(best - h) ? x : best));
  }

  /** From the third new height on, the catch will not let go until the flag has been placed. */
  needsFlag(height: number): boolean {
    return this.prediction === null && !this.runs.has(height) && this.runs.size >= 2 && !this.flagFresh;
  }

  /** Hold the kart on the ramp, a distance along it from the foot. */
  hold(along: number): boolean {
    if (this.moving) return false;
    this.phase = 'held';
    this.u = -Math.min(MAX_ALONG, Math.max(0, along));
    this.speed = 0;
    return true;
  }

  /** Put the kart back at the foot of the ramp. */
  park(): void {
    if (this.moving) return;
    this.phase = 'ready';
    this.u = 0;
    this.speed = 0;
  }

  /** Slide the flag along the tape. */
  moveFlag(distance: number): boolean {
    if (this.moving) return false;
    const next = Math.min(STOP.flagMax, Math.max(0, Math.round(distance / STOP.flagStep) * STOP.flagStep));
    if (next === this.flag) return false;
    this.flag = next;
    this.flagFresh = true;
    return true;
  }

  /** Let go. The kart settles on the nearest mark first, so every run is from one of the four heights. */
  release(): Release {
    if (this.phase !== 'held') return 'no';
    const height = this.mark;
    if (height === null) {
      this.park();
      return 'low';
    }
    this.u = -alongFor(height);
    if (this.needsFlag(height)) return 'flag';
    const speed = speedFrom(height);
    const t1 = speed / rampAcceleration;
    const t2 = t1 + STOP.runIn / speed;
    this.now = { height, speed, energy: kinetic(speed), distance: brakingDistance(speed), clock: 0, t1, t2, t3: t2 + brakingTime(speed) };
    this.phase = 'ramp';
    return 'run';
  }

  step(dt: number): StopEvent[] {
    const run = this.now;
    if (!run) return [];
    const events: StopEvent[] = [];
    const before = run.clock;
    run.clock += dt;
    const t = run.clock;
    if (t < run.t1) {
      this.phase = 'ramp';
      this.speed = rampAcceleration * t;
      this.u = -(alongFor(run.height) - 0.5 * rampAcceleration * t * t);
    } else if (t < run.t2) {
      this.phase = 'runin';
      this.speed = run.speed;
      this.u = run.speed * (t - run.t1);
    } else if (t < run.t3) {
      if (before < run.t2) events.push('brakes');
      this.phase = 'braking';
      const tau = t - run.t2;
      this.speed = run.speed - deceleration() * tau;
      this.u = STOP.runIn + run.speed * tau - 0.5 * deceleration() * tau * tau;
    } else {
      if (before < run.t2) events.push('brakes');
      events.push('stopped');
      this.phase = 'stopped';
      this.speed = 0;
      // the tape is read where the kart stopped: the distance the formula gives, not the frame it was noticed on
      this.u = STOP.runIn + run.distance;
      const record: Run = { height: run.height, speed: run.speed, energy: run.energy, distance: run.distance };
      if (this.flagFresh && !this.runs.has(run.height) && this.prediction === null) this.prediction = { height: run.height, flag: this.flag, distance: run.distance };
      this.flagFresh = false;
      this.runs.set(run.height, record);
      this.last = record;
      this.now = null;
    }
    return events;
  }
}
