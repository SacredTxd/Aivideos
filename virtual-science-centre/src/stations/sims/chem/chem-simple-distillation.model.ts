// Simple distillation of salt water: what has been set up, where the thermometer's bulb is, how the water runs in
// the condenser, and what boils off and is collected. No three.js here: chem-simple-distillation.ts reads the hands
// and moves the exhibit.
//
// MODEL: 10 g of salt in 100 cm³ (taken as 100 g) of water. Dissolved salt raises the boiling point: the rise is
// Kb × (moles of particles) ÷ (kilograms of water), with Kb = 0.512 °C kg/mol and two moles of ions from each mole
// of sodium chloride. Steam that has left the solution and reaches the side arm condenses on the bulb at 100 °C.
// Heating and boiling run many times faster than on a real bench.
import { DISTIL as D } from '../../data/chem/chem-simple-distillation';

export type Part = 'chips' | 'thermometer' | 'condenser' | 'receiver';
export type Place = 'mouth' | 'arm' | 'under' | 'gauze';
export type End = 'low' | 'high';
export type Hose = 'tap' | 'drain';
export type Step = 'chips' | 'thermometer' | 'condenser' | 'receiver' | 'hoses' | 'heat' | 'warm' | 'boil' | 'low' | 'done';
/** where the bulb is: in the liquid, between the liquid and the side arm, beside the side arm, or above it */
export type Bulb = 'liquid' | 'splash' | 'arm' | 'above';

/** The boiling point of a salt solution, in °C: grams of salt in grams of water. */
export const boilingPoint = (salt: number, water: number): number => 100 + (D.kb * 2 * (salt / D.molar) * 1000) / water;
/** Grams of salt per dm³ of water that is left. */
export const strength = (salt: number, water: number): number => salt / (water / 1000);

export class DistillationModel {
  readonly set = { chips: false, thermometer: false, condenser: false, receiver: false };
  /** height of the bulb above the bottom of the flask, as a share of the height of the side arm */
  bulb: number = D.stops[0];
  /** which end of the condenser each hose is on */
  readonly hose: Record<Hose, End | null> = { tap: null, drain: null };
  lit = false;
  /** cm³ of water in the flask and of distillate in the receiver */
  water: number = D.water;
  distilled = 0;
  /** cm³ collected while the thermometer showed the boiling point of the distillate */
  good = 0;
  /** temperature of the solution, and what the thermometer shows, in °C */
  liquid: number = D.room;
  reading: number = D.room;
  /** seconds since the burner was lit, and the readings taken since, one every `every` seconds */
  time = 0;
  readonly readings: number[] = [];
  readonly every = 0.25;
  solved = false;

  get step(): Step {
    if (this.solved) return 'done';
    if (this.water <= D.water - D.stop + 1e-6) return 'low';
    if (this.lit) return this.boiling ? 'boil' : 'warm';
    if (!this.set.chips) return 'chips';
    if (!this.set.thermometer) return 'thermometer';
    if (!this.set.condenser) return 'condenser';
    if (!this.set.receiver) return 'receiver';
    if (!this.cooled) return 'hoses';
    return 'heat';
  }

  get zone(): Bulb {
    // the liquid's surface sinks as it boils away
    if (this.bulb < D.surface * (0.55 + (0.45 * this.water) / D.water)) return 'liquid';
    if (this.bulb < 1 - D.near) return 'splash';
    return this.bulb <= 1 + D.near ? 'arm' : 'above';
  }

  get boils(): number {
    return boilingPoint(D.salt, this.water);
  }

  get boiling(): boolean {
    return this.lit && this.liquid >= this.boils - 0.2;
  }

  /** Both hoses are on, one at each end: the water runs. */
  get running(): boolean {
    return this.hose.tap !== null && this.hose.drain !== null;
  }

  /** The jacket is full of cold water: it comes in at the lower end. */
  get cooled(): boolean {
    return this.running && this.hose.tap === 'low';
  }

  /** What the thermometer would show if it were left there, in °C. */
  get settles(): number {
    if (this.zone === 'liquid') return this.liquid;
    if (!this.boiling) return D.room + (this.liquid - D.room) * D.air;
    if (this.zone === 'splash') return (100 + this.boils) / 2;
    return this.zone === 'arm' ? 100 : D.above;
  }

  /** Bring a part to a place. Null when it belongs there, or why it does not. */
  put(part: Part, place: Place): string | null {
    if (part === 'chips') {
      if (place !== 'mouth') return 'The boiling chips go into the flask, through its open mouth.';
      if (this.set.thermometer) return 'The stopper closes the flask. The chips have to go in first.';
    } else if (part === 'thermometer') {
      if (place === 'gauze' || place === 'arm') return 'The thermometer goes in at the top of the flask, through the stopper.';
      if (place === 'under') return 'Not here. It must measure the steam that leaves the flask, not the water that has been collected.';
      if (!this.set.chips) return 'Add the boiling chips first. Once the stopper is in, the flask is closed.';
    } else if (part === 'condenser') {
      if (place !== 'arm') return "The condenser fits onto the flask's side arm and slopes down from it.";
    } else if (place !== 'under') return "The flask stands under the lower end of the condenser, to catch the drops.";
    this.set[part] = true;
    return null;
  }

  /** Move the bulb: 0 is the bottom of the flask, 1 is level with the side arm. */
  setBulb(at: number): void {
    if (!this.set.thermometer) return;
    this.bulb = Math.min(D.stops[D.stops.length - 1], Math.max(D.stops[0], at));
  }

  /** One stop up or down: in the liquid, above it, beside the side arm, above the side arm. */
  shift(by: 1 | -1): boolean {
    if (!this.set.thermometer) return false;
    const list = by > 0 ? D.stops : [...D.stops].reverse();
    const to = list.find((s) => (s - this.bulb) * by > 0.01);
    if (to === undefined) return false;
    this.bulb = to;
    return true;
  }

  /** Push a hose onto one end of the condenser. A hose that is there already changes places with it. */
  connect(hose: Hose, end: End): string | null {
    if (!this.set.condenser) return 'Fit the condenser first. The hoses push onto its two side tubes.';
    if (this.lit) return 'Leave the cooling water alone while the flask is hot.';
    const other: Hose = hose === 'tap' ? 'drain' : 'tap';
    if (this.hose[other] === end) this.hose[other] = this.hose[hose] ?? (end === 'low' ? 'high' : 'low');
    this.hose[hose] = end;
    return null;
  }

  /** Both hoses at once: the tap's hose on this end, the other hose on the other end. */
  connectBoth(tapOn: End): string | null {
    const why = this.connect('tap', tapOn);
    if (why) return why;
    return this.connect('drain', tapOn === 'low' ? 'high' : 'low');
  }

  light(): string | null {
    if (this.lit) return null;
    if (!this.set.chips) return 'Add the boiling chips first. They help the liquid to boil smoothly.';
    if (!this.set.thermometer) return 'The flask is still open. The steam would escape at the top.';
    if (!this.set.condenser) return 'There is no condenser yet. The steam would escape into the laboratory.';
    if (!this.set.receiver) return 'There is nothing to catch the drops. Stand the conical flask under the condenser.';
    if (!this.running) return 'No water is running in the condenser. Connect the two hoses first.';
    if (!this.cooled) return 'The condenser is almost empty. The water has to go in at the lower end, so that the jacket fills.';
    if (this.step === 'low') return 'There is too little left in the flask. Fill it again first.';
    this.lit = true;
    this.time = 0;
    this.readings.length = 0;
    return null;
  }

  /** Start again with a fresh 100 cm³ of the same salt water. The apparatus stays as it is. */
  refill(): boolean {
    if (this.step !== 'low') return false;
    this.water = D.water;
    this.distilled = 0;
    this.good = 0;
    this.liquid = D.room;
    this.reading = D.room;
    this.time = 0;
    this.readings.length = 0;
    return true;
  }

  update(dt: number): void {
    if (this.lit) {
      this.time += dt;
      if (!this.boiling) this.liquid = Math.min(this.boils, this.liquid + D.warms * dt);
      else {
        const off = Math.min(D.boil * dt, this.water - (D.water - D.stop));
        this.water -= off;
        this.distilled += off;
        // the boiling point creeps up as the solution gets stronger, and the solution with it
        this.liquid = this.boils;
        if (this.zone === 'arm' && Math.abs(this.reading - 100) < 0.5) this.good += off;
        if (this.distilled >= D.goal && this.good >= D.steady) {
          this.solved = true;
          this.lit = false;
        } else if (this.distilled >= D.stop - 1e-6) this.lit = false;
      }
    } else this.liquid += (D.room - this.liquid) * (1 - Math.exp(-0.15 * dt));
    // once the goal is met the last reading stays on show
    if (!this.solved) this.reading += (this.settles - this.reading) * (1 - Math.exp(-D.quick * dt));
    if (this.lit) while (this.readings.length * this.every <= this.time) this.readings.push(this.reading);
  }

  get readingText(): string {
    return `${this.reading.toFixed(this.reading > 99 ? 1 : 0)} °C`;
  }
}
