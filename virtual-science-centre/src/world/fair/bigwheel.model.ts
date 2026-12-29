// The big wheel as numbers, with nothing drawn: how far it has turned, how high the student is, and how hard the seat
// pushes. A cabin on a big wheel moves in a circle at a steady speed, so it accelerates towards the hub all the time with
// a = ω²R. The seat's push N and the weight mg together must give that acceleration: at the bottom N − mg = mω²R, at the top
// mg − N = mω²R. Air resistance and the small swing of the cabins are left out.
import { G } from '../../stations/physics';
import { BIG_WHEEL } from './layout';

export const RIDE = {
  /** seconds of one turn at full speed */
  turn: 24,
  /** whole turns of a ride */
  turns: 2,
  /** seconds to get to full speed, and to stop from it */
  ease: 4,
  /** the student's mass, kg */
  mass: 50,
} as const;
export const OMEGA = (2 * Math.PI) / RIDE.turn;
/** acceleration towards the hub, m/s² */
export const INWARDS = OMEGA * OMEGA * BIG_WHEEL.radius;
/** how fast a cabin moves, m/s */
export const SPEED = OMEGA * BIG_WHEEL.radius;
/** height above the boarding place for an angle from the bottom, m */
export const heightAt = (angle: number): number => BIG_WHEEL.radius * (1 - Math.cos(angle));
/** the push of the seat straight up on the student, N, for an angle from the bottom at a steady turning speed */
export const pushAt = (angle: number, omega: number = OMEGA): number => RIDE.mass * (G + omega * omega * BIG_WHEEL.radius * Math.cos(angle));

/** One ride: from rest at the bottom, twice round, and to rest at the bottom again. */
export class WheelRun {
  t = 0;
  /** radians turned since the start */
  angle = 0;
  /** turning speed now, rad/s */
  omega = 0;
  private readonly whole = RIDE.turns * 2 * Math.PI;
  /** the turn made while speeding up, and again while slowing down */
  private readonly ramp = (OMEGA * RIDE.ease) / 2;
  readonly length = (this.whole - 2 * this.ramp) / OMEGA + 2 * RIDE.ease;

  step(dt: number): void {
    this.t = Math.min(this.length, this.t + dt);
    const { ease } = RIDE;
    const left = this.length - this.t;
    if (this.t < ease) {
      this.omega = (OMEGA * this.t) / ease;
      this.angle = (this.omega * this.t) / 2;
    } else if (left < ease) {
      this.omega = (OMEGA * left) / ease;
      this.angle = this.whole - (this.omega * left) / 2;
    } else {
      this.omega = OMEGA;
      this.angle = this.ramp + OMEGA * (this.t - ease);
    }
  }
  get done(): boolean {
    return this.t >= this.length - 1e-9;
  }
  get height(): number {
    return heightAt(this.angle);
  }
  get push(): number {
    return pushAt(this.angle, this.omega);
  }
}
