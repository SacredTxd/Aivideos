// The physics of the Exhaust station. Pure numbers, no 3D, so the unit tests can check every figure.
//
// The model rocket: a 0.4 kg model on a low-friction track. When its valve opens it pushes gas backwards out
// of its nozzle with a force of 0.2 N, and by Newton's third law the gas pushes the model forwards with a
// force of 0.2 N. Friction is taken to be zero, so that force is the resultant force on the model and
// a = F ÷ m = 0.2 N ÷ 0.4 kg = 0.5 m/s². (The 0.2 N is what a gas flow of 0.001 kg/s leaving at 200 m/s
// gives. In a 2 s run only 2 g of gas leaves, 0.5% of the model's mass, so the mass is taken to stay 0.4 kg.)
//
// The air: the pair of forces is between the model and its own gas, so the air in the chamber does not come
// into it, and `acceleration()` has no air in it. This is the simple model the build brief asks for ("it
// accelerates the same either way"). In a real chamber the two runs differ slightly: there is a little air
// resistance in air, and a real nozzle's thrust is somewhat greater in a vacuum because no air presses back
// on the gas leaving it.
//
// The timing: two light gates 1.0 m apart. The model starts from rest at the first, so s = ½at² gives the
// time between the gates, t = √(2s ÷ a) = 2.0 s, and the display works the acceleration back from the
// measured time, a = 2s ÷ t².
//
// The pump: each turn of its wheel leaves two-thirds of the air that was in the chamber, and the pressure
// falls in the same proportion (the temperature stays the same).
import { EXHAUST } from '../../data/rocket/rocket-exhaust';

/** The force of the gas on the model, in newtons: equal in size to the force of the model on the gas (Newton's third law). */
export const forceOnModel = (forceOnGas: number): number => forceOnGas;

/** The force a gas flow gives: mass of gas leaving each second × the speed it leaves at, in newtons. */
export const forceOfFlow = (rate: number, speed: number): number => rate * speed;

/** Acceleration of the model while its valve is open, in m/s². The air in the chamber does not come into it. */
export const acceleration = (): number => forceOnModel(EXHAUST.force) / EXHAUST.mass;

/** Time to cover a distance from rest at a steady acceleration, in seconds: s = ½at². */
export const timeOver = (distance: number, a: number): number => Math.sqrt((2 * distance) / a);

/** The acceleration the light gates work out from the time between them, from rest: a = 2s ÷ t². */
export const fromGates = (distance: number, time: number): number => (2 * distance) / (time * time);

/** The fraction of the air left after a number of turns of the pump's wheel, starting from a full chamber. */
export const airAfter = (turns: number): number => Math.max(EXHAUST.floor, EXHAUST.stroke ** turns);

/** How hard the brake strip slows the model after the second gate, in m/s². */
const BRAKE = 2;
/** how long the model rests before it is drawn back to the start, and how fast it is drawn back */
const REST = 1.4;
const RETURN = 0.9;

export interface Run {
  /** air pressure in the chamber when the model was fired, in kPa */
  pressure: number;
  /** time between the light gates, in seconds */
  time: number;
  /** acceleration worked out from the gates, in m/s² */
  acceleration: number;
}

export class ExhaustModel {
  /** the fraction of the air left in the chamber: 1 at the start */
  air = 1;
  /** how far the air valve is open: 0 shut, 1 fully open */
  valve = 0;
  /** what the model rocket is doing */
  phase: 'ready' | 'burn' | 'brake' | 'rest' | 'return' = 'ready';
  /** how far the model is from the first light gate, in metres, and its speed, in m/s */
  x = 0;
  v = 0;
  /** seconds since the model was fired, while it is between the gates */
  clock = 0;
  /** the last run, the latest run in air and the latest run with the air pumped out */
  last: Run | null = null;
  withAir: Run | null = null;
  withoutAir: Run | null = null;
  private fired = 1;
  private wait = 0;

  /** Turn the pump's wheel: `turns` may be a fraction of a turn. */
  crank(turns: number): void {
    if (turns <= 0) return;
    this.air = Math.max(EXHAUST.floor, this.air * EXHAUST.stroke ** turns);
  }

  /** Air pressure in the chamber, in kilopascals. */
  get pressure(): number {
    return EXHAUST.atmosphere * this.air;
  }

  /** true while so little air is left that the chamber counts as pumped out */
  get pumpedOut(): boolean {
    return this.air <= EXHAUST.pumpedOut;
  }

  /** true while the model's valve is open: the pair of forces acts */
  get thrusting(): boolean {
    return this.phase === 'burn';
  }

  /** Open the model's valve. Returns false if the model is not back at the start. */
  fire(): boolean {
    if (this.phase !== 'ready') return false;
    this.phase = 'burn';
    this.fired = this.air;
    this.clock = 0;
    this.x = 0;
    this.v = 0;
    return true;
  }

  get solved(): boolean {
    return this.withAir !== null && this.withoutAir !== null;
  }

  step(dt: number): void {
    // an open valve lets the air outside push its way back in, fast at first and slower as the chamber fills
    if (this.valve > 0.02) this.air += (1 - this.air) * (1 - Math.exp(-dt * 3 * this.valve));
    if (this.air > 0.999) this.air = 1;

    const a = acceleration();
    if (this.phase === 'burn') {
      this.clock += dt;
      this.x = 0.5 * a * this.clock * this.clock;
      this.v = a * this.clock;
      if (this.x >= EXHAUST.gates) {
        // the model has passed the second gate: the gates give the time, to the instant it crossed
        const time = timeOver(EXHAUST.gates, a);
        const run: Run = { pressure: EXHAUST.atmosphere * this.fired, time, acceleration: fromGates(EXHAUST.gates, time) };
        this.last = run;
        if (this.fired <= EXHAUST.pumpedOut) this.withoutAir = run;
        else if (this.fired >= EXHAUST.full) this.withAir = run;
        // its valve shuts and the brake strip takes over for the rest of this step
        const over = this.clock - time;
        this.v = a * time;
        this.x = EXHAUST.gates;
        this.phase = 'brake';
        this.coast(over);
      }
    } else if (this.phase === 'brake') this.coast(dt);
    else if (this.phase === 'rest') {
      this.wait -= dt;
      if (this.wait <= 0) this.phase = 'return';
    } else if (this.phase === 'return') {
      this.x = Math.max(0, this.x - RETURN * dt);
      if (this.x === 0) this.phase = 'ready';
    }
  }

  private coast(dt: number): void {
    const stop = this.v / BRAKE;
    const t = Math.min(dt, stop);
    this.x += this.v * t - 0.5 * BRAKE * t * t;
    this.v -= BRAKE * t;
    if (dt >= stop) {
      this.v = 0;
      this.phase = 'rest';
      this.wait = REST;
    }
  }
}
