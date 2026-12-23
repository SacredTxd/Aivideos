// Fractional distillation of ethanol and water: what has been set up, how hard the burner heats, how far the vapour
// climbs the column, what the thermometer at the top shows, and what each flask collects. No three.js here:
// chem-fractional-distillation.ts reads the hands and moves the exhibit.
//
// MODEL: 40 cm³ of ethanol and 60 cm³ of water, taken to boil over one after the other. The heat is the gas times
// what the air hole makes of it. Too little heat and all the vapour condenses in the column. In a middle range only
// ethanol reaches the top, at 78 °C. Above that range a share of water comes over as well, and the temperature at
// the top rises in step with that share, from 78 °C (ethanol) to 100 °C (water). "Ethanol" here stands for the best
// that distillation can give, which in real life is about 95% ethanol. Rates are model values and speeded up.
import { FRACTIONS as F } from '../../data/chem/chem-fractional-distillation';

export type Part = 'column' | 'thermometer' | 'condenser';
export type Place = 'rim' | 'head' | 'arm' | 'under';
export type Step = 'column' | 'thermometer' | 'condenser' | 'light' | 'warm' | 'ethanol' | 'change' | 'water' | 'spoiled' | 'done';
export interface Collected {
  ethanol: number;
  water: number;
}

const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
const total = (c: Collected): number => c.ethanol + c.water;

/** How hard the flame heats, 0 to 1. With the air hole shut the flame is yellow and cooler. */
export const heatOf = (gas: number, air: number): number => clamp(gas) * (F.heat.yellow + (1 - F.heat.yellow) * clamp(air));
/** The share of water in what reaches the top while there is plenty of ethanol: none until it is heated too hard. */
export const carried = (heat: number): number => clamp((heat - F.heat.high) / (1 - F.heat.high)) * F.heat.carry;
/** The temperature at the top for a share of water in the vapour, in °C. */
export const topAt = (water: number): number => F.ethanolBoils + (F.waterBoils - F.ethanolBoils) * clamp(water);

export class FractionsModel {
  readonly set = { column: false, thermometer: false, condenser: false };
  /** gas tap and air hole, 0 (shut) to 1 (open) */
  gas = 0;
  air = 0;
  /** what is left in the round flask, in cm³ */
  readonly left: Collected = { ethanol: F.ethanol, water: F.water };
  /** what the two receivers hold, and which stands under the condenser */
  readonly flasks: [Collected, Collected] = [{ ethanol: 0, water: 0 }, { ethanol: 0, water: 0 }];
  under: 0 | 1 = 0;
  /** temperature of the liquid in the round flask, and at the top of the column, in °C */
  liquid: number = F.room;
  top: number = F.room;
  /** how far up the column the vapour has climbed, 0 to 1 */
  front = 0;
  /** cm³ that come over each second */
  rate = 0;
  time = 0;
  readonly readings: number[] = [];
  readonly every = 0.4;
  solved = false;
  /** cm³ collected in the second flask while the thermometer stood at 100 °C */
  flat = 0;

  get lit(): boolean {
    return this.gas > 0.02;
  }

  get heat(): number {
    return this.lit ? heatOf(this.gas, this.air) : 0;
  }

  get boiling(): boolean {
    return this.lit && this.liquid >= F.flaskBoils - 0.01;
  }

  /** Too much water has come over into the first flask. */
  get spoiled(): boolean {
    return this.flasks[0].water > F.spoils;
  }

  get step(): Step {
    if (this.solved) return 'done';
    if (this.spoiled) return 'spoiled';
    if (!this.set.column) return 'column';
    if (!this.set.thermometer) return 'thermometer';
    if (!this.set.condenser) return 'condenser';
    if (this.under === 1) return 'water';
    if (this.left.ethanol < F.nearly && this.top > F.ethanolBoils + 1.5) return 'change';
    if (total(this.flasks[0]) > 0.5) return 'ethanol';
    return this.lit ? 'warm' : 'light';
  }

  /** Bring a part to a place. Null when it belongs there, or why it does not. */
  put(part: Part, place: Place): string | null {
    if (part === 'column') {
      if (place !== 'rim') return 'The column stands on the neck of the round flask.';
    } else if (part === 'thermometer') {
      if (place === 'rim') return 'Not into the flask. It has to measure the vapour at the top of the column.';
      if (place !== 'head') return 'The thermometer goes in at the top of the column.';
      if (!this.set.column) return 'Put the column on the flask first.';
    } else {
      if (place !== 'arm') return 'The condenser fits onto the side arm at the top of the column.';
      if (!this.set.column) return 'Put the column on the flask first.';
    }
    this.set[part] = true;
    return null;
  }

  /** Turn the gas tap. It can be lit only when everything is in place, with the air hole shut. */
  setGas(to: number): string | null {
    const want = clamp(to);
    if (this.solved || this.spoiled) return null;
    if (!this.lit && want > 0.02) {
      if (!this.set.column) return 'The round flask is open. The vapour would escape at the top.';
      if (!this.set.thermometer) return 'The column is open at the top. Put the thermometer in first.';
      if (!this.set.condenser) return 'There is no condenser yet. Ethanol vapour catches fire easily, so it must not escape.';
      if (this.air > 0.3) return 'Shut the air hole before you light the burner.';
    }
    this.gas = want < 0.03 ? 0 : want;
    return null;
  }

  /** Turn the collar of the air hole. */
  setAir(to: number): void {
    if (!this.solved && !this.spoiled) this.air = clamp(to);
  }

  /** Put the second flask under the condenser. */
  change(): string | null {
    if (this.under === 1) return 'The second flask is already in place.';
    if (this.step !== 'change') {
      if (total(this.flasks[0]) < 0.5) return 'The first flask is still empty.';
      return 'Not yet. There is still ethanol to come: collect it in the first flask.';
    }
    this.under = 1;
    return null;
  }

  /** Pour everything back into the round flask and start again with the same apparatus. */
  again(): boolean {
    if (!this.spoiled || this.solved) return false;
    this.left.ethanol = F.ethanol;
    this.left.water = F.water;
    for (const c of this.flasks) c.ethanol = c.water = 0;
    this.under = 0;
    this.gas = 0;
    this.air = 0;
    this.liquid = F.room;
    this.top = F.room;
    this.front = 0;
    this.rate = 0;
    this.time = 0;
    this.readings.length = 0;
    this.flat = 0;
    return true;
  }

  /** The share of water in the vapour at the top: what is carried over, and all of it once the ethanol is gone. */
  get waterShare(): number {
    const gone = 1 - clamp(this.left.ethanol / F.tail);
    return 1 - (1 - (this.under === 0 ? carried(this.heat) : 0)) * (1 - gone);
  }

  update(dt: number): void {
    if (this.solved) return;
    const h = this.heat;
    if (this.lit) {
      this.time += dt;
      if (this.liquid < F.flaskBoils) this.liquid = Math.min(F.flaskBoils, this.liquid + F.warms * h * dt);
    } else this.liquid += (F.room - this.liquid) * (1 - Math.exp(-0.08 * dt));
    // the vapour climbs the column while there is heat to spare, and sinks back when there is not
    const spare = this.boiling ? h - F.heat.low : -F.heat.low;
    this.front = clamp(this.front + (spare > 0 ? 0.12 + spare * 0.8 : -0.25) * dt);
    const reached = this.front >= 1 && spare > 0;
    this.rate = 0;
    const share = this.waterShare;
    if (reached && !this.spoiled) {
      const slow = F.lull + (1 - F.lull) * clamp(this.left.ethanol / F.tail);
      this.rate = F.rate * spare * slow;
      const into = this.flasks[this.under];
      const e = Math.min(this.left.ethanol, this.rate * (1 - share) * dt);
      const w = Math.min(this.left.water, this.rate * share * dt);
      this.left.ethanol -= e;
      this.left.water -= w;
      into.ethanol += e;
      into.water += w;
      if (this.under === 1 && this.top > 98.5) this.flat += e + w;
      if (this.spoiled) this.gas = 0;
      if (total(into) >= F.second && this.flat >= F.flat) {
        this.solved = true;
        this.gas = 0;
      }
    }
    const goal = reached ? topAt(share) : F.room + (F.lag - F.room) * this.front ** 2;
    this.top += (goal - this.top) * (1 - Math.exp(-F.quick * dt));
    if (this.lit) while (this.readings.length * this.every <= this.time) this.readings.push(this.top);
  }

  get topText(): string {
    return `${this.top.toFixed(0)} °C`;
  }

  /** What a flask holds: its volume in cm³, and which part of it is ethanol and which is water, in %. */
  share(i: 0 | 1): { volume: number; ethanol: number; water: number } {
    const c = this.flasks[i];
    const v = total(c) || 1;
    return { volume: total(c), ethanol: (100 * c.ethanol) / v, water: (100 * c.water) / v };
  }

  /** The same in words. */
  flaskText(i: 0 | 1): string {
    const s = this.share(i);
    if (s.volume < 0.5) return 'empty';
    return `${s.volume.toFixed(0)} cm³, ${s.water.toFixed(0)}% of it water`;
  }

  get flameText(): string {
    if (!this.lit) return 'out';
    if (this.air < 0.5) return 'yellow flame';
    return this.heat < F.heat.low ? 'flame too low' : this.heat > F.heat.high ? 'strong flame' : 'gentle flame';
  }
}
