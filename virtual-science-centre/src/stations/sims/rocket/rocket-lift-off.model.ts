// The physics of the Lift-off station. Pure numbers, no 3D, so the unit tests can check every figure shown.
//
// weight = mass × g, downwards. resultant force = thrust − weight, upwards when the thrust is the larger.
// acceleration = resultant force ÷ mass. On the launch table a thrust smaller than the weight moves nothing:
// the table supplies the rest of the upward force and the resultant force is zero.
//
// The engines burn fuel at a rate of thrust ÷ exhaust speed, so the mass falls as they run. The weight falls
// with it. With the thrust held constant the acceleration therefore grows: a = thrust ÷ mass − g.
//
// Left out, and said so here rather than on screen: air resistance, and the small fall in g with height.
// Both are negligible over the first seconds of flight that the station asks the student to watch.
import { LIFT_OFF } from '../../data/rocket/rocket-lift-off';

const L = LIFT_OFF;

/** Weight in newtons of a mass in kilograms. */
export const weight = (mass: number): number => mass * L.g;

/** Resultant upward force in newtons on a rocket in flight. Negative means downwards. */
export const resultant = (thrust: number, mass: number): number => thrust - weight(mass);

/** Acceleration in m/s² of a rocket in flight; positive is upwards. */
export const acceleration = (thrust: number, mass: number): number => resultant(thrust, mass) / mass;

/** Fuel burnt each second, in kilograms, at a given thrust. */
export const burnRate = (thrust: number): number => thrust / L.exhaustSpeed;

/** Mass in kilograms after burning at a steady thrust for t seconds from a full rocket. */
export const massAfter = (thrust: number, t: number): number => Math.max(L.mass - L.propellant, L.mass - burnRate(thrust) * t);

/** Seconds of steady thrust from lift-off until the acceleration reaches a value (thrust must exceed the weight at lift-off). */
export const timeToReach = (thrust: number, a: number): number => (L.mass - thrust / (a + L.g)) / burnRate(thrust);

export interface Sample {
  /** seconds since the rocket left the table */
  t: number;
  /** acceleration in m/s² */
  a: number;
}

export class LiftOffModel {
  /** thrust the lever asks for, in newtons */
  thrust = 0;
  mass: number = L.mass;
  /** height of the rocket above its table, in metres, and its upward speed in m/s */
  height = 0;
  speed = 0;
  /** seconds since the rocket first left the table; 0 before that */
  clock = 0;
  /** true once the rocket has left the table */
  lifted = false;
  /** true once the fuel is used up: the run is over */
  spent = false;
  solved = false;
  /** acceleration against time since lift-off, for the graph */
  readonly samples: Sample[] = [];
  private sinceSample = 0;

  /** Put a full rocket back on the table. `solved` is kept: the student has already shown it. */
  reset(): void {
    this.thrust = 0;
    this.mass = L.mass;
    this.height = 0;
    this.speed = 0;
    this.clock = 0;
    this.lifted = false;
    this.spent = false;
    this.samples.length = 0;
    this.sinceSample = 0;
  }

  /** Set the lever: the thrust is rounded to the lever's steps and kept between zero and full thrust. */
  setThrust(newtons: number): void {
    const stepped = Math.round(newtons / L.thrustStep) * L.thrustStep;
    this.thrust = Math.min(L.fullThrust, Math.max(0, stepped));
  }

  get fuel(): number {
    return this.mass - (L.mass - L.propellant);
  }

  /** the thrust the engines really give: none once the fuel is used up */
  get push(): number {
    return this.spent ? 0 : this.thrust;
  }

  get weight(): number {
    return weight(this.mass);
  }

  get onTable(): boolean {
    return this.height <= 0 && this.speed <= 0;
  }

  /**
   * The upward support force from the launch table, in newtons. While the rocket stands on the table the
   * table makes up whatever the thrust lacks, so the forces balance: support = weight - thrust. It is zero
   * once the thrust reaches the weight, and zero in flight.
   */
  get support(): number {
    return this.onTable ? Math.max(0, this.weight - this.push) : 0;
  }

  /** Resultant force in newtons, upwards positive. On the table it cannot be downwards: the table holds the rocket up. */
  get resultant(): number {
    const f = resultant(this.push, this.mass);
    return this.onTable ? Math.max(0, f) : f;
  }

  get acceleration(): number {
    return this.resultant / this.mass;
  }

  step(dt: number): void {
    // short steps keep the sums close to the exact answer even when a frame is long
    let left = Math.min(dt, 0.5);
    while (left > 1e-9) {
      const h = Math.min(left, 0.01);
      left -= h;
      this.advance(h);
    }
  }

  private advance(h: number): void {
    if (!this.spent && this.thrust > 0) {
      this.mass -= burnRate(this.thrust) * h;
      if (this.fuel <= 0) {
        this.mass = L.mass - L.propellant;
        this.spent = true;
      }
    }
    const a = this.acceleration;
    if (!this.onTable || a > 0) {
      this.speed += a * h;
      this.height += this.speed * h;
      if (this.height <= 0) {
        // back down on the table
        this.height = 0;
        this.speed = 0;
      }
    }
    if (this.height > 0) this.lifted = true;
    if (!this.lifted) return;
    this.clock += h;
    this.sinceSample += h;
    if (this.samples.length === 0 || this.sinceSample >= 0.25 - 1e-9) {
      this.sinceSample = 0;
      if (this.samples.length < 2000) this.samples.push({ t: this.clock, a: this.acceleration });
    }
    if (!this.onTable && this.acceleration >= L.goal - 1e-9) this.solved = true;
  }
}
