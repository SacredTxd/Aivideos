// The numbers of the vent station: how dense water is at a temperature, the convection current that a
// difference in density drives round the tank, and the specks of dye that the current carries. No three.js
// here, so the unit test can work every figure and follow the dye round.
//
// What is true to life: the densities (table values for fresh water), which end of the tank the water rises
// at, and the way the current goes round. What is for show: its speed. The loop is drawn so that the dye goes
// round in well under a minute; in a real tank of this size it would take a few minutes.
import { rng } from '../../../core/math';
import { VENT } from '../../data/ocean/ocean-vent';

const W = VENT.width;
const H = VENT.height;

/** Density of fresh water at a temperature in °C, in kg/m³: read off the table, in straight lines between its points. */
export function densityAt(temperature: number): number {
  const table = VENT.density;
  if (temperature <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [t0, d0] = table[i - 1];
    const [t1, d1] = table[i];
    if (temperature <= t1) return d0 + ((temperature - t0) / (t1 - t0)) * (d1 - d0);
  }
  return table[table.length - 1][1];
}

/** The volume a mass of water takes up at a temperature, in cm³: volume = mass ÷ density. Mass in kg. */
export const volumeOf = (mass: number, temperature: number): number => (mass / densityAt(temperature)) * 1e6;

/** How much less dense water at a temperature is than the cold water of the tank, as a fraction of the cold water's density. */
export const lessDense = (temperature: number): number => (densityAt(VENT.cold) - densityAt(temperature)) / densityAt(VENT.cold);

/** the current at the dial's hottest setting, as the strength of its stream function, in m²/s (for show) */
const STRONGEST = 0.04;
/** how much narrower the rising water is than the sinking water: 0 would make the loop the same at both ends */
const SKEW = 0.6;

/** How strongly the water goes round when the water above the vent is at a temperature. No difference in density, no current. */
export function strengthAt(hot: number): number {
  const drive = lessDense(hot);
  return drive <= 0 ? 0 : STRONGEST * Math.sqrt(drive / lessDense(VENT.hottest));
}

const xi = (t: number): number => t + SKEW * t * (1 - t);
const dxi = (t: number): number => (1 + SKEW * (1 - 2 * t)) / W;

/**
 * The velocity of the water at a point of the tank, in m/s: x from the vent's end, y up from the floor. One
 * loop: up at the vent's end, along the top away from it, down at the far end and back along the bottom.
 * It comes from a stream function, so no water is made or lost anywhere.
 */
export function flow(x: number, y: number, strength: number, out: { u: number; v: number }): { u: number; v: number } {
  const t = x / W;
  const a = Math.PI * xi(t);
  const b = (Math.PI * y) / H;
  out.u = -strength * Math.sin(a) * (Math.PI / H) * Math.cos(b);
  out.v = strength * Math.PI * dxi(t) * Math.cos(a) * Math.sin(b);
  return out;
}

/** how far the dye has been seen to go: 1 up above the vent, 2 along the top, 3 down at the cold end, 4 back along the bottom */
export type Leg = 0 | 1 | 2 | 3 | 4;

const TICK = 1 / 60;
/** how fast dye spreads by itself, in m²/s: much faster than in life, so that it shows within seconds */
const SPREAD = 4e-5;
const JIGGLE = Math.sqrt(2 * SPREAD * TICK) * Math.sqrt(12);
const EDGE = 0.004;

export class VentModel {
  /** what the heater dial is set to, in °C: `cold` is off */
  setting: number = VENT.cold;
  /** temperature of the water above the vent, in °C */
  hot: number = VENT.cold;
  /** where on the floor of the tank the crystal lies, in metres from the vent's end; null when there is none */
  crystal: number | null = null;
  /** the specks of dye: the first `count` are in use */
  readonly x = new Float32Array(VENT.specks);
  readonly y = new Float32Array(VENT.specks);
  count = 0;
  /** how far round the tank the dye has been seen to go */
  legs: Leg = 0;
  /** seconds for which dye has been watched in still water */
  stillSeen = 0;
  private stage = new Uint8Array(VENT.specks);
  private next = 0;
  private owed = 0;
  private crystalAge = 0;
  private spare = 0;
  private rand = rng(12);
  private f = { u: 0, v: 0 };

  /** true while the water above the vent is as cold as the rest: nothing drives a current */
  get still(): boolean {
    return this.hot - VENT.cold < VENT.stillWithin;
  }
  get stillDone(): boolean {
    return this.stillSeen >= VENT.still;
  }
  get solved(): boolean {
    return this.stillDone && this.legs >= 4;
  }
  /** 0 no dye yet, 1 watching the dye in still water, 2 following it round, 3 done */
  get step(): number {
    if (this.solved) return 3;
    if (this.count === 0) return 0;
    return this.stillDone ? 2 : 1;
  }
  /** the stream function's strength just now */
  get strength(): number {
    return strengthAt(this.hot);
  }

  /** Turn the heater dial: to a whole step between off and the hottest setting. */
  setHeat(temperature: number): void {
    const stepped = Math.round(temperature / VENT.step) * VENT.step;
    this.setting = Math.min(VENT.hottest, Math.max(VENT.cold, stepped));
  }

  /** Drop a crystal in: it sinks to the floor of the tank, `x` metres from the vent's end. */
  drop(x: number): void {
    this.crystal = Math.min(W - 0.04, Math.max(0.04, x));
    this.crystalAge = 0;
  }

  update(dt: number): void {
    this.spare += Math.min(dt, 0.25);
    while (this.spare >= TICK) {
      this.spare -= TICK;
      this.tick();
    }
  }

  private tick(): void {
    // the water above the vent warms towards the dial's temperature, and cools again when the heater is off
    this.hot += (this.setting - this.hot) * (1 - Math.exp(-TICK / VENT.warmUp));
    if (Math.abs(this.setting - this.hot) < 0.02) this.hot = this.setting;
    // the crystal gives off dye
    if (this.crystal !== null) {
      this.crystalAge += TICK;
      this.owed += VENT.rate * TICK;
      while (this.owed >= 1) {
        this.owed -= 1;
        const i = this.next;
        this.next = (this.next + 1) % VENT.specks;
        this.count = Math.min(VENT.specks, this.count + 1);
        this.x[i] = Math.min(W - EDGE, Math.max(EDGE, this.crystal + (this.rand() - 0.5) * 0.03));
        this.y[i] = 0.012 + this.rand() * 0.02;
        this.stage[i] = 0;
      }
      if (this.crystalAge >= VENT.crystalLasts) this.crystal = null;
    }
    if (this.count > 0 && this.still) this.stillSeen += TICK;
    // the current carries each speck (a step to the middle, then the whole step), and the dye spreads a little
    const s = this.strength;
    const f = this.f;
    let legs: number = this.legs;
    for (let i = 0; i < this.count; i++) {
      let x = this.x[i];
      let y = this.y[i];
      if (s > 0) {
        flow(x, y, s, f);
        flow(x + f.u * TICK * 0.5, y + f.v * TICK * 0.5, s, f);
        x += f.u * TICK;
        y += f.v * TICK;
      }
      x += (this.rand() - 0.5) * JIGGLE;
      y += (this.rand() - 0.5) * JIGGLE;
      // the glass and the surface send it back
      if (x < EDGE) x = 2 * EDGE - x;
      else if (x > W - EDGE) x = 2 * (W - EDGE) - x;
      if (y < EDGE) y = 2 * EDGE - y;
      else if (y > H - EDGE) y = 2 * (H - EDGE) - y;
      this.x[i] = x;
      this.y[i] = y;
      const fx = x / W;
      const fy = y / H;
      const st = this.stage[i];
      if (st === 0 && fx < 0.3 && fy > 0.5) this.stage[i] = 1;
      else if (st === 1 && fx > 0.5 && fy > 0.6) this.stage[i] = 2;
      else if (st === 2 && fx > 0.6 && fy < 0.4) this.stage[i] = 3;
      else if (st === 3 && fx < 0.45 && fy < 0.3) this.stage[i] = 4;
      if (this.stage[i] > legs) legs = this.stage[i];
    }
    this.legs = legs as Leg;
  }
}
