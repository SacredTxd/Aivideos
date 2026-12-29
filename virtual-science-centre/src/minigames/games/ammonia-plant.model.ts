// "Run the ammonia plant" as numbers: three shifts of a minute. Ammonia brings money, pressure costs it. The gas stays in
// the converter for 20 seconds, so it does not reach equilibrium: too cool and it is slow, too hot and there is little to
// reach (stations/sims/chem/haber.ts). In each shift something else is different, and the best setting moves.
import { after, equilibrium, madeFrom } from '../../stations/sims/chem/haber';

export const LIMITS = { atm: { min: 50, max: 400, step: 10 }, celsius: { min: 350, max: 600, step: 5 } } as const;
export const SHIFT = 60;
/** seconds that the gas stays in the converter */
export const STAY = 20;
/** how fast the plant follows the setting: atm and °C for each second */
export const FOLLOW = { atm: 45, celsius: 22 } as const;
/** dollars for each second: for the ammonia if all the gas were turned into it, for the power at 1 atm, and for the wear at 250 atm */
const MONEY = { ammonia: 80, power: 0.016, wear: 4 } as const;

export interface Shift {
  title: string;
  says: string;
  /** what a unit of electricity costs, against the first shift */
  power: number;
  /** how well the iron works, against new iron */
  iron: number;
}
export const SHIFTS: readonly Shift[] = [
  { title: 'Morning', says: 'A normal shift. Find the setting that pays best.', power: 1, iron: 1 },
  { title: 'Afternoon', says: 'Electricity now costs twice as much. The compressor needs a lot of it.', power: 2, iron: 1 },
  { title: 'Night', says: 'Electricity is cheap again, but the iron is old: it works only a third as well.', power: 1, iron: 0.35 },
];

export const shareOut = (celsius: number, atm: number, iron: number): number => after(STAY, celsius, atm, iron);
/** dollars a second at a steady setting */
export function profit(celsius: number, atm: number, s: Shift): number {
  return MONEY.ammonia * madeFrom(shareOut(celsius, atm, s.iron)) - s.power * MONEY.power * atm - MONEY.wear * (atm / 250) ** 2;
}
export function best(s: Shift): { celsius: number; atm: number; profit: number } {
  let out = { celsius: 0, atm: 0, profit: -Infinity };
  for (let celsius: number = LIMITS.celsius.min; celsius <= LIMITS.celsius.max; celsius += LIMITS.celsius.step)
    for (let atm: number = LIMITS.atm.min; atm <= LIMITS.atm.max; atm += LIMITS.atm.step) {
      const p = profit(celsius, atm, s);
      if (p > out.profit) out = { celsius, atm, profit: p };
    }
  return out;
}
/** what the best settings would earn if the plant stood at them from the first second of each shift */
export const MOST = Math.ceil(SHIFTS.reduce((a, s) => a + best(s).profit * SHIFT, 0));

export class PlantModel {
  t = 0;
  /** where the levers stand */
  set: { atm: number; celsius: number } = { atm: 100, celsius: 350 };
  /** where the plant is */
  atm = 100;
  celsius = 350;
  readonly earned = SHIFTS.map(() => 0);
  /** the places visited in this shift: temperature and share of ammonia, for the graph */
  trail: { celsius: number; share: number; atm: number }[] = [];
  /** ammonia in the tank, 0 to 1: a full tank is a day's work at the best setting */
  tank = 0;

  get shift(): number {
    return Math.min(SHIFTS.length - 1, Math.floor(this.t / SHIFT));
  }
  get now(): Shift {
    return SHIFTS[this.shift];
  }
  get left(): number {
    return Math.max(0, SHIFTS.length * SHIFT - this.t);
  }
  get over(): boolean {
    return this.left <= 0;
  }
  /** seconds into the shift */
  get since(): number {
    return this.t - this.shift * SHIFT;
  }
  get share(): number {
    return shareOut(this.celsius, this.atm, this.now.iron);
  }
  get level(): number {
    return equilibrium(this.celsius, this.atm);
  }
  get rate(): number {
    return profit(this.celsius, this.atm, this.now);
  }
  get score(): number {
    return Math.max(0, Math.round(this.earned.reduce((a, b) => a + b, 0)));
  }
  turn(what: 'atm' | 'celsius', d: number): void {
    const l = LIMITS[what];
    this.set[what] = Math.min(l.max, Math.max(l.min, this.set[what] + d * l.step));
  }
  step(dt: number): void {
    if (this.over) return;
    const h = Math.min(dt, this.left);
    const before = this.shift;
    const go = (v: number, to: number, by: number): number => v + Math.sign(to - v) * Math.min(Math.abs(to - v), by * h);
    this.atm = go(this.atm, this.set.atm, FOLLOW.atm);
    this.celsius = go(this.celsius, this.set.celsius, FOLLOW.celsius);
    this.earned[before] += this.rate * h;
    this.tank = Math.min(1, this.tank + (madeFrom(this.share) * h) / (0.22 * SHIFT * SHIFTS.length));
    const l = this.trail[this.trail.length - 1];
    if (!l || Math.abs(l.celsius - this.celsius) > 2 || Math.abs(l.atm - this.atm) > 8) this.trail.push({ celsius: this.celsius, share: this.share, atm: this.atm });
    this.t += h;
    if (this.shift !== before) this.trail = [];
  }
}
