// The swing's physics: a rider on a swing treated as a simple pendulum. Pure numbers, no 3D, so the unit
// tests can check every figure the station shows.
//
// Gravitational potential store: Ep = mgh, with h measured from the lowest point of the swing.
// Kinetic store: Ek = ½mv². With no energy passed to the surroundings Ep + Ek stays the same, so the speed is
// greatest where h is least: at the lowest point, where ½mv² = mgh and v = √(2gh).
// Friction and air resistance are modelled as one resisting effect that grows with speed. The energy they
// transfer to the surroundings is whatever is missing from the two stores.
import { SWING } from '../../data/campus/campus-swing';
import { G } from '../../physics';

/** Height of the rider above the lowest point, in metres, when the swing hangs at `angle` radians from the vertical. */
export const heightAt = (angle: number): number => SWING.length * (1 - Math.cos(angle));

/** The angle from the vertical, in radians, at which the rider is `height` metres above the lowest point. */
export const angleFor = (height: number): number => Math.acos(1 - Math.min(Math.max(height, 0), SWING.length) / SWING.length);

/** How far to the side of the lowest point the rider is, in metres (positive to the visitor's right). */
export const sidewaysAt = (angle: number): number => SWING.length * Math.sin(angle);

/** Energy in the gravitational potential store, in joules, taking it as zero at the lowest point: Ep = mgh. */
export const potential = (height: number): number => SWING.mass * G * height;

/** Energy in the kinetic store, in joules: Ek = ½mv². */
export const kinetic = (speed: number): number => 0.5 * SWING.mass * speed * speed;

/** Speed at the lowest point, in m/s, after a release from `height` if no energy went to the surroundings: v = √(2gh). */
export const speedAtLowest = (height: number): number => Math.sqrt(2 * G * height);

/**
 * Speed in m/s as the rider passes a point `sideways` metres from the lowest point, after a release from
 * `height`, if no energy went to the surroundings. Zero where the swing does not reach.
 */
export function speedAt(height: number, sideways: number): number {
  const s = Math.min(Math.abs(sideways), SWING.length);
  const h = SWING.length - Math.sqrt(SWING.length * SWING.length - s * s);
  return h >= height ? 0 : Math.sqrt(2 * G * (height - h));
}

/**
 * One reading of the speed gate. For a fair test the gate takes one reading for each release: the speed of the
 * rider the first time it passes, on the first swing across. Readings are kept side by side only while the
 * swing is let go from the same height, so they can be compared.
 */
export interface Reading {
  /** where the gate stood, in metres from the lowest point (positive to the visitor's right) */
  at: number;
  /** speed of the rider as it passed, in m/s */
  speed: number;
}

const MAX_ANGLE = angleFor(SWING.maxHeight);
/** the longest step the motion is worked out in, in seconds */
const STEP = 1 / 240;

export class SwingModel {
  /** angle from the vertical, in radians; positive to the visitor's right */
  angle = 0;
  /** rate of turning, in radians each second */
  omega = 0;
  /** true while the hand holds the swing still */
  held = false;
  /** energy the hand gave the swing at the last release, in joules */
  given = 0;
  /** where the speed gate stands, in metres from the lowest point */
  gate: number = SWING.gateStart;
  /** first-pass readings from releases at the same height, newest last; one for each place the gate has stood */
  readings: Reading[] = [];
  /** the height the readings were taken from, in metres */
  from = 0;
  /** true from a release until the gate has read the rider, or the rider has reached the far side */
  armed = false;
  /** how many times the swing has been let go */
  releases = 0;
  solved = false;

  get height(): number {
    return heightAt(this.angle);
  }

  /** speed of the rider, in m/s */
  get speed(): number {
    return Math.abs(this.omega) * SWING.length;
  }

  get sideways(): number {
    return sidewaysAt(this.angle);
  }

  get potential(): number {
    return potential(this.height);
  }

  get kinetic(): number {
    return kinetic(this.speed);
  }

  /** energy transferred to the surroundings since the last release, in joules */
  get surroundings(): number {
    return Math.max(0, this.given - this.potential - this.kinetic);
  }

  /** The hand takes hold of the swing and holds it still at this angle. */
  hold(angle: number): void {
    this.held = true;
    this.angle = Math.min(MAX_ANGLE, Math.max(-MAX_ANGLE, angle));
    this.omega = 0;
    // the hand is in charge now: what an earlier swing passed to the surroundings no longer counts
    this.given = 0;
  }

  /** The hand lets go. The height settles on the nearest mark first, so 0.80 m is easy to hit exactly. */
  release(): void {
    if (!this.held) return;
    this.held = false;
    const h = Math.min(SWING.maxHeight, Math.round(this.height / SWING.heightStep) * SWING.heightStep);
    this.angle = Math.sign(this.angle) * angleFor(h);
    this.omega = 0;
    this.given = potential(heightAt(this.angle));
    // let go at the lowest point, the swing just hangs: that is no swing to measure
    if (h === 0) return;
    // readings from another height cannot be compared with the new ones
    if (Math.abs(h - this.from) > 1e-6) this.readings = [];
    this.from = h;
    this.armed = true;
    this.releases += 1;
  }

  /** Slide the gate along its rail. */
  moveGate(to: number): void {
    this.gate = Math.min(SWING.gateReach, Math.max(-SWING.gateReach, to));
    this.judge();
  }

  /** True when the gate stands at the lowest point. */
  get gateAtLowest(): boolean {
    return Math.abs(this.gate) <= SWING.gateAtLowest + 1e-9;
  }

  /** The reading taken where the gate stands now, from the height last used, if there is one. */
  get readingHere(): Reading | null {
    return this.readings.find((r) => Math.abs(r.at - this.gate) < 0.05) ?? null;
  }

  /** The fastest of the readings. */
  get fastest(): Reading | null {
    return this.readings.reduce<Reading | null>((best, r) => (!best || r.speed > best.speed ? r : best), null);
  }

  /** True when one of the readings was taken away from the lowest point. */
  get comparedElsewhere(): boolean {
    return this.readings.some((r) => Math.abs(r.at) >= SWING.gateElsewhere - 1e-9);
  }

  /** How far to either side the rider still swings, in metres, from the energy left in the two stores. */
  get reach(): number {
    const h = Math.min(SWING.length, (this.potential + this.kinetic) / (SWING.mass * G));
    return sidewaysAt(angleFor(h));
  }

  /**
   * The station is done when the student has, from the same height, a reading at the lowest point and a reading
   * somewhere else to compare it with, the one at the lowest point is the fastest, and the gate is left there.
   */
  private judge(): void {
    if (this.solved) return;
    const here = this.readingHere;
    const best = this.fastest;
    if (this.gateAtLowest && here && best && this.comparedElsewhere && here.speed >= best.speed) this.solved = true;
  }

  private record(speed: number): void {
    const reading = { at: this.gate, speed };
    // a new reading replaces any taken at, or right beside, the same place
    this.readings = this.readings.filter((r) => Math.abs(r.at - reading.at) >= 0.25);
    this.readings.push(reading);
    this.armed = false;
    this.judge();
  }

  private accel(angle: number, omega: number): number {
    return -(G / SWING.length) * Math.sin(angle) - SWING.damping * omega;
  }

  /** Move the swing on by dt seconds. Returns true if the gate took a reading. */
  step(dt: number): boolean {
    if (this.held || dt <= 0) return false;
    let passed = false;
    const n = Math.max(1, Math.ceil(dt / STEP));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      const before = this.sideways - this.gate;
      // one Runge-Kutta step of the pendulum
      const a0 = this.angle;
      const w0 = this.omega;
      const k1a = w0;
      const k1w = this.accel(a0, w0);
      const k2a = w0 + (h / 2) * k1w;
      const k2w = this.accel(a0 + (h / 2) * k1a, k2a);
      const k3a = w0 + (h / 2) * k2w;
      const k3w = this.accel(a0 + (h / 2) * k2a, k3a);
      const k4a = w0 + h * k3w;
      const k4w = this.accel(a0 + h * k3a, k4a);
      this.angle = a0 + (h / 6) * (k1a + 2 * k2a + 2 * k3a + k4a);
      this.omega = w0 + (h / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);
      const after = this.sideways - this.gate;
      if (this.armed && before !== 0 && Math.sign(before) !== Math.sign(after)) {
        this.record(this.speed);
        passed = true;
      }
      // the far side of the first swing: the gate's chance to read this release is over
      if (this.armed && w0 !== 0 && Math.sign(this.omega) !== Math.sign(w0)) this.armed = false;
    }
    // a swing that has all but stopped comes to rest
    if (this.potential + this.kinetic < 0.05) {
      this.angle = 0;
      this.omega = 0;
    }
    return passed;
  }
}
