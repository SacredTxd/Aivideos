// The herb counter, without its looks: the steelyard, the pot of water on the charcoal, and the strainer.
//
// The steelyard: the beam turns about its cord. The pan hangs 5.0 cm to the left of the cord and the brass
// weight slides along the right side. The beam's own weight balances the empty pan, so only the herbs and the
// brass weight have moments that matter. Both are weights, m × g, in the same place, so g cancels and the
// moments are compared here in g cm.
//
// The pot: the charcoal gives the water a power that depends on how it is fanned. Below 100 °C all of it warms
// the water (ΔE = mcΔθ); at 100 °C all of it turns water into steam (ΔE = mL). What the pot, the herbs and the air
// take in is left out, and the station says so. The clock runs faster than life, and the readout says so too.
import { HERBS } from '../../data/tcm/tcm-herbs';

export type HerbId = (typeof HERBS.slip)[number]['id'];

/** The moment of the herbs about the cord, in g cm: anticlockwise as the student sees it, for the pan is on the left. */
export const herbMoment = (grams: number): number => grams * HERBS.panArm;
/** The moment of the brass weight about the cord, in g cm: clockwise. */
export const weightMoment = (cm: number): number => HERBS.weight * cm;
/** The mass in the pan that the brass weight balances from this far out, in g. */
export const balancedMass = (cm: number): number => weightMoment(cm) / HERBS.panArm;
/** How far out the brass weight must hang to balance this mass, in cm. */
export const armFor = (grams: number): number => herbMoment(grams) / HERBS.weight;
/** A moment in N cm, from a mass in g and a distance in cm, with g = 10 N/kg. */
export const momentInNcm = (grams: number, cm: number): number => (grams / 1000) * 10 * cm;

/** Energy to warm `mass` kg of water from one temperature to another, in J: ΔE = mcΔθ. */
export const energyToWarm = (mass: number, from: number, to: number): number => mass * HERBS.cWater * (to - from);
/** Mass of steam that `energy` joules make out of boiling water, in kg: m = ΔE ÷ L. */
export const steamFrom = (energy: number): number => energy / HERBS.latent;

/** radians of tilt for each g cm that the two moments differ by, and the most the beam can tilt */
const TILT = 0.0088;
export const MAX_TILT = 0.24;

/** The swing of the beam: it hurries to where the moments send it, swings past, and settles. */
export class Beam {
  /** radians: positive with the pan's side down */
  tilt = 0;
  private speed = 0;

  step(dt: number, net: number, still = false): void {
    const want = Math.max(-MAX_TILT, Math.min(MAX_TILT, net * TILT));
    if (still) {
      this.tilt = want;
      this.speed = 0;
      return;
    }
    const n = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.speed += ((want - this.tilt) * 70 - this.speed * 4.4) * h;
      this.tilt += this.speed * h;
      // it knocks against its stop
      if (Math.abs(this.tilt) > MAX_TILT * 1.08) {
        this.tilt = Math.sign(this.tilt) * MAX_TILT * 1.08;
        this.speed *= -0.25;
      }
    }
  }

  get resting(): boolean {
    return Math.abs(this.speed) < 0.03;
  }
}

export type Stage = 'weigh' | 'load' | 'heat' | 'boil' | 'simmer' | 'strain' | 'done';

/** how quickly the herbs give up their colour: the share of what is left that comes out in a minute at 100 °C */
const EXTRACT = 0.1;
/** the pot must not boil dry: with less water than this, in kg, the stove's door is shut until more is poured in */
const LOW = 0.12;

export class HerbModel {
  /* ---- weighing ---- */
  /** which line of the slip is being weighed: 0, 1, or 2 when both are done */
  line = 0;
  /** where the brass weight hangs, in cm from the cord */
  arm = 0;
  /** pinches in the pan */
  pinches = 0;
  /** true while the pan is off its hook */
  panOff = false;

  /* ---- the pot ---- */
  herbsIn = false;
  /** water in the pot, in kg, and its temperature in °C */
  water = 0;
  temperature: number = HERBS.start;
  /** how brightly the charcoal glows, 0 to 1 */
  glow = 0;
  /** energy given to the water up to 100 °C, then at 100 °C, in J */
  warmed = 0;
  boiled = 0;
  /** the part of `boiled` that was given while the fire was fanned hard */
  proof = 0;
  /** minutes of gentle simmering */
  minutes = 0;
  /** the share of the colour that has come out of the herbs, 0 to 1 */
  colour = 0;
  /** seconds of the experiment's own clock since the water went in */
  clock = 0;
  /** the stove's door has been shut because the pot was nearly dry */
  shut = false;

  /* ---- straining: how much of the pot has gone through, 0 to 1 ---- */
  strained = 0;

  get stage(): Stage {
    if (this.line < HERBS.slip.length) return 'weigh';
    if (!this.herbsIn || this.water <= 0) return 'load';
    if (this.strained >= 1) return 'done';
    if (this.minutes >= HERBS.simmer) return 'strain';
    if (this.temperature < HERBS.boil) return 'heat';
    return this.proof < HERBS.proof ? 'boil' : 'simmer';
  }
  get solved(): boolean {
    return this.stage === 'done';
  }

  /* ---------------- the steelyard ---------------- */
  get asked(): (typeof HERBS.slip)[number] | null {
    return HERBS.slip[this.line] ?? null;
  }
  /** grams of herbs in the pan */
  get grams(): number {
    return this.pinches * HERBS.pinch;
  }
  /** anticlockwise less clockwise moment, in g cm: positive when the pan's side goes down */
  get net(): number {
    // off its hook, the pan no longer balances the beam: the other side drops to its stop
    if (this.panOff) return -60;
    return herbMoment(this.grams) - weightMoment(this.arm);
  }
  get level(): boolean {
    return Math.abs(this.net) < 0.5;
  }
  /** level, with what the slip asks for */
  get right(): boolean {
    return this.stage === 'weigh' && !this.panOff && this.level && this.grams === this.asked?.grams;
  }
  /** Slide the brass weight, in cm from the cord. */
  slide(cm: number): void {
    this.arm = Math.max(0, Math.min(HERBS.maxArm, cm));
  }
  /** Let go of the weight: its thread drops into the nearest notch. */
  settle(): void {
    this.slide(Math.round(this.arm / HERBS.notch) * HERBS.notch);
  }
  addPinch(): boolean {
    if (this.stage !== 'weigh' || this.panOff || this.pinches >= HERBS.maxPinches) return false;
    this.pinches++;
    return true;
  }
  putBack(): boolean {
    if (this.stage !== 'weigh' || this.panOff || this.pinches <= 0) return false;
    this.pinches--;
    return true;
  }
  /** Tip the pan onto the paper: only what the slip asks for goes there. */
  tip(): boolean {
    if (this.stage !== 'weigh' || this.grams !== this.asked?.grams) return false;
    this.pinches = 0;
    this.line++;
    return true;
  }

  /* ---------------- the pot ---------------- */
  addHerbs(): boolean {
    if (this.stage !== 'load' || this.herbsIn) return false;
    this.herbsIn = true;
    return true;
  }
  get wantsWater(): boolean {
    return (this.stage === 'load' && this.water <= 0) || this.shut;
  }
  /** Pour from the jug until there is 0.50 kg in the pot. What is there already is cooled by what joins it. */
  pour(): boolean {
    if (!this.wantsWater) return false;
    const more = HERBS.water - this.water;
    this.temperature = (this.water * this.temperature + more * HERBS.start) / HERBS.water;
    this.water = HERBS.water;
    this.shut = false;
    return true;
  }
  /** Power from the charcoal to the water, in W. */
  get power(): number {
    if (this.shut) return 0;
    return HERBS.gentle + (HERBS.fierce - HERBS.gentle) * this.glow;
  }
  get boiling(): boolean {
    return this.water > 0 && this.temperature >= HERBS.boil;
  }
  /** a fire this low only simmers the pot */
  get gentle(): boolean {
    return this.glow < 0.22;
  }
  /** how many times faster than life the clock is running */
  get pace(): number {
    return this.stage === 'simmer' && this.gentle && !this.shut ? HERBS.faster : HERBS.fast;
  }
  /** kilograms of steam made so far */
  get steam(): number {
    return steamFrom(this.boiled);
  }

  /** Run the fire and the pot for `dt` real seconds, with the fan moving air at `air` (0 to 1). */
  step(dt: number, air = 0): void {
    const stage = this.stage;
    const lit = stage === 'heat' || stage === 'boil' || stage === 'simmer';
    const want = lit && !this.shut ? Math.max(0, Math.min(1, air)) : 0;
    this.glow += (want - this.glow) * (1 - Math.exp(-dt / (want > this.glow ? 0.7 : 1.5)));
    if (!lit || dt <= 0) return;
    const seconds = dt * this.pace;
    const hard = this.glow > 0.5;
    const steady = this.pace === HERBS.faster;
    this.clock += seconds;
    let energy = this.power * seconds;
    if (this.temperature < HERBS.boil) {
      const need = energyToWarm(this.water, this.temperature, HERBS.boil);
      const used = Math.min(energy, need);
      this.warmed += used;
      this.temperature = used >= need ? HERBS.boil : this.temperature + used / (this.water * HERBS.cWater);
      energy -= used;
    }
    if (this.temperature >= HERBS.boil && energy > 0) {
      this.boiled += energy;
      if (hard) this.proof = Math.min(HERBS.proof, this.proof + energy);
      this.water -= steamFrom(energy);
      if (steady) this.minutes = Math.min(HERBS.simmer, this.minutes + seconds / 60);
      if (this.water < LOW) this.shut = true;
    }
    // hotter water draws the colour out faster: twice as fast for every 20 °C (a picture, not a measurement)
    const rate = EXTRACT * 2 ** ((this.temperature - HERBS.boil) / 20);
    this.colour += (1 - this.colour) * (1 - Math.exp((-rate * seconds) / 60));
  }

  /* ---------------- the strainer ---------------- */
  /** Let `share` more of the pot run through the strainer. */
  strain(share: number): void {
    if (this.stage === 'strain') this.strained = Math.min(1, this.strained + share);
  }
}

/** The colour of the liquor in words. */
export function colourWord(share: number): string {
  return share < 0.06 ? 'almost clear' : share < 0.35 ? 'pale yellow' : share < 0.75 ? 'golden' : 'deep amber';
}
