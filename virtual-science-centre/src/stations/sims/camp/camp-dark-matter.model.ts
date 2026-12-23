// A model galaxy with no drawing in it: how fast its stars go round, how fast they ought to go if only the matter we
// can see held them, and what happens to them when more mass is added that nobody can see.
//
// The numbers are a model close to a large spiral galaxy such as our own: 6 × 10^10 solar masses of stars and gas, a
// rim at 100 000 light years and the same measured speed of 225 km/s at every distance from 10 000 light years
// outwards. A circular orbit needs v² = G M / r, with M the mass inside it. In these units
// G = 4.30 × 10^-6 kpc (km/s)² per solar mass, and 100 000 light years are 30.66 kpc.
// The visible mass is a bulge of 40 % in the middle and a thin disc that fades with a scale of 10 000 light years. The
// halo is given the shape that makes the speed level when it holds five times the visible mass. Five is the ratio of
// dark to ordinary matter in the universe as a whole (Planck 2018: 26.6 % against 4.9 %).
import { clamp } from '../../../core/math';

export const G = 4.30091e-6;
export const VISIBLE = 6e10;
/** thousands of light years */
export const RIM = 100;
const KPC = 0.306601;
export const MEASURED = 225;
/** dark mass, in visible masses, that gives the measured speeds, and how many weights lie on the shelf */
export const NEEDED = 5;
export const WEIGHTS = 7;
/** the places along the arm where the speed is measured, in thousands of light years */
export const MARKS = [10, 20, 50, 100] as const;

/** the part of the visible mass inside a radius (thousands of light years, 10 and more) */
export const seenInside = (r: number): number => 0.4 + 0.6 * (1 - (1 + r / 10) * Math.exp(-r / 10));
/** the mass needed inside a radius for the measured speed, in visible masses */
export const neededInside = (r: number): number => (MEASURED ** 2 * r * KPC) / G / VISIBLE;
/** the part of the halo's mass inside a radius */
export const haloInside = (r: number): number => clamp((neededInside(r) - seenInside(r)) / NEEDED, 0, 2);
/** the speed of a circular orbit at a radius, in km/s, with `dark` visible masses of dark matter in the halo */
export const orbit = (r: number, dark: number): number => Math.sqrt((G * VISIBLE * (seenInside(r) + dark * haloInside(r))) / (r * KPC));

/**
 * How far out a star at the measured speed swings that starts square to its radius, as a multiple of where it starts
 * (1: a circle; below 1: it falls inwards). Null when nothing holds it: it leaves the galaxy. Worked as if all the
 * mass inside its orbit sat in the middle.
 */
export function reach(r: number, dark: number): number | null {
  const s = (MEASURED / orbit(r, dark)) ** 2;
  return s >= 1.99 ? null : s / (2 - s);
}

export type Step = 'measure' | 'hold' | 'done';

export class GalaxyModel {
  /** where the probe stands, in thousands of light years from the middle */
  probe: number = 6;
  readonly measured = new Set<number>();
  /** which weights hang in the halo */
  readonly added = new Set<number>();
  /** seconds since the mass last changed */
  steady = 0;
  private found = false;

  get step(): Step {
    return this.measured.size < MARKS.length ? 'measure' : this.found ? 'done' : 'hold';
  }
  get dark(): number {
    return this.added.size;
  }
  /** Slide the probe. It notes the speed at each mark it reaches. Returns true for a new one. */
  slide(r: number): boolean {
    const from = this.probe;
    this.probe = clamp(r, 6, RIM);
    let fresh = false;
    for (const m of MARKS)
      if (!this.measured.has(m) && m >= Math.min(from, this.probe) - 1.5 && m <= Math.max(from, this.probe) + 1.5) {
        this.measured.add(m);
        fresh = true;
      }
    return fresh;
  }
  hang(weight: number, on: boolean): boolean {
    if (this.step !== 'hold' || this.added.has(weight) === on) return false;
    if (on) this.added.add(weight);
    else this.added.delete(weight);
    this.steady = 0;
    return true;
  }
  /** The galaxy counts as held once it has turned for a while without losing or pulling in its stars. */
  tick(seconds: number): boolean {
    this.steady += seconds;
    if (this.step !== 'hold' || this.dark !== NEEDED || this.steady < 2.5) return false;
    this.found = true;
    return true;
  }
  get solved(): boolean {
    return this.step === 'done';
  }
}
