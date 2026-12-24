// Gas exchange in one alveolus. Pure: no three.js, so the unit tests can work it.
//
// A model with two well-mixed parts, the air in the alveolus and the blood in the capillary over it. Each gas has a
// level in each part, in kPa. Three things change the levels:
//   breathing   mixes in air that has just been breathed in (GAS.breathedIn)
//   blood flow  replaces the blood by blood that arrives from the body (GAS.arriving)
//   diffusion   moves each gas from the higher level to the lower one, faster the bigger the difference
// The speeds are the model's own (a real breath hold lasts far longer). They are chosen so that with steady breathing
// and flow the air settles at the usual 13.3 kPa of oxygen and 5.3 kPa of carbon dioxide (GAS.alveolus), and the
// blood half way between the arriving blood and the air. Carbon dioxide needs a far smaller difference
// than oxygen, as in real lungs, and 0.8 of it moves for each 1 of oxygen, the usual ratio at rest.
import { GAS } from '../../data/body/body-air-sacs';

const { breathedIn: IN, alveolus: AIR, arriving: BLOOD } = GAS;

/** diffusion and blood flow for oxygen, per second */
const OXYGEN = 1.3;
/** oxygen passing into the blood with steady breathing and flow, in kPa of the alveolus a second */
export const USUAL = (OXYGEN * (AIR.oxygen - BLOOD.oxygen)) / 2;
/** how fast breathing renews the air, per second */
const VENTILATION = USUAL / (IN.oxygen - AIR.oxygen);
/** carbon dioxide leaving the blood in the steady state */
export const USUAL_CO2 = VENTILATION * (AIR.carbonDioxide - IN.carbonDioxide);
const CARBON = (2 * USUAL_CO2) / (BLOOD.carbonDioxide - AIR.carbonDioxide);

/** A pump that is kept going by hand: turning or pulling winds it up, and it runs down by itself. */
export class Pump {
  /** how far it is wound up: 1 and more is full speed */
  charge = 0;
  /** kept going by a button */
  auto = false;
  static readonly MAX = 2.4;
  /** how much of its run is lost in a second */
  static readonly DOWN = 0.3;
  get speed(): number {
    return Math.min(1, this.charge);
  }
  wind(by: number): void {
    this.charge = Math.min(Pump.MAX, this.charge + Math.max(0, by));
  }
  update(dt: number, braked = false): void {
    if (this.auto) this.charge = Math.min(Pump.MAX, this.charge + dt * 3);
    else this.charge = Math.max(0, this.charge - dt * (braked ? 3 : Pump.DOWN));
  }
}

/** seconds of full exchange that the third task asks for */
export const STEADY = 3;
/** the part of the usual exchange below which it counts as stopped, and above which it counts as going well */
export const STOPPED = 0.12;
export const GOING = 0.8;

export type Task = 'oxygen' | 'carbon' | 'both' | 'no-blood' | 'no-breath' | 'done';
const TASKS: Task[] = ['oxygen', 'carbon', 'both', 'no-blood', 'no-breath', 'done'];

export class AlveolusModel {
  readonly air = { oxygen: AIR.oxygen as number, carbonDioxide: AIR.carbonDioxide as number };
  readonly blood = { oxygen: (AIR.oxygen + BLOOD.oxygen) / 2, carbonDioxide: (AIR.carbonDioxide + BLOOD.carbonDioxide) / 2 };
  readonly flow = new Pump();
  readonly breath = new Pump();
  /** the wheel is being held still, or the breath is being held: that pump then stops at once */
  braked = false;
  holding = false;
  private step = 0;
  /** seconds of full exchange so far */
  steady = 0;

  get task(): Task {
    return TASKS[this.step];
  }
  /** how many of the five tasks are finished */
  get finished(): number {
    return this.step;
  }
  get solved(): boolean {
    return this.task === 'done';
  }

  /** net movement by diffusion, in kPa of the alveolus a second: oxygen into the blood, carbon dioxide into the air */
  get oxygenFlux(): number {
    return OXYGEN * (this.air.oxygen - this.blood.oxygen);
  }
  get carbonFlux(): number {
    return CARBON * (this.blood.carbonDioxide - this.air.carbonDioxide);
  }
  /** oxygen passing into the blood, as a part of the usual rate at rest */
  get rate(): number {
    return this.oxygenFlux / USUAL;
  }
  get carbonRate(): number {
    return this.carbonFlux / USUAL_CO2;
  }

  /** both exchanges have come to a stop */
  get still(): boolean {
    return Math.max(this.rate, this.carbonRate) < STOPPED;
  }

  /** a molecule was carried across by hand */
  carried(gas: 'oxygen' | 'carbon'): boolean {
    if (this.task !== gas) return false;
    this.step++;
    return true;
  }

  update(dt: number): void {
    // the pumps are locked until both molecules have been carried across: until then the lung works by itself
    const free = this.step >= 2;
    if (free) {
      this.flow.update(dt, this.braked);
      this.breath.update(dt, this.holding);
    }
    const q = free ? this.flow.speed : 1;
    const v = free ? this.breath.speed : 1;
    const parts = Math.max(1, Math.ceil(dt / 0.02));
    const h = dt / parts;
    for (let i = 0; i < parts; i++) {
      const [o, c] = [this.oxygenFlux, this.carbonFlux];
      this.air.oxygen += h * (VENTILATION * v * (IN.oxygen - this.air.oxygen) - o);
      this.blood.oxygen += h * (o - OXYGEN * q * (this.blood.oxygen - BLOOD.oxygen));
      this.air.carbonDioxide += h * (c - VENTILATION * v * (this.air.carbonDioxide - IN.carbonDioxide));
      this.blood.carbonDioxide += h * (CARBON * q * (BLOOD.carbonDioxide - this.blood.carbonDioxide) - c);
    }
    if (this.task === 'both') {
      if (this.rate >= GOING && q > 0.5 && v > 0.5) this.steady += dt;
      if (this.steady >= STEADY) this.step++;
    } else if (this.task === 'no-blood') {
      if (q < 0.05 && v > 0.3 && this.still) this.step++;
    } else if (this.task === 'no-breath') {
      if (v < 0.05 && q > 0.3 && this.still) this.step++;
    }
  }
}

export const kPa = (x: number): string => `${x.toFixed(1)} kPa`;
