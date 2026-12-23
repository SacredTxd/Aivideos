// The separating funnel: oil and water that settle into two layers, a stopper that keeps the air out, a tap that is
// turned by hand, and what each beaker gets. No three.js here: chem-separating-funnel.ts reads the hands and moves
// the exhibit.
//
// MODEL: 60 cm³ of water and 40 cm³ of oil that do not mix at all. The denser liquid lies below. The flow is a
// model value that grows with how far the tap is open. With the stopper in, a little runs out until the pressure of
// the air inside has fallen too low, and then the flow stops.
import { SEPARATE as F } from '../../data/chem/chem-separating-funnel';

export type Step = 'ring' | 'beaker' | 'settle' | 'stopper' | 'drain' | 'spoiled' | 'pour' | 'done';
export type Part = 'funnel' | 'beaker';
export type Place = 'ring' | 'under' | 'top';

const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));

/** Density in g/cm³ from a mass in g and a volume in cm³. */
export const density = (mass: number, volume: number): number => mass / volume;
/** Mass in g of a volume in cm³. */
export const massOf = (volume: number, rho: number): number => volume * rho;
/** How fast it runs through the tap, in cm³/s: 0 is shut, 1 is fully open. */
export const flowAt = (open: number): number => F.flow * clamp(open) ** 1.5;

export class FunnelModel {
  readonly set = { funnel: false, beaker: false };
  /** how far the shaken mixture has separated, 0 to 1 */
  settled = 0;
  stopper = true;
  /** the tap: 0 shut, 1 open */
  tap = 0;
  /** cm³ in the funnel, in the first beaker, and in the second */
  water: number = F.water;
  oil: number = F.oil;
  readonly first = { water: 0, oil: 0 };
  second = 0;
  /** cm³ that have run out with the stopper in, and whether the flow has stopped because of it */
  private starved = 0;

  get held(): boolean {
    return this.stopper && this.starved >= F.starve;
  }

  /** Too much oil has gone through the tap. */
  get spoiled(): boolean {
    return this.first.oil > F.lost;
  }

  get step(): Step {
    if (this.second > 0 && this.oil <= 0) return 'done';
    if (this.spoiled) return 'spoiled';
    if (!this.set.funnel) return 'ring';
    if (this.settled < 1) return this.set.beaker ? 'settle' : 'beaker';
    if (!this.set.beaker) return 'beaker';
    if (this.stopper) return 'stopper';
    if (this.water > F.left || this.tap > 0) return 'drain';
    return 'pour';
  }

  get solved(): boolean {
    return this.step === 'done';
  }

  /** How fast it runs now, in cm³/s. */
  get flow(): number {
    if (this.held || this.water + this.oil <= 0 || this.spoiled) return 0;
    return flowAt(this.tap) * (this.stopper ? 1 - 0.8 * (this.starved / F.starve) : 1);
  }

  put(part: Part, place: Place): string | null {
    if (part === 'funnel') {
      if (place !== 'ring') return 'The funnel has to hang in the ring of the stand, with its stem pointing down.';
    } else {
      if (place !== 'under') return 'The beaker stands under the stem, to catch what runs out of the tap.';
      if (!this.set.funnel) return 'Hang the funnel in the ring first.';
    }
    this.set[part] = true;
    return null;
  }

  unstop(): string | null {
    if (!this.stopper) return null;
    if (!this.set.funnel) return 'Leave the stopper in while you carry the funnel.';
    this.stopper = false;
    return null;
  }

  /** Turn the tap. Null when it turned, or why it should stay shut. */
  turn(to: number): string | null {
    const want = clamp(to);
    if (want > this.tap && this.tap === 0) {
      if (!this.set.funnel) return 'Hang the funnel in the ring first.';
      if (!this.set.beaker) return 'Nothing stands under the stem yet.';
      if (this.settled < 1) return 'The liquids are still mixed. Wait until there are two clear layers.';
      if (this.spoiled) return 'Oil has run into the water. Pour it back and start again.';
      if (this.step === 'pour') return 'The stem is still wet with water. Pour the oil out of the top instead.';
      if (this.step === 'done') return 'The funnel is empty.';
    }
    this.tap = want < 0.03 ? 0 : want;
    return null;
  }

  /** Lift the funnel out of the ring and pour what is left out of the top. */
  whyNoPour(): string | null {
    if (this.stopper) return 'The stopper is still in.';
    if (this.tap > 0) return 'Shut the tap first.';
    if (this.water > F.left) return `There is still ${this.water.toFixed(0)} cm³ of water under the oil. Run it out through the tap first.`;
    return this.step === 'pour' ? null : 'There is nothing to pour out.';
  }

  pour(): boolean {
    if (this.whyNoPour()) return false;
    this.second = this.oil;
    this.oil = 0;
    return true;
  }

  /** Pour everything back, shake it and let it stand again. */
  again(): boolean {
    if (!this.spoiled) return false;
    this.water = F.water;
    this.oil = F.oil;
    this.first.water = this.first.oil = 0;
    this.tap = 0;
    this.stopper = true;
    this.starved = 0;
    this.settled = 0;
    return true;
  }

  update(dt: number): void {
    if (this.set.funnel && this.settled < 1) this.settled = Math.min(1, this.settled + dt / F.settle);
    let run = this.flow * dt;
    if (run > 0) {
      if (this.stopper) this.starved = Math.min(F.starve, this.starved + run);
      const w = Math.min(this.water, run);
      this.water -= w;
      this.first.water += w;
      run -= w;
      const o = Math.min(this.oil, run);
      this.oil -= o;
      this.first.oil += o;
      if (this.water < 1e-6) this.water = 0;
      if (this.spoiled) this.tap = 0;
    } else if (!this.stopper) this.starved = 0;
  }

  get tapText(): string {
    if (this.tap === 0) return 'shut';
    return `${Math.round(this.tap * 90)}° open`;
  }

  get beakerText(): string {
    const { water, oil } = this.first;
    if (water + oil < 0.05) return 'empty';
    return oil > 0.05 ? `${water.toFixed(0)} cm³ of water and ${oil.toFixed(1)} cm³ of oil` : `${water.toFixed(0)} cm³ of water`;
  }
}
