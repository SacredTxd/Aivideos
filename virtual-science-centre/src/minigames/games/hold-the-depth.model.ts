// Hold the depth with no drawing in it: a model submarine in a glass tank, the two green lines and the points.
//
// The science is the ballast station's and nothing more, at the size of a model. Under water three forces act:
// the weight of the model and of the water in its ballast tanks (down), the upthrust of the water it pushes
// aside (up, and always the same while it is fully under water), and the resistance of the water (against the
// motion). Letting water in adds weight; blowing it out takes weight away. With 2.5 kg of water in the tanks the
// weight equals the upthrust, and the model hovers.
// The model's size, mass and the resistance are values chosen for this game.
import { clamp, rng, smooth } from '../../core/math';

export const HOLD = {
  g: 10,
  /** density of the seawater in the tank, in kg/m³ */
  density: 1025,
  /** volume of seawater the model pushes aside, in m³ (10 litres), and its mass with empty ballast tanks, in kg */
  volume: 0.01,
  empty: 7.75,
  /** the water its ballast tanks hold when full, in kg; they fill and empty in clicks of `click` */
  full: 5,
  click: 0.25,
  /** resistance of the water, in newtons for each metre per second */
  resistance: 30,
  /** half the height of the model's hull, and the depth of the water in the glass tank, in metres */
  hull: 0.085,
  water: 1.5,
  seconds: 60,
  /** the lines: they move every `every` seconds and take `glide` seconds to do it; `half` is half the gap between them, in metres */
  every: 12,
  glide: 0.6,
  half: 0.22,
  /** places for the middle of the gap, in metres below the surface; a move is at least `jump` */
  places: [0.3, 0.5, 0.75, 1.0, 1.2],
  jump: 0.4,
  /** one full turn of the valve wheel lets in this much water, and one full push of the pump blows this much out, in kg */
  perTurn: 1.5,
  perPush: 0.5,
  maxScore: 1000,
} as const;

/** Weight with a mass of water in the ballast tanks, in newtons: W = mg. */
export const weightOf = (water: number): number => (HOLD.empty + water) * HOLD.g;
/** The upthrust on the model when it is fully under water, in newtons: density × volume × g. */
export const UPTHRUST = HOLD.density * HOLD.volume * HOLD.g;
/** The water in the ballast tanks at which the weight equals the upthrust, in kilograms. */
export const HOVER = UPTHRUST / HOLD.g - HOLD.empty;

export const newtons = (f: number): string => `${f.toFixed(1)} N`;

/** Where the middle of the gap stands in each part of the game, in metres below the surface. */
export function linesOf(seed: number): number[] {
  const rand = rng(seed);
  const count = Math.ceil(HOLD.seconds / HOLD.every);
  const list: number[] = [];
  while (list.length < count) {
    const at = HOLD.places[Math.floor(rand() * HOLD.places.length)];
    // the model starts at the surface, so the first gap is well below it
    if (list.length ? Math.abs(at - list[list.length - 1]) < HOLD.jump - 1e-9 : at < 0.7) continue;
    list.push(at);
  }
  return list;
}

export type HoldState = 'floating' | 'sinking' | 'rising' | 'hovering' | 'bottom';

export class HoldModel {
  /** water in the ballast tanks, in kg */
  ballast = 0;
  /** depth of the middle of the hull, in metres: at the least its top is level with the surface */
  depth: number = HOLD.hull;
  /** speed in m/s, positive downwards */
  speed = 0;
  /** seconds played, and seconds with the whole hull between the lines */
  time = 0;
  inside = 0;
  /** seconds inside during each stay of the lines */
  readonly stays: number[];
  readonly lines: number[];
  running = false;
  private owedIn = 0;
  private owedOut = 0;

  constructor(seed: number) {
    this.lines = linesOf(seed);
    this.stays = this.lines.map(() => 0);
  }

  start(): void {
    this.running = true;
  }
  get over(): boolean {
    return this.time >= HOLD.seconds;
  }
  get timeLeft(): number {
    return Math.max(0, HOLD.seconds - this.time);
  }
  /** which stay of the lines this is, counting from 1 */
  get round(): number {
    return Math.min(this.lines.length, 1 + Math.floor(this.time / HOLD.every + 1e-9));
  }
  /** seconds until the lines move again; null when they will not */
  get movesIn(): number | null {
    return this.round < this.lines.length ? this.round * HOLD.every - this.time : null;
  }
  /** the middle of the gap now, in metres below the surface: the lines glide to a new place */
  get middle(): number {
    const i = this.round - 1;
    if (!i) return this.lines[0];
    const k = smooth(0, HOLD.glide, this.time - i * HOLD.every);
    return this.lines[i - 1] + (this.lines[i] - this.lines[i - 1]) * k;
  }
  /** true while the whole hull is between the lines */
  get within(): boolean {
    return Math.abs(this.depth - this.middle) <= HOLD.half - HOLD.hull + 1e-9;
  }
  get score(): number {
    return Math.min(HOLD.maxScore, Math.round((HOLD.maxScore * this.inside) / HOLD.seconds));
  }

  get fill(): number {
    return this.ballast / HOLD.full;
  }
  get weight(): number {
    return weightOf(this.ballast);
  }
  get atSurface(): boolean {
    return this.depth <= HOLD.hull + 1e-9;
  }
  get onBottom(): boolean {
    return this.depth >= HOLD.water - HOLD.hull - 1e-9;
  }
  /** the upthrust now, in newtons: floating at the surface, less of the hull is under water, and it equals the weight */
  get upthrust(): number {
    return this.atSurface && this.weight <= UPTHRUST ? this.weight : UPTHRUST;
  }
  /** depth of the middle of the hull as it is drawn: floating, it rides higher the lighter it is */
  get drawn(): number {
    return this.atSurface ? this.depth - 2 * HOLD.hull * (1 - this.upthrust / UPTHRUST) : this.depth;
  }
  get state(): HoldState {
    if (this.atSurface && this.weight <= UPTHRUST) return 'floating';
    if (this.onBottom && this.weight >= UPTHRUST) return 'bottom';
    if (Math.abs(this.speed) < 0.02 && Math.abs(this.weight - UPTHRUST) < 0.1) return 'hovering';
    return this.speed > 0 ? 'sinking' : 'rising';
  }

  private change(kg: number): boolean {
    const before = this.ballast;
    this.ballast = clamp(Math.round((this.ballast + kg) / HOLD.click) * HOLD.click, 0, HOLD.full);
    return this.ballast !== before;
  }
  /** Let water into the ballast tanks. A hand turns the wheel by any amount, and the water comes in clicks. True if any did. */
  letIn(kg: number): boolean {
    this.owedIn += Math.max(0, kg);
    const n = Math.floor(this.owedIn / HOLD.click + 1e-6);
    this.owedIn -= n * HOLD.click;
    return n > 0 && this.change(n * HOLD.click);
  }
  /** Blow water out of the ballast tanks with the pump. True if any went. */
  blowOut(kg: number): boolean {
    this.owedOut += Math.max(0, kg);
    const n = Math.floor(this.owedOut / HOLD.click + 1e-6);
    this.owedOut -= n * HOLD.click;
    return n > 0 && this.change(-n * HOLD.click);
  }

  step(dt: number): void {
    if (!this.running || this.over) return;
    // short steps, so that a slow frame gives the same dive as a fast one
    for (let left = Math.min(dt, 0.25); left > 1e-9; ) {
      const h = Math.min(left, 1 / 120);
      left -= h;
      this.tick(Math.min(h, HOLD.seconds - this.time));
      if (this.over) return;
    }
  }
  private tick(dt: number): void {
    // resultant force = weight - upthrust - resistance, and acceleration = resultant force ÷ mass
    const force = this.weight - UPTHRUST - HOLD.resistance * this.speed;
    this.speed += (force / (HOLD.empty + this.ballast)) * dt;
    this.depth += this.speed * dt;
    const top = HOLD.hull;
    const bottom = HOLD.water - HOLD.hull;
    if (this.depth <= top) {
      this.depth = top;
      this.speed = Math.max(0, this.speed);
    } else if (this.depth >= bottom) {
      this.depth = bottom;
      this.speed = Math.min(0, this.speed);
    }
    if (this.within) {
      this.inside += dt;
      this.stays[this.round - 1] += dt;
    }
    this.time += dt;
    if (HOLD.seconds - this.time < 1e-9) this.time = HOLD.seconds;
  }
}
