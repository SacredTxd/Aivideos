// The pH of a reef tank through day and night, and the colour of an indicator in its water. Pure numbers, no 3D.
//
// THE CHEMISTRY   Sea water holds dissolved carbon dioxide, hydrogencarbonate, carbonate and borate. For a given
//                 alkalinity (which breathing and photosynthesis do not change) the total of dissolved carbon fixes the
//                 pH. The constants are those of sea water at 25 °C, rounded.
// THE LIVING PART a MODEL: all living things give off carbon dioxide at a steady rate, the algae take it in at a steady
//                 rate while a lamp is on, and gas passes to or from the air in proportion to how far the water is from
//                 balance: slowly through a still surface, fast with bubbles.
import { AQUA_PH as P } from '../../data/aqua/aqua-ph';

const [K1, K2, KB, KW] = [P.pK1, P.pK2, P.pKB, P.pKW].map((p) => 10 ** -p);
/** Find x between a and b where f changes from false to true. */
function between(a: number, b: number, f: (x: number) => boolean): number {
  for (let i = 0; i < 50; i++) {
    const m = (a + b) / 2;
    if (f(m)) b = m;
    else a = m;
  }
  return (a + b) / 2;
}
/** alkalinity in mol/dm³ of sea water with this much dissolved carbon at this pH */
export function alkalinity(pH: number, carbon: number): number {
  const h = 10 ** -pH;
  return (carbon * (K1 * h + 2 * K1 * K2)) / (h * h + K1 * h + K1 * K2) + (P.boron * KB) / (KB + h) + KW / h - h;
}
/** the pH of the tank for a total of dissolved carbon in mol/dm³ */
export const phOf = (carbon: number): number => between(6, 10, (p) => alkalinity(p, carbon) > P.alkalinity);
/** the total of dissolved carbon that gives this pH */
export const carbonAt = (pH: number): number => between(1e-3, 4e-3, (c) => phOf(c) < pH);
/** dissolved carbon dioxide (with carbonic acid) in mol/dm³ */
export function co2Of(carbon: number, pH = phOf(carbon)): number {
  const h = 10 ** -pH;
  return (carbon * h * h) / (h * h + K1 * h + K1 * K2);
}
/** how many times the H⁺ concentration at pH `a` is of that at pH `b` */
export const timesH = (a: number, b: number): number => 10 ** (b - a);
/** the pH of pure water with this much carbon dioxide in it, in mol/dm³ (first step only) */
export const purePh = (co2: number): number => -Math.log10((-P.pureKa + Math.sqrt(P.pureKa ** 2 + 4 * P.pureKa * co2)) / 2);

/** is it day for the lamps at this hour (0 to 24)? */
export const isDay = (hour: number): boolean => hour >= P.on && hour < P.off;
export const hourOf = (t: number): number => ((t % 24) + 24) % 24;
/** 19.5 as '7.30 pm' */
export function clockWords(t: number): string {
  const m = Math.round(hourOf(t) * 60) % 1440;
  const h = Math.floor(m / 60);
  const min = m % 60;
  return `${h % 12 || 12}${min ? `.${String(min).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`;
}

/** Colour of the indicator at a pH, in linear light: yellow below, purple above, and the two mixed in between. */
const YELLOW = [0.95, 0.56, 0.004];
const PURPLE = [0.1, 0.008, 0.36];
export function indicator(pH: number): [number, number, number] {
  const f = 1 / (1 + 10 ** (P.indicator - pH));
  return YELLOW.map((y, i) => y ** (1 - f) * PURPLE[i] ** f) as [number, number, number];
}
/** the chart colour that is nearest to a pH, by its place on the chart */
export function nearest(pH: number): number {
  let best = 0;
  P.chart.forEach((c, i) => {
    if (Math.abs(c - pH) < Math.abs(P.chart[best] - pH)) best = i;
  });
  return best;
}

export interface PhSample {
  /** hours since the midnight before the story */
  t: number;
  pH: number;
  drops: number;
  /** the pH read off the chart, when the colours have been matched */
  read: number | null;
}
export const DROPS = 3;
export const TUBES = 3;

/** One night as the meter saw it: the pH at 7 am, and whether it stayed in range from 7 pm to 7 am. */
export interface Night {
  morning: number;
  min: number;
  max: number;
  good: boolean;
}

export class AquaPhModel {
  /** hours since midnight of the first day: the story starts at 7 pm */
  t: number = P.off;
  carbon = carbonAt(P.start);
  pH: number = P.start;
  /** how far the air valve is open, 0 to 1 */
  air = 0;
  /** the small lamp over the algae, on through the night */
  nightLamp = false;
  /** what is in each test tube of the rack */
  readonly tubes: (PhSample | null)[] = Array.from({ length: TUBES }, () => null);
  /** the trace of the pH meter, one point each quarter of an hour */
  readonly trace: { t: number; pH: number }[] = [{ t: P.off, pH: P.start }];
  night: Night | null = null;
  private min: number = P.start;
  private max: number = P.start;

  get co2(): number {
    return co2Of(this.carbon, this.pH);
  }
  get lit(): boolean {
    return isDay(hourOf(this.t)) || this.nightLamp;
  }
  /** what changes the dissolved carbon, in mol/dm³ per hour */
  rate(): number {
    const light = isDay(hourOf(this.t)) ? P.day : this.nightLamp ? P.night : 0;
    return P.respire - light - (P.still + (P.bubbles - P.still) * this.air) * (this.co2 - P.balance);
  }
  /** Let some hours pass. */
  run(hours: number): void {
    let left = hours;
    while (left > 1e-9) {
      // steps end on the quarter hours, so that 7 am and 7 pm are met exactly
      const mark = (Math.floor(this.t * 4 + 1e-6) + 1) / 4;
      const dt = Math.min(left, 0.05, mark - this.t);
      this.carbon += dt * this.rate();
      this.pH = phOf(this.carbon);
      this.t += dt;
      left -= dt;
      if (mark - this.t > 1e-6) continue;
      this.t = mark;
      this.trace.push({ t: mark, pH: this.pH });
      if (this.trace.length > 200) this.trace.shift();
      this.min = Math.min(this.min, this.pH);
      this.max = Math.max(this.max, this.pH);
      const hour = hourOf(mark);
      if (hour === P.off) this.min = this.max = this.pH;
      if (hour === P.on) this.night = { morning: this.pH, min: this.min, max: this.max, good: this.min >= P.low - 0.005 && this.max <= P.high + 0.005 };
    }
  }
  /** hours until the lamps change over next */
  get toChange(): number {
    const h = hourOf(this.t);
    const wait = (to: number): number => (to - h + 24 - 1e-6) % 24;
    return Math.min(wait(P.on), wait(P.off)) + 1e-6;
  }

  get samples(): PhSample[] {
    return this.tubes.filter((s) => s !== null);
  }
  /** the sample that is being worked on: taken, not yet read */
  get open(): PhSample | null {
    return this.samples.find((s) => s.read === null) ?? null;
  }
  /** the tube to use now: the one with the open sample, or an empty one, or one whose result is not needed */
  get tube(): number {
    const open = this.open;
    if (open) return this.tubes.indexOf(open);
    const free = this.tubes.indexOf(null);
    if (free >= 0) return free;
    const [e, m] = [this.evening, this.morning];
    return this.tubes.findIndex((s) => s !== e && s !== m);
  }
  dip(): PhSample | null {
    if (this.open) return null;
    const s: PhSample = { t: this.t, pH: this.pH, drops: 0, read: null };
    this.tubes[this.tube] = s;
    return s;
  }
  drop(): boolean {
    const s = this.open;
    if (!s || s.drops >= DROPS) return false;
    s.drops++;
    return true;
  }
  /** Hold the tube against colour i of the chart: 0 if it matches, -1 if the tube is more yellow, 1 if more purple. */
  match(i: number): -1 | 0 | 1 | null {
    const s = this.open;
    if (!s || s.drops < DROPS) return null;
    const right = nearest(s.pH);
    if (i === right) s.read = P.chart[i];
    return Math.sign(right - i) as -1 | 0 | 1;
  }

  /** the reading of an evening sample, and of a morning one that shows the fall */
  get evening(): PhSample | null {
    return this.samples.find((s) => s.read !== null && s.read >= 8.2) ?? null;
  }
  get morning(): PhSample | null {
    return this.samples.find((s) => s.read !== null && s.read <= 7.8) ?? null;
  }
  /** the fall has been found by hand: now the pH meter is switched on, and the valve and the night lamp are free */
  get meter(): boolean {
    return !!this.evening && !!this.morning;
  }
  get solved(): boolean {
    return this.meter && !!this.night?.good;
  }
}
