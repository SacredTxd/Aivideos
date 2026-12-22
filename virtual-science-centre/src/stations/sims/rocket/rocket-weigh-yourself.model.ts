// The physics of the Weigh yourself station. Pure numbers, no 3D, so the unit tests can check every figure.
//
// Weight is the gravitational force on a mass: W = mg. A newton meter measures that force with a spring:
// the spring stretches until its pull equals the weight (Hooke's law, extension = force ÷ spring constant),
// so its reading follows g. A beam balance compares two masses: gravity pulls on both pans with the same g,
// so the beam is level when the two masses are equal, whatever g is. It reads mass.
//
// Two honest details the student may notice: the mass bobs on the spring at the same rate in every bay (the
// period of a mass on a spring does not depend on g), while the beam rises towards level more slowly where g
// is small, because the forces that turn it are smaller.
import { WEIGH } from '../../data/rocket/rocket-weigh-yourself';

/** Weight in newtons of a mass in kilograms where the gravitational field strength is g N/kg. */
export const weightOf = (mass: number, g: number): number => mass * g;

/** Spring constant of the newton meter, in newtons per metre. */
export const SPRING = WEIGH.meter.fullScale / WEIGH.meter.travel;

/** How far the newton meter's spring is stretched, in metres, by a force in newtons. */
export const extensionFor = (force: number): number => force / SPRING;

export type Place = 'shelf' | 'hook' | 'pan';

/** the beam balance: half the length of the beam in metres, and the stops that limit its tilt, in radians */
export const BEAM = { arm: 0.5, stop: 0.2 } as const;
/** the beam's own turning inertia in kg m², and the mass × depth of its centre of mass below the pivot in kg m */
const BEAM_INERTIA = 0.4;
const BEAM_KEEL = 4;
const BEAM_DAMPING = 4.7;
/** the hook, rod and pointer of the newton meter move with the load: their mass in kilograms */
const HOOK_MASS = 0.4;
const SPRING_DAMPING = 19;

/** A reading taken from the newton meter's scale, to the nearest half newton. */
export const readScale = (newtons: number): number => Math.round(newtons * 2) / 2;

export class WeighModel {
  /** which bay the mass is in (0 = Earth, 1 = Moon, 2 = Mars) and what it rests on; null while it is being carried */
  bay = 0;
  place: Place | null = 'shelf';
  /** each newton meter: how far its spring is stretched, in metres, and how fast that is changing */
  readonly stretch = [0, 0, 0];
  private readonly stretchSpeed = [0, 0, 0];
  /** each beam: its tilt in radians (positive = the pan for the unknown mass is down) and how fast it is turning */
  readonly tilt = [-BEAM.stop, -BEAM.stop, -BEAM.stop];
  private readonly tiltSpeed = [0, 0, 0];
  /** the results board: the newton meter's reading in each bay, in newtons, once it has been taken */
  readonly weights: (number | null)[] = [null, null, null];
  /** the results board: the beam balance's reading in each bay, in kilograms, once it has been taken */
  readonly masses: (number | null)[] = [null, null, null];

  /** Set the mass down in a bay, or pick it up (place = null). */
  put(bay: number, place: Place | null): void {
    this.bay = Math.max(0, Math.min(WEIGH.worlds.length - 1, bay));
    this.place = place;
  }

  /** What the newton meter in a bay reads now, in newtons. */
  meterReading(bay: number): number {
    return Math.max(0, this.stretch[bay] * SPRING);
  }

  /** true once the newton meter in a bay has come to rest with the mass on it */
  meterSteady(bay: number): boolean {
    const want = this.bay === bay && this.place === 'hook' ? extensionFor(weightOf(WEIGH.mass, WEIGH.worlds[bay].g)) : 0;
    return Math.abs(this.stretch[bay] - want) < 0.002 && Math.abs(this.stretchSpeed[bay]) < 0.012;
  }

  /** true while the beam in a bay rests level with the mass on its pan */
  balanced(bay: number): boolean {
    return this.bay === bay && this.place === 'pan' && Math.abs(this.tilt[bay]) < 0.006 && Math.abs(this.tiltSpeed[bay]) < 0.012;
  }

  get measurements(): number {
    return this.weights.filter((w) => w !== null).length + this.masses.filter((m) => m !== null).length;
  }

  get solved(): boolean {
    return this.measurements === 6;
  }

  step(dt: number): void {
    let left = Math.min(dt, 0.25);
    while (left > 1e-9) {
      const h = Math.min(left, 0.005);
      left -= h;
      for (let i = 0; i < WEIGH.worlds.length; i++) this.advance(i, h);
    }
    for (let i = 0; i < WEIGH.worlds.length; i++) {
      if (this.bay === i && this.place === 'hook' && this.meterSteady(i)) this.weights[i] = readScale(this.meterReading(i));
      if (this.balanced(i)) this.masses[i] = WEIGH.standard;
    }
  }

  private advance(i: number, h: number): void {
    const g = WEIGH.worlds[i].g;

    /* the newton meter: the load's weight stretches the spring; the spring pulls back */
    const load = this.bay === i && this.place === 'hook' ? WEIGH.mass : 0;
    const moving = load + HOOK_MASS;
    const a = (weightOf(load, g) - SPRING * this.stretch[i] - SPRING_DAMPING * this.stretchSpeed[i]) / moving;
    this.stretchSpeed[i] += a * h;
    this.stretch[i] += this.stretchSpeed[i] * h;

    /*
     * The beam balance: the weights of the two pans' loads turn the beam opposite ways. Both are mass × g, so
     * g cancels when they are compared: the beam is level only when the masses are equal.
     */
    const unknown = this.bay === i && this.place === 'pan' ? WEIGH.mass : 0;
    const tilt = this.tilt[i];
    const turning = (weightOf(unknown, g) - weightOf(WEIGH.standard, g)) * BEAM.arm * Math.cos(tilt) - BEAM_KEEL * g * Math.sin(tilt) - BEAM_DAMPING * this.tiltSpeed[i];
    const inertia = (unknown + WEIGH.standard) * BEAM.arm * BEAM.arm + BEAM_INERTIA;
    this.tiltSpeed[i] += (turning / inertia) * h;
    this.tilt[i] += this.tiltSpeed[i] * h;
    if (this.tilt[i] < -BEAM.stop) {
      this.tilt[i] = -BEAM.stop;
      if (this.tiltSpeed[i] < 0) this.tiltSpeed[i] = 0;
    } else if (this.tilt[i] > BEAM.stop) {
      this.tilt[i] = BEAM.stop;
      if (this.tiltSpeed[i] > 0) this.tiltSpeed[i] = 0;
    }
  }
}
