// The singing glass as plain numbers: a glass that is pushed to and fro by a sound. It is a driven, damped oscillator:
// how far its rim shakes depends on how near the sound's frequency is to the glass's own, on how loud the sound is, and on
// how much the shaking is damped. The game Shatter the glass uses the same response.
//
// A real wine glass is damped far less than this one, so its resonance is less than a hertz wide. The model's glass has a
// wider one, so that it can be found in steps of 5 Hz and with an ordinary voice.
import { clamp } from '../../../core/math';

/** the glass, dry and with water in it (which makes the wall heavier and the note lower) */
export const NATURAL = { dry: 520, water: 455 } as const;
/** how sharp the resonance is: the natural frequency over the width of the peak at 71% of its height */
export const SHARP = { free: 25, cloth: 8 } as const;
export const FREQ = { min: 400, max: 640, step: 5, from: 430 } as const;
export const LOUD = { min: 80, max: 105, step: 1, from: 90 } as const;
/** how far the rim moves at the top of the peak at 90 dB, and how far it can bend, in millimetres */
export const AT_90 = 0.35;
export const LIMIT = 1;

/** How far something shakes when it is pushed at the frequency f, against how far it shakes at its natural frequency. */
export function response(f: number, natural: number, sharp: number): number {
  const r = f / natural;
  return 1 / (sharp * Math.hypot(1 - r * r, r / sharp));
}
/** the pressure of a sound against that of one of 90 dB: ten times as much for every 20 dB */
export const pressure = (dB: number): number => 10 ** ((dB - 90) / 20);

export interface Setting {
  f: number;
  loud: number;
  cloth: boolean;
  water: boolean;
}
export const naturalOf = (s: { water: boolean }): number => (s.water ? NATURAL.water : NATURAL.dry);
/** How far the rim moves to each side once it has settled, in millimetres. */
export const shake = (s: Setting): number => (AT_90 * pressure(s.loud) * response(s.f, naturalOf(s), s.cloth ? SHARP.cloth : SHARP.free) * (s.cloth ? SHARP.cloth : SHARP.free)) / SHARP.free;

export type Curve = 'free' | 'cloth' | 'water' | 'both';
export const curveOf = (s: { cloth: boolean; water: boolean }): Curve => (s.cloth ? (s.water ? 'both' : 'cloth') : s.water ? 'water' : 'free');

const STEPS = Math.round((FREQ.max - FREQ.min) / FREQ.step);

export class GlassModel {
  s: Setting = { f: FREQ.from, loud: LOUD.from, cloth: false, water: false };
  /** the speaker is on */
  on = false;
  /** how far the rim moves now, in millimetres */
  amp = 0;
  broken = false;
  tapped = false;
  /** the dry glass's peak was found, and what a cloth does to it was seen */
  found = false;
  damped = false;
  /** it has been broken once */
  shattered = false;
  /** what was measured, at 90 dB, by curve: one place for each step of the frequency */
  readonly marks: Record<Curve, (number | null)[]> = { free: this.none(), cloth: this.none(), water: this.none(), both: this.none() };

  private none(): (number | null)[] {
    return Array.from({ length: STEPS + 1 }, () => null);
  }
  setF(f: number): void {
    this.s.f = clamp(Math.round(f / FREQ.step) * FREQ.step, FREQ.min, FREQ.max);
    this.on = true;
  }
  setLoud(dB: number): void {
    this.s.loud = clamp(Math.round(dB), LOUD.min, LOUD.max);
    this.on = true;
  }
  tap(): void {
    if (!this.broken) this.tapped = true;
  }
  renew(): void {
    this.broken = false;
    this.amp = 0;
    this.on = false;
    this.s.loud = LOUD.from;
  }
  /** true at the moment it breaks */
  step(dt: number): boolean {
    if (this.broken) return false;
    const to = this.on ? shake(this.s) : 0;
    this.amp += (to - this.amp) * (1 - Math.exp(-dt / 0.22));
    if (this.on && Math.abs(this.amp - to) < 0.03 * to + 0.002) {
      this.marks[curveOf(this.s)][Math.round((this.s.f - FREQ.min) / FREQ.step)] = shake({ ...this.s, loud: 90 });
      if (this.s.f === NATURAL.dry && !this.s.water) {
        if (!this.s.cloth) this.found = true;
        else if (this.found) this.damped = true;
      }
    }
    if (this.amp < LIMIT) return false;
    this.broken = true;
    this.on = false;
    this.amp = 0;
    this.shattered = true;
    return true;
  }
  get solved(): boolean {
    return this.found && this.damped && this.shattered;
  }
}
