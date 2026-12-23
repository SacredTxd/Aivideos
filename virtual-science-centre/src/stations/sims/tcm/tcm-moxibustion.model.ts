// The model behind the moxa bench, in plain numbers (no three.js), so that every number it shows can be tested.
//
// Making: leaves are pounded and sieved in rounds, and less and less is left in the sieve, until ten parts of leaf
// have become one part of floss. Heating: the patch on the skin settles towards a temperature that depends only on
// the distance of the glowing tip. The rise falls off as the distance to the power 1.2, fitted to temperatures
// measured on skin at 3 cm and 4 cm (it is not the inverse square, because the tip is not a point).
import { MOXA } from '../../data/tcm/tcm-moxibustion';

export type Stage = 'leaves' | 'pound' | 'sieve' | 'carry' | 'spread' | 'roll' | 'glue' | 'light' | 'heat' | 'foil' | 'done';
export type Feeling = 'cool' | 'warm' | 'hot';

/** The temperature the skin settles at, with the tip a distance away in cm. */
export function skinAt(distance: number, foil = false): number {
  return MOXA.skin + (MOXA.rise / distance ** MOXA.power) * (foil ? MOXA.foil : 1);
}
/** parts of leaf for each part of floss */
export const grade = (leaves: number, floss: number): number => leaves / floss;
export const feeling = (temperature: number): Feeling => (temperature < MOXA.warm[0] ? 'cool' : temperature <= MOXA.warm[1] ? 'warm' : 'hot');
/** to one decimal place, as the thermometer shows it */
export const shown = (temperature: number): number => Math.round(temperature * 10) / 10;

export interface Reading {
  distance: number;
  temperature: number;
}

export class MoxaModel {
  stage: Stage = 'leaves';
  /** rounds of pounding and sieving that are done, and what has been done in this one */
  round = 0;
  strokes = 0;
  shakes = 0;
  /** how far the floss is spread, and how far the paper is rolled, 0 to 1 */
  spread = 0;
  rolled = 0;
  distance: number = MOXA.start;
  temperature: number = MOXA.skin;
  readings: Reading[] = [];
  foil = false;
  /** seconds the tip has been still */
  private still = 0;

  get mass(): number {
    return MOXA.left[this.round];
  }
  get grade(): number {
    return grade(MOXA.leaves, this.mass);
  }
  get lit(): boolean {
    return this.stage === 'heat' || this.stage === 'foil' || this.stage === 'done';
  }
  get solved(): boolean {
    return this.stage === 'done';
  }
  /** one of the readings is in the warm band */
  get warmed(): boolean {
    return this.readings.some((r) => feeling(r.temperature) === 'warm');
  }

  addLeaves(): void {
    if (this.stage === 'leaves') this.stage = 'pound';
  }
  /** One stroke of the pestle; true when the leaves are ready for the sieve. */
  stroke(): boolean {
    if (this.stage !== 'pound') return false;
    if (++this.strokes < MOXA.strokes) return false;
    this.strokes = 0;
    this.stage = 'sieve';
    return true;
  }
  /** One shake of the sieve; true when the dust of this round is out. */
  shake(): boolean {
    if (this.stage !== 'sieve') return false;
    if (++this.shakes < MOXA.shakes) return false;
    this.shakes = 0;
    this.round++;
    this.stage = this.round === MOXA.left.length - 1 ? 'carry' : 'pound';
    return true;
  }
  toPaper(): void {
    if (this.stage === 'carry') this.stage = 'spread';
  }
  spreadBy(part: number): void {
    if (this.stage !== 'spread') return;
    this.spread = Math.min(1, this.spread + Math.max(0, part));
    if (this.spread >= 1) this.stage = 'roll';
  }
  /** Roll the paper up to a part of its length; it does not unroll. */
  rollTo(part: number): void {
    if (this.stage !== 'roll') return;
    this.rolled = Math.min(1, Math.max(this.rolled, part));
    if (this.rolled >= 1) this.stage = 'glue';
  }
  glue(): void {
    if (this.stage === 'glue') this.stage = 'light';
  }
  light(): void {
    if (this.stage === 'light') this.stage = 'heat';
  }

  /** Hold the tip at a distance, in half centimetres; it never touches the skin. */
  hold(distance: number): void {
    if (this.stage !== 'heat' && this.stage !== 'done') return;
    const d = Math.min(MOXA.far, Math.max(MOXA.near, Math.round(distance * 2) / 2));
    if (d !== this.distance) this.still = 0;
    this.distance = d;
  }
  slideFoil(on: boolean): void {
    if (this.stage === 'foil' || this.stage === 'done') this.foil = on;
  }

  /** Move on by some seconds. Returns a reading when the patch has settled at a new distance. */
  step(dt: number): Reading | null {
    if (!this.lit) return null;
    const to = skinAt(this.distance, this.foil);
    this.temperature = to + (this.temperature - to) * Math.exp(-dt / MOXA.settle);
    this.still += dt;
    if (this.stage === 'foil' && this.foil && this.temperature < MOXA.skin + 1.5) this.stage = 'done';
    if (this.stage !== 'heat' || this.still < 1.2 || Math.abs(this.temperature - to) > 0.25) return null;
    // settled: from here on the display shows the same number as the reading
    this.temperature = to;
    const now: Reading = { distance: this.distance, temperature: shown(to) };
    const warm = feeling(now.temperature) === 'warm';
    const near = this.readings.find((r) => Math.abs(r.distance - this.distance) < MOXA.apart);
    // a second reading close to an earlier one is not kept, unless it is the first in the warm band
    const keep = !near || (warm && !this.warmed);
    if (near && keep) this.readings.splice(this.readings.indexOf(near), 1);
    if (keep) this.readings.push(now);
    if (warm && this.readings.length >= MOXA.readings) this.stage = 'foil';
    return keep ? now : null;
  }
}
