// The fluoride station as numbers. Two teeth stand in the same liquid. One has been brushed with fluoride toothpaste.
//
// Enamel is made of crystals of a calcium phosphate, hydroxyapatite. In acid it loses calcium and phosphate ions; near
// neutral pH, saliva gives them back. The pH below which enamel begins to dissolve is its critical pH. It is not one
// fixed number: it depends on how much calcium and phosphate is in the liquid, and measured values for enamel lie
// between about 5.1 and 6.5. The model uses the usual textbook value of 5.5, and 4.5 for a surface that has taken up
// fluoride. How fast minerals go and come back is speeded up here: in the mouth it takes weeks and months.

export const PH = { neutral: 7, lowest: 4, step: 0.25 } as const;
export const CRITICAL = { plain: 5.5, fluoride: 4.5 } as const;
/** per cent of the surface mineral that is lost each second for every unit of pH below the critical value, and comes back each second above it */
export const RATE = { loss: 14, gain: 5, gainFluoride: 10 } as const;
/** the model stops here: a tooth is not dissolved away */
export const LEAST = 40;

export type Which = 0 | 1;

export class FluorideModel {
  ph: number = PH.neutral;
  /** the right-hand tooth has been brushed with fluoride toothpaste */
  fluoride = false;
  /** the minerals in the surface of each tooth, in per cent */
  mineral: [number, number] = [100, 100];
  /** the pH below which each tooth was seen to dissolve */
  found: [number | null, number | null] = [null, null];

  critical(i: Which): number {
    return i === 1 && this.fluoride ? CRITICAL.fluoride : CRITICAL.plain;
  }
  dissolving(i: Which): boolean {
    return this.ph < this.critical(i) - 1e-6;
  }
  get canBrush(): boolean {
    return !this.fluoride;
  }
  brush(): boolean {
    if (this.fluoride) return false;
    this.fluoride = true;
    // the test of the second tooth begins again
    this.found[1] = null;
    return true;
  }
  setPh(v: number): void {
    this.ph = Math.min(PH.neutral, Math.max(PH.lowest, v));
  }
  /** a press of a button: a quarter of a unit down (more acid) or up */
  turn(d: -1 | 1): void {
    this.setPh(Math.round((this.ph + d * PH.step) / PH.step) * PH.step);
  }
  update(dt: number): void {
    for (const i of [0, 1] as const) {
      if (this.dissolving(i)) {
        this.found[i] ??= this.critical(i);
        this.mineral[i] = Math.max(LEAST, this.mineral[i] - RATE.loss * (this.critical(i) - this.ph) * dt);
      } else this.mineral[i] = Math.min(100, this.mineral[i] + (i === 1 && this.fluoride ? RATE.gainFluoride : RATE.gain) * dt);
    }
  }
  get tested(): boolean {
    return this.fluoride && this.found[0] !== null && this.found[1] !== null;
  }
  /** both found, and the acid washed away again */
  get solved(): boolean {
    return this.tested && this.ph > CRITICAL.plain && this.mineral[1] >= 90;
  }
}

/** How many times as many hydrogen ions a litre holds at one pH as at another. */
export const timesTheIons = (low: number, high: number): number => 10 ** (high - low);
