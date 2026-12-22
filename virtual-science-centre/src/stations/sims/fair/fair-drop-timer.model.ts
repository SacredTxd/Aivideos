// The drop timer as plain numbers, with nothing drawn.
//
// The model, and what it leaves out:
// - The two balls and the coin are in free fall: a = g = 10 m/s², whatever the mass. Air resistance on them is
//   small compared with their weight and is ignored, so from a height h they take t = √(2h/g) and land at v = gt.
// - The feather in air: air resistance is taken as proportional to its speed and to how much air is left in
//   the tube, so that with all the air in it settles to a terminal velocity of 0.5 m/s. With the air pumped
//   out it is in free fall like the coin. (Real air resistance does not grow in quite so simple a way.)
// - The hand pump takes out a quarter of the tube's starting air at each stroke, so four strokes empty it. A
//   real pump takes out a share of what is left each time and never quite empties the tube.
import { DROP } from '../../data/fair/fair-drop-timer';
import { G } from '../../physics';

/** Time to fall a height from rest in free fall: h = ½gt², so t = √(2h/g). */
export const fallTime = (height: number): number => Math.sqrt((2 * height) / G);
/** Speed after falling freely from rest for a time: v = gt. */
export const landingSpeed = (time: number): number => G * time;
/** Distance fallen from rest in free fall after a time: ½gt². */
export const fallenAfter = (time: number): number => 0.5 * G * time * time;
/** Weight of a mass: W = mg. */
export const weight = (mass: number): number => mass * G;

/** The feather's drag constant per unit mass, in 1/s: it balances g at the terminal velocity when all the air is in. */
const dragRate = (air: number): number => (G * air) / DROP.featherTerminal;

/** How far the feather has fallen from rest after a time, with a share of the air (0 to 1) in the tube. */
export function featherFallen(time: number, air: number): number {
  const k = dragRate(air);
  if (k < 1e-6) return fallenAfter(time);
  // dv/dt = g − kv gives v = (g/k)(1 − e^(−kt)); its integral is the distance
  return (G / k) * (time - (1 - Math.exp(-k * time)) / k);
}

/** The feather's speed after a time. */
export function featherSpeed(time: number, air: number): number {
  const k = dragRate(air);
  return k < 1e-6 ? G * time : (G / k) * (1 - Math.exp(-k * time));
}

/** How long the feather takes to fall the length of the tube. */
export function featherTime(air: number, height: number = DROP.tube): number {
  let lo = 0;
  let hi = 60;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (featherFallen(mid, air) < height) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export type Ball = 'steel' | 'wood';
export type DropEvent = 'let-go' | 'landed' | 'coin' | 'feather' | 'lifted';

export interface Prediction {
  /** which of the three heights it is for, and the time on the card that was picked */
  level: number;
  guess: number;
  /** filled in once the balls have been dropped from that height */
  time: number | null;
}

export class DropModel {
  /** which of the three heights the carriage is at: 0 is the lowest, where the balls are loaded */
  level = 0;
  loaded: Record<Ball, boolean> = { steel: false, wood: false };
  /** the fall in progress: where from, and the seconds since the lever was pulled; null when nothing is falling */
  fall: { level: number; height: number; clock: number } | null = null;
  /** the time the timer read for each height that has been tried, in seconds */
  times = new Map<number, number>();
  /** the last fall that finished */
  last: { level: number; height: number; time: number; speed: number } | null = null;
  prediction: Prediction | null = null;

  /** share of the air left in the tube, 0 to 1 */
  air = 1;
  tube: { phase: 'top' | 'falling' | 'landed' | 'lifting'; clock: number; air: number } = { phase: 'top', clock: 0, air: 1 };
  /** what the tube's two timers read on the last drop, and with how much air */
  tubeLast: { air: number; coin: number; feather: number } | null = null;
  withAir = false;
  withoutAir = false;

  get height(): number {
    return DROP.heights[this.level];
  }
  get bothLoaded(): boolean {
    return this.loaded.steel && this.loaded.wood;
  }
  /** true when the balls may not be let go from this height until a time has been predicted for it */
  get mustPredict(): boolean {
    return this.times.size >= 2 && !this.times.has(this.level) && this.prediction === null;
  }
  /** the height the prediction is for: the one that has not been timed, once two have */
  get toPredict(): number | null {
    if (this.times.size < 2 || this.prediction !== null) return null;
    const left = DROP.heights.findIndex((_, i) => !this.times.has(i));
    return left < 0 ? null : left;
  }
  get solved(): boolean {
    return this.times.size >= 2 && this.withAir && this.withoutAir && this.prediction !== null && this.prediction.time !== null;
  }

  /** Move the carriage. It does not move while the balls are falling. */
  setLevel(level: number): boolean {
    if (this.fall) return false;
    this.level = Math.min(DROP.heights.length - 1, Math.max(0, Math.round(level)));
    return true;
  }

  /** Lift a ball into its claw. The claws can be reached only with the carriage at the lowest mark. */
  load(ball: Ball): boolean {
    if (this.fall || this.level !== 0 || this.loaded[ball]) return false;
    this.loaded[ball] = true;
    return true;
  }

  /** Pick a time card for the height that has not been timed yet. */
  predict(guess: number): boolean {
    const level = this.toPredict;
    if (level === null) return false;
    this.prediction = { level, guess, time: null };
    return true;
  }

  /** Pull the lever. Nothing happens unless both balls are in the claws. */
  release(): boolean {
    if (this.fall || !this.bothLoaded || this.mustPredict) return false;
    this.fall = { level: this.level, height: this.height, clock: 0 };
    this.loaded.steel = this.loaded.wood = false;
    return true;
  }

  /** How far the balls have fallen so far (both the same: the mass does not come into it). */
  get fallen(): number {
    return this.fall ? Math.min(this.fall.height, fallenAfter(this.fall.clock)) : 0;
  }

  /** One stroke of the hand pump. */
  pump(): boolean {
    if (this.tube.phase === 'falling' || this.air <= 0) return false;
    this.air = Math.max(0, Math.round((this.air - 1 / DROP.strokes) * DROP.strokes) / DROP.strokes);
    return true;
  }

  /** Open the valve: the air rushes back in. */
  letAirIn(): boolean {
    if (this.tube.phase === 'falling' || this.air >= 1) return false;
    this.air = 1;
    return true;
  }

  /** Pull the catch at the top of the tube. */
  dropTube(): boolean {
    if (this.tube.phase !== 'top') return false;
    this.tube = { phase: 'falling', clock: 0, air: this.air };
    return true;
  }

  /** How far the coin and the feather have fallen in the tube. */
  get coinFallen(): number {
    const t = this.tube;
    if (t.phase === 'top') return 0;
    if (t.phase === 'lifting') return DROP.tube * (1 - Math.min(1, t.clock / LIFT));
    return t.phase === 'landed' ? DROP.tube : Math.min(DROP.tube, fallenAfter(t.clock));
  }
  get featherFallen(): number {
    const t = this.tube;
    if (t.phase === 'top') return 0;
    if (t.phase === 'lifting') return DROP.tube * (1 - Math.min(1, t.clock / LIFT));
    return t.phase === 'landed' ? DROP.tube : Math.min(DROP.tube, featherFallen(t.clock, t.air));
  }

  step(dt: number): DropEvent[] {
    const events: DropEvent[] = [];
    if (this.fall) {
      this.fall.clock += dt;
      const time = fallTime(this.fall.height);
      if (this.fall.clock >= time) {
        // the timer reads the time of the fall itself, not the frame it was noticed on
        this.last = { level: this.fall.level, height: this.fall.height, time, speed: landingSpeed(time) };
        this.times.set(this.fall.level, time);
        if (this.prediction && this.prediction.level === this.fall.level && this.prediction.time === null) this.prediction.time = time;
        this.fall = null;
        events.push('landed');
      }
    }
    const t = this.tube;
    if (t.phase === 'falling') {
      const before = t.clock;
      t.clock += dt;
      const coin = fallTime(DROP.tube);
      const feather = featherTime(t.air);
      if (before < coin && t.clock >= coin) events.push('coin');
      if (t.clock >= feather) {
        events.push('feather');
        this.tubeLast = { air: t.air, coin, feather };
        if (t.air >= 1) this.withAir = true;
        if (t.air <= 0) this.withoutAir = true;
        this.tube = { phase: 'landed', clock: 0, air: t.air };
      }
    } else if (t.phase === 'landed') {
      t.clock += dt;
      if (t.clock >= REST) this.tube = { phase: 'lifting', clock: 0, air: t.air };
    } else if (t.phase === 'lifting') {
      t.clock += dt;
      if (t.clock >= LIFT) {
        this.tube = { phase: 'top', clock: 0, air: this.air };
        events.push('lifted');
      }
    }
    return events;
  }
}

/** seconds the coin and the feather lie at the bottom of the tube, and the lift takes to carry them back up */
const REST = 1.6;
const LIFT = 1.1;
