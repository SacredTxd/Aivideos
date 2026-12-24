// Sublimation: a mixture of sand and iodine that is warmed under a funnel. The temperature of the dish follows the
// burner, iodine leaves the dish faster the warmer it is, and nearly all of it settles as crystals on the cold glass.
// No three.js here: chem-sublimation.ts reads the hands and moves the exhibit.
//
// MODEL: the dish moves towards a temperature set by how near the flame is, with one time constant for warming and
// one for cooling. Iodine leaves the dish at a rate in proportion to its vapour pressure, which is 12.1 kPa at its
// melting point (113.7 °C) and falls with 1/T as the enthalpy of sublimation, 62.4 kJ/mol, says. Four hundredths of
// it always stay in the air. Above the melting point half of what leaves the dish gets past the cotton wool.
import { SUBLIME as F } from '../../data/chem/chem-sublimation';

export type Step = 'cover' | 'plug' | 'light' | 'heat' | 'cool' | 'lift' | 'scrape' | 'lost' | 'done';

const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));

/** Vapour pressure of solid iodine in kPa, from the melting point down (Clausius and Clapeyron). */
export const vapourPressure = (celsius: number): number => F.triple.p * Math.exp((-F.enthalpy / 8.314) * (1 / (celsius + 273.15) - 1 / (F.triple.t + 273.15)));
/** Iodine that leaves the dish, in g per second. */
export const rateAt = (celsius: number): number => (F.rate * vapourPressure(celsius)) / vapourPressure(100);
/** The share of a mixture, by mass, that has sublimed, in %. */
export const percentGone = (mixture: number, left: number): number => ((mixture - left) / mixture) * 100;

export class SublimationModel {
  covered = false;
  plugged = false;
  lit = false;
  /** how near the flame is to the middle of the dish: 0 (well away) to 1 (under it) */
  near = 0;
  temp: number = F.room;
  /** grams of iodine in the dish, on the funnel, and lost into the air */
  iodine: number = F.iodine;
  deposit = 0;
  escaped = 0;
  lifted = false;
  scraped = 0;

  /** nothing violet is left in the dish */
  get empty(): boolean {
    return this.iodine <= 1e-6;
  }
  get molten(): boolean {
    return !this.empty && this.temp >= F.triple.t;
  }
  /** g per second that leaves the dish now */
  get rate(): number {
    return this.empty || !this.covered ? 0 : rateAt(this.temp);
  }
  get lost(): boolean {
    return this.escaped > F.allowed;
  }
  /** grams on the paper */
  get collected(): number {
    return this.deposit * this.scraped;
  }

  get step(): Step {
    if (this.lost) return 'lost';
    if (this.lifted) return this.scraped >= 1 ? 'done' : 'scrape';
    if (!this.covered) return 'cover';
    if (!this.plugged) return 'plug';
    if (!this.empty) return this.lit ? 'heat' : 'light';
    return this.lit || this.temp > F.cool ? 'cool' : 'lift';
  }
  get solved(): boolean {
    return this.step === 'done';
  }

  cover(): string | null {
    if (this.covered) return 'The funnel is over the dish already.';
    if (this.lifted) return 'The iodine is off the sand already. Scrape the crystals onto the paper.';
    this.covered = true;
    return null;
  }
  plug(): string | null {
    if (this.plugged) return 'The stem is closed already.';
    if (!this.covered) return 'Put the funnel over the dish first.';
    this.plugged = true;
    return null;
  }
  light(on: boolean): string | null {
    if (on && this.lifted) return 'The experiment is over. Leave the gas off.';
    if (on && !this.covered) return 'Cover the dish first. Iodine vapour is harmful to breathe in.';
    if (on && !this.plugged) return 'Close the stem with cotton wool first, or the vapour gets out at the top.';
    if (on && this.empty) return 'There is no iodine left in the dish. Leave the gas off.';
    this.lit = on;
    return null;
  }
  move(near: number): void {
    this.near = clamp(near, 0, 1);
  }
  lift(): string | null {
    if (!this.covered) return 'The funnel is not over the dish.';
    if (!this.empty) return this.temp > F.cool ? 'There is still violet vapour under the funnel. Leave it where it is.' : 'The iodine is still in the sand. Warm the dish first.';
    if (this.lit) return 'Turn the gas off first.';
    if (this.temp > F.cool) return 'The dish and the funnel are still hot. Let them cool.';
    this.covered = false;
    this.lifted = true;
    return null;
  }
  /** Scrape a share of the crystals off, 0 to 1. */
  scrape(share: number): string | null {
    if (!this.lifted) return this.deposit > 0 ? 'Lift the funnel off first.' : 'There are no crystals to scrape off yet.';
    this.scraped = clamp(this.scraped + share, 0, 1);
    return null;
  }

  /** A fresh mixture after too much vapour was lost. */
  again(): boolean {
    if (!this.lost) return false;
    Object.assign(this, { covered: false, plugged: false, lit: false, near: 0, temp: F.room, iodine: F.iodine, deposit: 0, escaped: 0, lifted: false, scraped: 0 });
    return true;
  }

  update(dt: number): void {
    for (let left = dt; left > 1e-9 && !this.lost; left -= 0.05) this.tick(Math.min(left, 0.05));
  }
  private tick(dt: number): void {
    const aim = F.room + (this.lit ? this.near * (F.hot - F.room) : 0);
    const slow = aim > this.temp ? F.warms : this.lit ? F.cools : F.coolsOff;
    this.temp += (aim - this.temp) * (1 - Math.exp(-dt / slow));
    if (this.rate <= 0) return;
    const past = this.molten ? F.past : F.stays;
    let goes = Math.min(this.iodine, this.rate * dt);
    // the last few milligrams go together
    if (this.iodine - goes < 0.004) goes = this.iodine;
    this.iodine = this.iodine === goes ? 0 : this.iodine - goes;
    this.deposit += goes * (1 - past);
    this.escaped += goes * past;
  }
}
