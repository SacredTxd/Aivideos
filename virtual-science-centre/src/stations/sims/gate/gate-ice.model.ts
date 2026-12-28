// The floating ice station as numbers: how much room one kilogram of water takes at each temperature.
//
// Liquid water from 0 °C: the formula of G. S. Kell (1975), which gives 999.84 kg/m³ at 0 °C, 999.97 at 4 °C and 998.21
// at 20 °C. Ice: 916.7 kg/m³ at 0 °C and a little more when it is colder. Cola with sugar is slightly denser than water.

export const TEMP = { warm: 12, cold: -6 } as const;
/** in g/cm³ */
export const DENSITY = { ice: 0.917, cola: 1.04 } as const;
export const DENSEST = 4;

/** kg/m³ */
export function waterDensity(t: number): number {
  const top = 999.83952 + t * (16.945176 + t * (-7.9870401e-3 + t * (-46.170461e-6 + t * (105.56302e-9 - t * 280.54253e-12))));
  return top / (1 + 16.87985e-3 * t);
}
export const iceDensity = (t: number): number => 916.7 - 0.14 * t;
export const isIce = (t: number): boolean => t < 0;
/** cm³ that one kilogram takes */
export const volume = (t: number): number => 1e6 / (isIce(t) ? iceDensity(t) : waterDensity(t));
/** The part of a floating block that is under the surface: the same for every size and shape. */
export const under = (block: number, liquid: number): number => block / liquid;

export class IceModel {
  t: number = TEMP.warm;
  /** the student has cooled the water past 4 °C and seen the thread turn round */
  turned = false;
  froze = false;
  dropped = false;

  setT(t: number): void {
    this.t = Math.min(TEMP.warm, Math.max(TEMP.cold, t));
    if (this.t <= 2.5) this.turned = true;
    if (isIce(this.t)) this.froze = true;
  }
  /** a press of a button: a whole degree */
  turn(d: -1 | 1): void {
    this.setT(Math.round(this.t) + d);
  }
  get canDrop(): boolean {
    return this.froze && !this.dropped;
  }
  drop(): boolean {
    if (!this.canDrop) return false;
    this.dropped = true;
    return true;
  }
  get solved(): boolean {
    return this.turned && this.dropped;
  }
}
