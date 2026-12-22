// Seatbelt sign: a seat on a rail carries a crash dummy, and brakes slow the seat. Pure numbers, no 3D, so
// the unit tests can check every figure the station shows.
//
// The run: a launcher brings the sled to 1.6 m/s, it rolls at that speed, then the brakes slow it at the
// deceleration set on the lever (1 to 5 m/s²) until it stops.
// Belt fastened: the dummy slows with the seat, so the belt must provide the resultant force F = ma on it,
// backwards (the seat is smooth, so nothing else pushes the dummy backwards).
// Belt undone: no resultant force acts on the dummy, so it keeps 1.6 m/s while the seat slows (inertia).
// It slides forward over the seat by ½at² until its knees meet the padded seat in front.
import { BELT as B } from '../../data/plane/plane-seatbelt';

/** Resultant force needed to slow a mass (kg) at a deceleration (m/s²), in newtons: F = ma. */
export const beltForce = (mass: number, decel: number): number => mass * decel;

/** Seconds the brakes take to stop the sled, and metres it covers while they do. */
export const stoppingTime = (decel: number): number => B.speed / decel;
export const stoppingDistance = (decel: number): number => (B.speed * B.speed) / (2 * decel);

/** Seconds of launch (from rest to full speed at a steady acceleration) and of steady rolling. */
export const launchTime = (): number => (2 * B.launch) / B.speed;
export const rollTime = (): number => B.roll / B.speed;

/** Metres an unbelted dummy has slid forward over the seat, t seconds after the brakes come on (before it is stopped). */
export const slideAhead = (decel: number, t: number): number => 0.5 * decel * t * t;

/** Seconds after the brakes come on at which an unbelted dummy reaches the seat in front. */
export const timeToHit = (decel: number): number => Math.sqrt((2 * B.gap) / decel);

export interface Run {
  mass: number;
  decel: number;
  belted: boolean;
  /** force from the belt during the braking, in newtons (0 with the belt undone) */
  force: number;
}

export type Phase = 'ready' | 'launch' | 'roll' | 'brake' | 'held' | 'back';

export class SledModel {
  /** which dummy is on the seat: an index into the masses, or -1 for none */
  seated = -1;
  belted = false;
  notch: number = B.startNotch;
  phase: Phase = 'ready';
  /** seconds in this phase, in the run's own time */
  clock = 0;
  /** metres the sled has travelled from its start, and its speed in m/s */
  x = 0;
  speed = 0;
  /** metres the dummy has slid forward over the seat, its speed over the ground, and whether it has met the seat in front */
  ahead = 0;
  dummySpeed = 0;
  hit = false;
  /** where the sled stopped, for the roll back */
  private stoppedAt = 0;
  runs: Run[] = [];
  /** the belt force the student is asked to make, once the comparisons are done */
  target: number | null = null;
  predicted = false;

  get mass(): number {
    return this.seated < 0 ? 0 : B.masses[this.seated];
  }

  get decel(): number {
    return B.brakes[this.notch];
  }

  get running(): boolean {
    return this.phase !== 'ready';
  }

  get braking(): boolean {
    return this.phase === 'brake';
  }

  /** Force from the belt on the dummy at this moment, in newtons, backwards. */
  get force(): number {
    return this.braking && this.belted ? beltForce(this.mass, this.decel) : 0;
  }

  /** an unbelted run has been watched */
  get seenInertia(): boolean {
    return this.runs.some((r) => !r.belted);
  }

  /** two belted runs with the same braking and different masses */
  get massCompared(): boolean {
    const b = this.runs.filter((r) => r.belted);
    return b.some((p) => b.some((q) => p.decel === q.decel && p.mass !== q.mass));
  }

  /** two belted runs with the same mass and different braking */
  get brakeCompared(): boolean {
    const b = this.runs.filter((r) => r.belted);
    return b.some((p) => b.some((q) => p.mass === q.mass && p.decel !== q.decel));
  }

  get solved(): boolean {
    return this.predicted;
  }

  /** Put a dummy on the seat (or -1 to lift it off). The belt has to be undone to change dummies. */
  seat(i: number): boolean {
    if (this.running || i === this.seated) return false;
    this.seated = i;
    this.belted = false;
    return true;
  }

  setBelt(on: boolean): boolean {
    if (this.running || this.seated < 0 || on === this.belted) return false;
    this.belted = on;
    return true;
  }

  setNotch(n: number): boolean {
    const to = Math.max(0, Math.min(B.brakes.length - 1, Math.round(n)));
    if (this.running || to === this.notch) return false;
    this.notch = to;
    return true;
  }

  /** Release the sled. */
  go(): boolean {
    if (this.running || this.seated < 0) return false;
    this.phase = 'launch';
    this.clock = 0;
    this.hit = false;
    this.ahead = 0;
    return true;
  }

  /** Move the run on by dt seconds of its own time. */
  step(dt: number): void {
    if (this.phase === 'ready') return;
    this.clock += dt;
    if (this.phase === 'launch') {
      const tl = launchTime();
      const a = B.speed / tl;
      if (this.clock < tl) {
        this.speed = a * this.clock;
        this.x = 0.5 * a * this.clock * this.clock;
      } else {
        this.clock -= tl;
        this.phase = 'roll';
      }
    }
    if (this.phase === 'roll') {
      const tr = rollTime();
      if (this.clock < tr) {
        this.speed = B.speed;
        this.x = B.launch + B.speed * this.clock;
      } else {
        this.clock -= tr;
        this.phase = 'brake';
      }
    }
    if (this.phase === 'brake') {
      const a = this.decel;
      const t = Math.min(this.clock, stoppingTime(a));
      this.speed = B.speed - a * t;
      this.x = B.launch + B.roll + B.speed * t - 0.5 * a * t * t;
      if (!this.belted) {
        // nothing slows the dummy until it meets the seat in front
        const slid = slideAhead(a, t);
        if (slid >= B.gap) this.hit = true;
        this.ahead = Math.min(B.gap, slid);
      }
      if (this.clock >= stoppingTime(a)) {
        this.clock -= stoppingTime(a);
        this.phase = 'held';
        this.speed = 0;
        this.stoppedAt = this.x;
        this.record();
      }
    }
    this.dummySpeed = this.phase === 'brake' && !this.belted && !this.hit ? B.speed : this.speed;
    if (this.phase === 'held' && this.clock >= B.hold) {
      this.clock -= B.hold;
      this.phase = 'back';
    }
    if (this.phase === 'back') {
      const u = Math.min(1, this.clock / B.back);
      const ease = u * u * (3 - 2 * u);
      this.x = this.stoppedAt * (1 - ease);
      this.ahead = this.hit ? B.gap * (1 - ease) : 0;
      if (u >= 1) {
        this.phase = 'ready';
        this.clock = 0;
        this.x = 0;
        this.ahead = 0;
        this.hit = false;
      }
    }
  }

  private record(): void {
    const run: Run = { mass: this.mass, decel: this.decel, belted: this.belted, force: this.belted ? beltForce(this.mass, this.decel) : 0 };
    if (this.target !== null && run.belted && run.force === this.target) this.predicted = true;
    this.runs.push(run);
    // once the three comparisons are in, ask for a force that has not been measured yet
    if (this.target === null && this.seenInertia && this.massCompared && this.brakeCompared) {
      const measured = new Set(this.runs.filter((r) => r.belted).map((r) => r.force));
      this.target = B.targets.find((f) => !measured.has(f)) ?? null;
    }
  }
}
