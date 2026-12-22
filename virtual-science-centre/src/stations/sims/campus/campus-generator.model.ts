// The hand generator's physics: a coil turned in a magnetic field. Pure numbers, no 3D, so the unit tests can
// check every figure the station shows.
//
// e.m.f. = N B A ω sin θ, where θ is the angle of the coil's plane from the position at right angles to the
// field. So the e.m.f. is zero when the plane is at right angles to the field, greatest when it is parallel to
// it, and it changes direction every half turn. Turning faster makes the peak larger and the frequency higher.
import { GENERATOR } from '../../data/campus/campus-generator';

const TAU = Math.PI * 2;

/** Peak e.m.f. in volts when the coil makes `rate` turns each second. */
export const peakEmf = (rate: number): number => GENERATOR.turns * GENERATOR.field * GENERATOR.area * TAU * Math.abs(rate);

/** E.m.f. in volts at one moment. angle: the coil's plane from the position at right angles to the field, in radians. */
export const emfAt = (rate: number, angle: number): number => GENERATOR.turns * GENERATOR.field * GENERATOR.area * TAU * rate * Math.sin(angle);

/** One complete turn of the coil gives one complete cycle, so the frequency in hertz equals the turns each second. */
export const frequency = (rate: number): number => Math.abs(rate);

export class GeneratorModel {
  /** how far the coil has turned, in radians */
  angle = 0;
  /** turns each second; negative when turned the other way */
  rate = 0;
  /** seconds the lamp has been kept at full brightness in the present run */
  bright = 0;
  solved = false;
  /** the rate the buttons ask for, or null while the hand (or nothing) drives the handle */
  private auto: number | null = null;
  private pushed = 0;

  /** The hand moved the handle by `delta` radians. */
  push(delta: number): void {
    this.auto = null;
    this.pushed += delta;
  }

  /** The buttons: turn steadily at this many turns each second, or null to let go. */
  setAuto(rate: number | null): void {
    this.auto = rate;
  }

  get emf(): number {
    return emfAt(this.rate, this.angle);
  }

  get peak(): number {
    return peakEmf(this.rate);
  }

  /** True while the peak e.m.f. reaches what the lamp needs to shine fully. */
  get lampFull(): boolean {
    return this.peak >= GENERATOR.lampVolts - 1e-9;
  }

  /** Lamp brightness from 0 to 1 at this moment: the power in the lamp goes as the e.m.f. squared. */
  get glow(): number {
    return Math.min(1, (this.emf / GENERATOR.lampVolts) ** 2);
  }

  /** The same averaged over a turn, for a steady picture. */
  get steadyGlow(): number {
    return Math.min(1, (this.peak / GENERATOR.lampVolts) ** 2);
  }

  step(dt: number, held: boolean): void {
    if (dt <= 0) return;
    if (this.auto !== null) {
      this.rate += (this.auto - this.rate) * (1 - Math.exp(-dt * 4));
      this.angle += this.rate * TAU * dt;
    } else if (held) {
      // the handle follows the hand; the rate is smoothed so a jerky drag still reads steadily
      const now = this.pushed / TAU / dt;
      this.rate += (Math.max(-GENERATOR.maxRate, Math.min(GENERATOR.maxRate, now)) - this.rate) * (1 - Math.exp(-dt * 6));
      this.angle += this.pushed;
    } else {
      // let go: friction and the lamp's load slow the coil down
      this.rate *= Math.exp(-dt * 1.4);
      if (Math.abs(this.rate) < 0.01) this.rate = 0;
      this.angle += this.rate * TAU * dt;
    }
    this.pushed = 0;
    this.bright = this.lampFull ? this.bright + dt : 0;
    if (this.bright >= GENERATOR.goalSeconds) this.solved = true;
  }
}
