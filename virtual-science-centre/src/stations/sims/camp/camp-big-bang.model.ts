// The expanding universe with no drawing in it: how old it was when distances were a given part of today's, how fast
// a galaxy recedes for its distance, how light is stretched on the way, and how bright the leftover glow is at each
// frequency.
//
// Numbers of the Planck satellite (2018 results): Hubble constant 67.4 km/s per megaparsec, matter 31.5 % and dark
// energy 68.5 % of all energy, in a flat universe. They give an age of 13.8 billion years. Other ways of measuring the
// Hubble constant give up to about 73. The glow has a temperature of 2.7255 K (COBE and later).
import { clamp } from '../../../core/math';

export const HUBBLE = 67.4;
const MATTER = 0.315;
const DARK = 0.685;
/** light years in a megaparsec */
const LY = 3.26156e6;
/** 1 / (1 km/s per Mpc) in billions of years */
const HUBBLE_TIME = 977.79;

/** The age of the universe in billions of years when every distance was `a` times today's. */
export const ageAt = (a: number): number => ((2 / (3 * Math.sqrt(DARK))) * (HUBBLE_TIME / HUBBLE)) * Math.asinh(Math.sqrt(DARK / MATTER) * Math.pow(a, 1.5));
export const TODAY = ageAt(1);

/** speed away from us in km/s of a galaxy at a distance today, in millions of light years: v = H d */
export const speed = (distance: number): number => (HUBBLE * distance * 1e6) / LY;

/** The student stretches the sheet from here to today. */
export const START = 0.6;
/** and pushes it back until the galaxies are as good as together */
export const END = 0.03;
/** light that left when the sheet was at START with this wavelength (nm) has been stretched with it since */
export const VIOLET = 420;
export const wavelength = (a: number): number => (VIOLET * a) / START;
const COLOURS: [number, string][] = [[450, 'violet'], [495, 'blue'], [570, 'green'], [590, 'yellow'], [625, 'orange'], [760, 'red']];
export const colourName = (nm: number): string => COLOURS.find(([to]) => nm < to)![1];

/** Galaxies on the sheet: places today, in millions of light years from the first, which is ours. A, B and C are the ones measured. */
export const GALAXIES: readonly (readonly [number, number])[] = [
  [0, 0], [96, 28], [-192, 56], [288, -84],
  [52, -92], [-68, -58], [-98, 108], [30, 128], [150, 118], [214, 44], [170, -52], [252, 128], [-150, -104], [-232, -34], [-272, 118], [-296, -122], [120, -138], [212, -146], [304, 36], [-24, -146], [-168, 146], [-56, 52],
];
export const NAMED = { 1: 'A', 2: 'B', 3: 'C' } as const;
export type Named = keyof typeof NAMED;
/** distance today between two galaxies, in millions of light years */
export const between = (i: number, j: number): number => Math.hypot(GALAXIES[i][0] - GALAXIES[j][0], GALAXIES[i][1] - GALAXIES[j][1]);

/* ---- the leftover glow ---- */
export const GLOW = 2.7255;
/** h / k in kelvins per gigahertz */
const H_K = 0.0479924;
/** brightness of the glow at a frequency (GHz), as a part of its greatest */
export function glow(ghz: number): number {
  const x = (H_K * ghz) / GLOW;
  return x ** 3 / Math.expm1(x) / 1.421435;
}
/** the frequency at which it is brightest: 160 GHz */
export const PEAK = (2.821439 * GLOW) / H_K;
/** the temperature of a glow that is brightest at a frequency (GHz) */
export const temperatureOf = (ghz: number): number => (H_K * ghz) / 2.821439;
export const DIAL = { from: 20, to: 500 } as const;
/** the needle stands at `x` (0 to 1) along the scale, on which each step to the right multiplies the frequency by the same number */
export const frequencyAt = (x: number): number => DIAL.from * Math.pow(DIAL.to / DIAL.from, clamp(x, 0, 1));
export const placeOf = (ghz: number): number => Math.log(ghz / DIAL.from) / Math.log(DIAL.to / DIAL.from);
/** the horn has to be swung over this many degrees of the sky */
export const SWEEP = 150;

export type Step = 'stretch' | 'home' | 'back' | 'tune' | 'horn' | 'done';

export class BigBangModel {
  /** the size of the sheet, as a part of today's */
  a: number = START;
  /** the galaxy the student looks from */
  home = 0;
  step: Step = 'stretch';
  /** the needle of the radio, 0 to 1 */
  dial = 0.14;
  /** the direction of the horn in degrees, and the ends of its swing so far */
  horn = 0;
  private lo = 0;
  private hi = 0;

  get age(): number {
    return ageAt(this.a);
  }
  /** The sheet pulled or pushed to a size. */
  stretch(a: number): void {
    if (this.step === 'stretch') {
      this.a = clamp(a, START, 1);
      if (this.a >= 1 - 1e-6) this.step = 'home';
    } else if (this.step === 'back') {
      this.a = clamp(a, END, 1);
      if (this.a <= END + 1e-6) this.step = 'tune';
    }
  }
  lookFrom(galaxy: number): boolean {
    if (this.step !== 'home' || galaxy === this.home) return false;
    this.home = galaxy;
    this.step = 'back';
    return true;
  }
  tune(x: number): void {
    if (this.step === 'tune') this.dial = clamp(x, 0, 1);
  }
  get frequency(): number {
    return frequencyAt(this.dial);
  }
  /** Let go of the knob: on the brightest spot the radio locks. */
  lock(): boolean {
    if (this.step !== 'tune' || Math.abs(this.frequency - PEAK) > 14) return false;
    this.dial = placeOf(PEAK);
    this.step = 'horn';
    return true;
  }
  swing(degrees: number): void {
    if (this.step !== 'horn' && this.step !== 'done') return;
    this.horn = clamp(this.horn + degrees, -100, 100);
    this.lo = Math.min(this.lo, this.horn);
    this.hi = Math.max(this.hi, this.horn);
    if (this.swept >= SWEEP) this.step = 'done';
  }
  get swept(): number {
    return this.hi - this.lo;
  }
  get solved(): boolean {
    return this.step === 'done';
  }
}
