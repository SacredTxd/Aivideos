// The gas over the cola as an ideal gas: pV = nRT. The cylinder stands for the space at the top of a bottle. Its volume
// is in cm³, the amount of CO₂ in mmol and the pressure in kPa, as those are the sizes that fit a bottle.
//
// CO₂ at 4 to 5 bar is close to ideal: its real pressure is about 2% lower.
import { rng } from '../../../core/math';

export const R = 8.31;
export const VOLUME = { full: 60, least: 30 } as const;
export const AMOUNT = { start: 2.5, step: 0.5, most: 5 } as const;
export const TEMP = { cold: 5, room: 20, hot: 60, asked: 50 } as const;
export const MAX = 500;
/** kg/mol */
const MOLAR = 0.044;

export const kelvin = (celsius: number): number => celsius + 273;
/** kPa, from mmol, cm³ and °C */
export const pressure = (n: number, v: number, t: number): number => ((n / 1000) * R * kelvin(t)) / (v / 1e6) / 1000;
/** the root mean square speed of CO₂ molecules, m/s */
export const speed = (t: number): number => Math.sqrt((3 * R * kelvin(t)) / MOLAR);

/** how many are drawn for each mmol */
export const DRAWN = 10;
export interface Speck {
  /** from 0 to 1 across the box, and up it */
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export class BottleModel {
  n: number = AMOUNT.start;
  v: number = VOLUME.full;
  t: number = TEMP.room;
  /** what the student has seen: the gas pressed together, more of it, and warmer */
  readonly seen = { pressed: false, pumped: false, warmed: false };
  readonly specks: Speck[] = [];
  /** marks where a molecule has just hit a wall: place and age */
  readonly hits: { x: number; y: number; age: number }[] = [];
  private readonly rnd = rng(9);

  constructor() {
    this.fill();
  }
  get p(): number {
    return pressure(this.n, this.v, this.t);
  }
  setV(v: number): void {
    this.v = Math.min(VOLUME.full, Math.max(VOLUME.least, v));
    this.look();
  }
  setT(t: number): void {
    this.t = Math.min(TEMP.hot, Math.max(TEMP.cold, t));
    this.look();
  }
  get canPump(): boolean {
    return this.n < AMOUNT.most - 1e-6;
  }
  pump(): boolean {
    if (!this.canPump) return false;
    this.n += AMOUNT.step;
    this.fill();
    this.look();
    return true;
  }
  private fill(): void {
    while (this.specks.length < Math.round(this.n * DRAWN)) {
      const a = this.rnd() * Math.PI * 2;
      // the new ones come in at the left, where the pipe is
      this.specks.push({ x: this.specks.length < AMOUNT.start * DRAWN ? this.rnd() : 0.02, y: this.rnd(), vx: Math.cos(a), vy: Math.sin(a) });
    }
  }
  private look(): void {
    if (this.v <= VOLUME.least + 0.5) this.seen.pressed = true;
    if (!this.canPump) this.seen.pumped = true;
    if (this.t >= TEMP.asked - 0.5) this.seen.warmed = true;
  }
  /** the box is `v / full` as long as it can be, and a third as high as that; the pace goes with the square root of the temperature in kelvin */
  update(dt: number): void {
    const pace = 0.42 * Math.sqrt(kelvin(this.t) / kelvin(TEMP.room));
    const long = this.v / VOLUME.full;
    for (const s of this.specks) {
      s.x += (s.vx * pace * dt) / long;
      s.y += s.vy * pace * dt * 2.4;
      for (const k of ['x', 'y'] as const)
        if (s[k] < 0 || s[k] > 1) {
          s[k] = s[k] < 0 ? -s[k] : 2 - s[k];
          s[k] = Math.min(1, Math.max(0, s[k]));
          if (k === 'x') s.vx = -s.vx;
          else s.vy = -s.vy;
          this.hits.push({ x: s.x, y: s.y, age: 0 });
        }
    }
    for (const h of this.hits) h.age += dt;
    while (this.hits.length && this.hits[0].age > 0.25) this.hits.shift();
  }
  get solved(): boolean {
    return this.seen.pressed && this.seen.pumped && this.seen.warmed;
  }
}
