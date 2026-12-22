// The seesaw's physics, with no drawing in it: where the crates are, which way the beam turns and when it balances.
import { SEESAW } from '../data/campus';
import { moment } from '../physics';
import { clamp } from '../../core/math';

export class SeesawModel {
  /** distance of the heavy crate from the pivot, in metres (always on the anticlockwise side) */
  heavyDistance: number = SEESAW.heavyStart;
  /** beam angle in radians: positive = clockwise side (light crate) down */
  tilt = 0;
  private omega = 0;
  private level = 0;

  constructor(private maxTilt: number) {
    this.tilt = -maxTilt; // the heavy crate starts far out, so its end rests on the ground
  }

  /** Move the heavy crate to the nearest mark. */
  setHeavy(distance: number): void {
    const snapped = Math.round(distance / SEESAW.step) * SEESAW.step;
    this.heavyDistance = clamp(Number(snapped.toFixed(2)), SEESAW.heavyMin, SEESAW.heavyMax);
  }

  nudge(steps: number): void {
    this.setHeavy(this.heavyDistance + steps * SEESAW.step);
  }

  /** clockwise moment of the light crate, in N m */
  get clockwise(): number {
    return moment(SEESAW.lightN, SEESAW.lightDistance);
  }
  /** anticlockwise moment of the heavy crate, in N m */
  get anticlockwise(): number {
    return moment(SEESAW.heavyN, this.heavyDistance);
  }
  /** resultant moment, positive clockwise, in N m */
  get resultant(): number {
    return this.clockwise - this.anticlockwise;
  }
  get balanced(): boolean {
    return Math.abs(this.resultant) < 0.5;
  }
  /** true once the beam has stayed balanced and level for a moment */
  get solved(): boolean {
    return this.level > 0.8;
  }

  /** Advance the beam. It turns towards the larger moment and stops when an end reaches the ground. */
  step(dt: number): void {
    // the turning effect drives the beam; a weak spring keeps a balanced beam level, as a real pivot below the beam does
    const drive = this.resultant * 0.012 - this.tilt * (this.balanced ? 9 : 0.4);
    this.omega += drive * dt;
    this.omega *= Math.exp(-dt * 3.2);
    this.tilt += this.omega * dt;
    if (Math.abs(this.tilt) > this.maxTilt) {
      this.tilt = Math.sign(this.tilt) * this.maxTilt;
      this.omega = 0;
    }
    this.level = this.balanced && Math.abs(this.tilt) < 0.02 && Math.abs(this.omega) < 0.05 ? this.level + dt : 0;
  }
}
