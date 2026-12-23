// The zodiac with no drawing in it: where the Sun stands on each day of 2026, in which constellation (by the
// boundaries of the International Astronomical Union) and in which sign of a horoscope, and how the stars have
// shifted against the seasons since the signs were named.
//
// All angles are along the Sun's yearly path (the ecliptic), in degrees from the place of the Sun at the March
// equinox. The signs are twelve equal pieces of 30 degrees counted from there. The constellations are as wide as their
// stars, and the IAU drew the borders between them in 1930. The earth's axis swings round once in 25 772 years, and
// this moves the equinox through the stars by 360 / 25 772 = 0.01397 degrees a year.
import { clamp } from '../../../core/math';

const RAD = Math.PI / 180;
export const DAYS = 365;
/** years for one swing of the earth's axis */
export const SWING = 25772;
export const PER_YEAR = 360 / SWING;
const NOW = 2026.98;

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;
const LENGTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** day of the year, 0 for 1 January */
export const dayOf = (day: number, month: number): number => LENGTH.slice(0, month - 1).reduce((a, b) => a + b, 0) + day - 1;
export function dateOf(d: number): { day: number; month: number; text: string } {
  let left = ((Math.round(d) % DAYS) + DAYS) % DAYS;
  let month = 0;
  while (left >= LENGTH[month]) left -= LENGTH[month++];
  return { day: left + 1, month: month + 1, text: `${left + 1} ${MONTHS[month]}` };
}

/**
 * Where the Sun stands at the end of a day of 2026 in Singapore (midnight there is 16:00 in Greenwich), to about 0.01
 * degrees (the low precision formula of the Astronomical Almanac). A day on which the Sun crosses a border so counts to
 * the piece it enters.
 */
export function sunAt(d: number): number {
  // 1 January 2026, 16:00 UT, is 9497.17 days after noon on 1 January 2000
  const n = 9497.1667 + d;
  const g = (357.528 + 0.9856003 * n) * RAD;
  return (((280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) % 360) + 360) % 360;
}

export interface Piece {
  name: string;
  /** what the name means */
  meaning: string;
  from: number;
  /** degrees wide */
  width: number;
  /** its place in the row of the twelve signs; -1 for the one that is not a sign */
  sign: number;
}
const J2000: [name: string, meaning: string, from: number, sign: number][] = [
  ['Aries', 'the Ram', 28.69, 0], ['Taurus', 'the Bull', 53.42, 1], ['Gemini', 'the Twins', 90.14, 2], ['Cancer', 'the Crab', 117.99, 3],
  ['Leo', 'the Lion', 138.04, 4], ['Virgo', 'the Maiden', 173.86, 5], ['Libra', 'the Scales', 217.81, 6], ['Scorpius', 'the Scorpion', 241.05, 7],
  ['Ophiuchus', 'the Serpent Bearer', 247.64, -1], ['Sagittarius', 'the Archer', 266.24, 8], ['Capricornus', 'the Sea Goat', 299.66, 9],
  ['Aquarius', 'the Water Carrier', 327.49, 10], ['Pisces', 'the Fishes', 351.65, 11],
];
/** the thirteen constellations on the Sun's path, with their borders as they lie now */
export const SKY: readonly Piece[] = J2000.map(([name, meaning, from, sign], i) => ({
  name,
  meaning,
  sign,
  from: (from + (NOW - 2000) * PER_YEAR) % 360,
  width: (((J2000[(i + 1) % 13][2] - from) % 360) + 360) % 360,
}));
export const THIRTEENTH = SKY.findIndex((p) => p.sign < 0);
export const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'] as const;

/** the sign of a horoscope at a place on the Sun's path */
export const signAt = (lon: number): number => Math.floor((((lon % 360) + 360) % 360) / 30);
/** the constellation at a place on the Sun's path, `ago` years before now */
export function skyAt(lon: number, ago = 0): number {
  const at = lon + ago * PER_YEAR;
  return SKY.findIndex((p) => (((at - p.from) % 360) + 360) % 360 < p.width);
}
/** on how many days of the year the Sun stands in the constellation with the name of the sign, `ago` years before now */
export function agree(ago: number): number {
  let n = 0;
  for (let d = 0; d < DAYS; d++) if (SKY[skyAt(sunAt(d), ago)].sign === signAt(sunAt(d))) n++;
  return n;
}
/** the oldest sky the ring can be turned to */
export const OLDEST = 3000;
/** within these years the names fit about as well as they ever do */
export const FIT = { from: 1700, to: 2300, best: 2000 } as const;

export const CARDS = [
  { id: 'A', lines: ['You like company, but now and then you need time alone.', 'You are harder on yourself than on others.'] },
  { id: 'B', lines: ['You look calm, even when you are worried inside.', 'You have talents that you do not use yet.'] },
  { id: 'C', lines: ['You like some change and do not like being held back.', 'At times you doubt whether you chose rightly.'] },
] as const;

export type Step = 'birthday' | 'time' | 'thirteenth' | 'cards' | 'done';

export class ZodiacModel {
  /** the day under the Sun. Held only while the station is open: it is not stored and not sent. */
  day = dayOf(23, 12);
  mine: number | null = null;
  ago = 0;
  step: Step = 'birthday';
  /** the card that is held up to read, and the one chosen */
  card: number | null = null;
  chosen: number | null = null;

  turn(days: number): void {
    if (this.step === 'birthday' || this.step === 'thirteenth') this.day = (((this.day + days) % DAYS) + DAYS) % DAYS;
  }
  /** Days to the same date of the next month. In the search for the thirteenth constellation the step ends where the Sun enters it. */
  monthOn(): number {
    const now = Math.round(this.day) % DAYS;
    const { day, month } = dateOf(now);
    const after = month % 12;
    const days = (dayOf(Math.min(day, LENGTH[after]), after + 1) - now + DAYS) % DAYS;
    if (this.step === 'thirteenth') for (let d = 1; d < days; d++) if (skyAt(sunAt((now + d) % DAYS), this.ago) === THIRTEENTH) return d;
    return days;
  }
  /** the ring stops on a whole day */
  settle(): void {
    this.day = Math.round(this.day) % DAYS;
    if (this.step === 'thirteenth' && this.sky === THIRTEENTH) this.step = 'cards';
  }
  mark(): boolean {
    if (this.step !== 'birthday') return false;
    this.settle();
    this.mine = this.day;
    this.step = 'time';
    return true;
  }
  back(ago: number): void {
    if (this.step === 'time') this.ago = clamp(ago, 0, OLDEST);
  }
  /** Let go of the ring of stars. True when the names fit. */
  fit(): boolean {
    if (this.step !== 'time' || this.ago < FIT.from || this.ago > FIT.to) return false;
    this.step = 'thirteenth';
    return true;
  }
  choose(card: number): boolean {
    if (this.step !== 'cards') return false;
    this.chosen = this.card = card;
    this.step = 'done';
    return true;
  }
  get lon(): number {
    return sunAt(this.day);
  }
  get sign(): number {
    return signAt(sunAt(Math.round(this.day)));
  }
  get sky(): number {
    return skyAt(sunAt(Math.round(this.day)), this.ago);
  }
  get solved(): boolean {
    return this.step === 'done';
  }
}
