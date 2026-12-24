// The seesaw's physics, with no drawing in it: where the loads are, which way the beam turns and when it balances.
// SeesawModel is the station's two crates; the student on the beam against sandbags is in seesawRider.ts.
import { SEESAW } from '../data/campus';
import { moment } from '../physics';
import { clamp } from '../../core/math';

/**
 * The beam: uniform and pivoted at its middle, so its own weight acts at the pivot and has no moment about it.
 * It turns towards the larger moment and stops when an end reaches the ground.
 */
export class Beam {
  /** angle in radians: positive = clockwise side (east end) down */
  tilt = 0;
  private omega = 0;
  private level = 0;

  constructor(private maxTilt: number) {}

  /** true once the beam has stayed balanced and level for a moment */
  get settled(): boolean {
    return this.level > 0.8;
  }

  /** Advance the beam under a resultant moment in N m, positive clockwise. */
  step(dt: number, resultant: number, balanced: boolean): void {
    // the turning effect drives the beam; a weak spring keeps a balanced beam level, as a real pivot below the beam
    // does. However small the resultant is, an unbalanced beam turns until an end is down.
    const turn = balanced ? 0 : Math.sign(resultant) * clamp(Math.abs(resultant) * 0.012, 0.25, 4.5);
    this.omega += (turn - this.tilt * (balanced ? 9 : 0.4)) * dt;
    this.omega *= Math.exp(-dt * 3.2);
    this.tilt += this.omega * dt;
    if (Math.abs(this.tilt) > this.maxTilt) {
      this.tilt = Math.sign(this.tilt) * this.maxTilt;
      this.omega = 0;
    }
    this.level = balanced && Math.abs(this.tilt) < 0.02 && Math.abs(this.omega) < 0.05 ? this.level + dt : 0;
  }

  /** Put the beam at once where these moments would leave it. */
  rest(resultant: number, balanced: boolean): void {
    this.tilt = balanced ? 0 : Math.sign(resultant) * this.maxTilt;
    this.omega = this.level = 0;
  }
}

export class SeesawModel {
  /** distance of the heavy crate from the pivot, in metres (always on the anticlockwise side) */
  heavyDistance: number = SEESAW.heavyStart;
  readonly beam: Beam;

  constructor(maxTilt: number) {
    this.beam = new Beam(maxTilt);
    this.beam.rest(this.resultant, this.balanced); // the heavy crate starts far out, so its end rests on the ground
  }

  /** beam angle in radians: positive = clockwise side (light crate) down */
  get tilt(): number {
    return this.beam.tilt;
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
  get solved(): boolean {
    return this.beam.settled;
  }

  step(dt: number): void {
    this.beam.step(dt, this.resultant, this.balanced);
  }
}
