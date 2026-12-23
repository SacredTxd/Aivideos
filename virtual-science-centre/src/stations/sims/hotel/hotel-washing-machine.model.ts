// A load of hotel towels: how much detergent gets the grease out, and how fast the drum should spin to get the water out.
// The physics of the spin is exact (a = ω²r). The rest is a model with values chosen for this station: the share of the
// grease removed by each dose, the water left at each speed (for 800 to 1400 the usual figures of makers' tables for
// cotton, 70 %, 53 % and 50 % of the mass of the dry towels), and the creases.

/* ------------------------------------------------------------------ detergent */

/** millilitres of detergent that surround all the grease in this load, the most that rinses out, and what the cup holds */
export const ENOUGH = 50;
export const TOO_MUCH = 65;
export const CUP = 100;
/** percent of the grease that water removes alone, and with enough detergent */
export const WATER_ALONE = 20;
export const AT_BEST = 95;
/** percent of the grease that a dose removes: more helps until every drop of grease is surrounded, and not after that */
export const removed = (ml: number): number => WATER_ALONE + (AT_BEST - WATER_ALONE) * Math.min(1, ml / ENOUGH);
/** towels are clean from this share of the grease */
export const CLEAN = 90;
export type Verdict = 'too little' | 'right' | 'too much';
export const verdict = (ml: number): Verdict => (removed(ml) < CLEAN ? 'too little' : ml > TOO_MUCH ? 'too much' : 'right');

/* ------------------------------------------------------------------ spin */

export const G = 10;
/** the radius of the drum in metres */
export const RADIUS = 0.25;
/** the speeds marked on the wheel, in revolutions a minute */
export const SPEEDS = [400, 800, 1200, 1400] as const;
export type Speed = (typeof SPEEDS)[number];
export const FASTEST = 1400;
/** the drum of the exhibit turns this many times slower than a real one, so that the eye can follow it */
export const SLOWER = 20;
/** angular speed in rad/s, and the acceleration towards the centre in m/s² */
export const omega = (rpm: number): number => (2 * Math.PI * rpm) / 60;
export const acceleration = (rpm: number): number => omega(rpm) ** 2 * RADIUS;
export const timesG = (rpm: number): number => acceleration(rpm) / G;

/** kilograms of dry towels, and of the water in them before the spin */
export const DRY = 5;
export const SOAKED = 10;
/** kilograms of water left after a spin at each speed (model values) */
export const LEFT: Record<Speed, number> = { 400: 5, 800: 3.5, 1200: 2.65, 1400: 2.5 };
export const CREASES: Record<Speed, { marks: number; text: string }> = { 400: { marks: 0, text: 'none' }, 800: { marks: 1, text: 'few' }, 1200: { marks: 2, text: 'some' }, 1400: { marks: 4, text: 'many' } };
/** the towels go on the line with less water than this */
export const GOAL = 3;
/** water left at any speed, on straight lines between the marked ones */
export function leftAt(rpm: number): number {
  const table: [number, number][] = [[0, SOAKED], ...SPEEDS.map((s): [number, number] => [s, LEFT[s]])];
  for (let i = 1; i < table.length; i++) {
    const [[x0, y0], [x1, y1]] = [table[i - 1], table[i]];
    if (rpm <= x1) return y0 + ((y1 - y0) * (rpm - x0)) / (x1 - x0);
  }
  return LEFT[FASTEST];
}

/* ------------------------------------------------------------------ energy */

/** megajoules to turn 1 kg of water to vapour */
export const LATENT = 2.26;
/** megajoules to dry off the water that is left */
export const drying = (kg: number): number => kg * LATENT;
/** the motor's power in the spin in watts, and its time in minutes (model values) */
export const SPIN = { power: 400, minutes: 10 };
export const spinEnergy = (SPIN.power * SPIN.minutes * 60) / 1e6;

/* ------------------------------------------------------------------ the station */

export const WASH_SECONDS = 5;

export class WasherModel {
  phase: 'pour' | 'wash' | 'spin' = 'pour';
  /** millilitres in the cup */
  dose = 0;
  /** how far the wash has gone, 0 to 1, and with how much detergent */
  wash = 0;
  used = 0;
  /** the dose of the last wash that is over */
  last: number | null = null;
  /** revolutions a minute: what the wheel asks for, and what the drum does */
  asked = 0;
  rpm = 0;
  /** kilograms of water in the towels */
  water = SOAKED;
  /** the fastest marked speed that this load has been through */
  top: Speed | 0 = 0;
  readonly measured = new Set<Speed>();
  solved = false;

  pour(ml: number): void {
    if (this.phase === 'pour') this.dose = Math.min(CUP, this.dose + Math.max(0, ml));
  }
  empty(): void {
    if (this.phase === 'pour') this.dose = 0;
  }
  start(): boolean {
    if (this.phase !== 'pour' || this.dose < 1) return false;
    this.phase = 'wash';
    this.used = this.dose;
    this.dose = 0;
    this.wash = 0;
    return true;
  }
  ask(rpm: number): void {
    if (this.phase === 'spin') this.asked = Math.min(FASTEST, Math.max(0, rpm));
  }
  /** Another load of the same washed towels, dripping wet. */
  load(): void {
    if (this.phase !== 'spin') return;
    this.asked = this.rpm = 0;
    this.water = SOAKED;
    this.top = 0;
  }
  /** Time goes by. Says what has just been finished, if anything. */
  tick(dt: number): 'washed' | 'measured' | null {
    if (this.phase === 'wash') {
      this.wash = Math.min(1, this.wash + dt / WASH_SECONDS);
      if (this.wash < 1) return null;
      this.last = this.used;
      this.phase = verdict(this.used) === 'right' ? 'spin' : 'pour';
      return 'washed';
    }
    if (this.phase !== 'spin') return null;
    this.rpm += (this.asked - this.rpm) * (1 - Math.exp(-dt * 2.6));
    if (Math.abs(this.asked - this.rpm) < 4) this.rpm = this.asked;
    // water that is out stays out
    const left = leftAt(this.rpm);
    if (left < this.water) this.water += (left - this.water) * (1 - Math.exp(-dt * 1.6));
    const mark = SPEEDS.find((s) => s === this.rpm);
    if (!mark || mark <= this.top || this.water > left + 0.03) return null;
    this.water = left;
    this.top = mark;
    this.measured.add(mark);
    if (this.measured.size >= 3 && this.best) this.solved = true;
    return 'measured';
  }
  /** Under the goal, and with no more creases than that takes. */
  get best(): boolean {
    return this.top !== 0 && this.top === SPEEDS.find((s) => LEFT[s] < GOAL);
  }
}
