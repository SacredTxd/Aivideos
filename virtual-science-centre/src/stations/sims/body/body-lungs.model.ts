// The bell-jar breathing model. Pure: no three.js, so the unit tests can work it.
//
// A model. The hand sets how far the diaphragm is pulled down and how far the ribs are swung up and out;
// both make the lungs bigger. The air already in the lungs then fills a bigger volume, so its pressure falls
// (pressure x volume stays the same for a fixed amount of air at a steady temperature), and air moves in
// through the windpipe until the pressure inside equals atmospheric pressure again. Pushing the diaphragm up
// or lowering the ribs does the reverse. The figures are model values: see BELLJAR.
import { BELLJAR } from '../../data/body/body-lungs';

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

/** Volume of the model lungs, in dm³, for a diaphragm and ribs each set from 0 (breathed out) to 1 (breathed in). */
export const volumeOf = (diaphragm: number, ribs: number): number => BELLJAR.rest + BELLJAR.diaphragm * clamp01(diaphragm) + BELLJAR.ribs * clamp01(ribs);

/**
 * Pressure in the lungs, in kPa: `air` is the amount of air in them, measured as the volume in dm³ it would
 * take up at atmospheric pressure, and `volume` is the volume of the lungs now.
 */
export const pressureOf = (air: number, volume: number): number => (BELLJAR.atmospheric * air) / volume;

/** Air moving through the windpipe, in dm³ a second: into the lungs if positive, out if negative. */
export const flowAt = (pressure: number): number => BELLJAR.conductance * (BELLJAR.atmospheric - pressure);

export type Prediction = 'falls' | 'rises' | 'same';
/** Swinging the ribs up and out makes the volume bigger, so the pressure in the lungs falls. */
export const RIGHT_PREDICTION: Prediction = 'falls';
export type AirFlow = 'in' | 'out' | 'none';

/** How the pressure in the lungs compares with atmospheric pressure. */
export function compare(pressure: number): 'below' | 'above' | 'equal' {
  const d = pressure - BELLJAR.atmospheric;
  return Math.abs(d) < BELLJAR.settled ? 'equal' : d < 0 ? 'below' : 'above';
}

export const dm3 = (v: number): string => `${v.toFixed(2)} dm³`;
export const kPa = (p: number): string => `${p.toFixed(1)} kPa`;

/**
 * The steps of the task: 0 breathe in with the diaphragm, 1 breathe out with it, 2 say what the ribs will do
 * to the pressure, 3 breathe in with the ribs, 4 breathe out with them, 5 done.
 */
export class LungModel {
  /** 0 = pushed up into a dome (breathed out), 1 = pulled down flat (breathed in) */
  diaphragm = 0;
  /** 0 = down and in, 1 = up and out */
  ribs = 0;
  /** air in the lungs, as dm³ at atmospheric pressure */
  air: number = BELLJAR.rest;
  step = 0;
  prediction: Prediction | null = null;
  /** the lowest and the highest pressure since the step began */
  lowest: number = BELLJAR.atmospheric;
  highest: number = BELLJAR.atmospheric;

  get volume(): number {
    return volumeOf(this.diaphragm, this.ribs);
  }

  get pressure(): number {
    return pressureOf(this.air, this.volume);
  }

  /** dm³ a second: positive into the lungs */
  get flow(): number {
    return flowAt(this.pressure);
  }

  get moving(): AirFlow {
    const c = compare(this.pressure);
    return c === 'below' ? 'in' : c === 'above' ? 'out' : 'none';
  }

  /** The rib handle stays locked until the student has worked the diaphragm and said what the ribs will do. */
  get ribsLocked(): boolean {
    return this.step < 3;
  }

  get predictionRight(): boolean {
    return this.prediction === RIGHT_PREDICTION;
  }

  get solved(): boolean {
    return this.step >= 5;
  }

  setDiaphragm(x: number): void {
    this.diaphragm = clamp01(x);
  }

  setRibs(x: number): void {
    if (!this.ribsLocked) this.ribs = clamp01(x);
  }

  predict(p: Prediction): void {
    if (this.step !== 2) return;
    this.prediction = p;
    this.next();
  }

  private next(): void {
    this.step++;
    this.lowest = this.highest = this.pressure;
  }

  update(dt: number): void {
    // air moves in or out at a rate set by the difference in pressure, so the amount of air closes in on the
    // amount that fills the lungs at atmospheric pressure
    const v = this.volume;
    const tau = v / (BELLJAR.conductance * BELLJAR.atmospheric);
    this.air = v + (this.air - v) * Math.exp(-dt / tau);
    const p = this.pressure;
    this.lowest = Math.min(this.lowest, p);
    this.highest = Math.max(this.highest, p);
    const still = compare(p) === 'equal';
    if (this.step === 0 && this.diaphragm >= 0.95 && still) this.next();
    else if (this.step === 1 && this.diaphragm <= 0.05 && still) this.next();
    else if (this.step === 3 && this.ribs >= 0.95 && still) this.next();
    else if (this.step === 4 && this.ribs <= 0.05 && still) this.next();
  }
}
