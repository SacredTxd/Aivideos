// The scent tubes' particle model. Pure numbers, no 3D, so the unit tests can check every figure.
//
// A MODEL of diffusion in a gas. Each scent particle flies in a straight line until it collides with an air
// particle, then goes off in a new random direction. Nothing steers it towards the nose: the scent arrives
// only because many random paths, taken together, spread from where the particles are crowded to where
// they are few. The collisions themselves are not worked out one by one; a change of direction stands for
// one. Temperature enters in two ways, as in a real gas at constant pressure:
//   average speed            goes as the square root of the kelvin temperature
//   distance between collisions  goes as the kelvin temperature
// so the rate of diffusion (half of speed x distance between collisions, for motion in a plane) goes as
// the kelvin temperature to the power 1.5. The dots are drawn far bigger and slower than real particles
// and the run is speeded up: in still air a scent takes hours to diffuse two metres.
// The same number of scent particles leaves each piece of leaf each second, so the only difference
// between the tubes is the temperature of the air in them.
import { rng } from '../../../core/math';
import { SCENT } from '../../data/campus/campus-pandan';

/** the model works in fixed steps so a run is the same on every device */
export const STEP = 1 / 60;

export const kelvin = (celsius: number): number => celsius + 273;
/** model speed of a particle, in m/s */
export const speedAt = (celsius: number): number => SCENT.speedAt300 * Math.sqrt(kelvin(celsius) / 300);
/** model distance between collisions, in m */
export const pathAt = (celsius: number): number => SCENT.pathAt300 * (kelvin(celsius) / 300);
/** rate of diffusion in the model (diffusion coefficient), in m²/s */
export const diffusionAt = (celsius: number): number => (speedAt(celsius) * pathAt(celsius)) / 2;

/** Particles moving at random in a tube. x runs along the tube from the leaf (0) to the nose; y runs across it. */
export class Walkers {
  readonly x: Float32Array;
  readonly y: Float32Array;
  private readonly heading: Float32Array;
  /** how many of the particles are in the tube so far */
  count = 0;
  protected random: () => number;
  private readonly speed: number;
  private readonly turnChance: number;

  constructor(readonly celsius: number, protected readonly seed: number, readonly size: number) {
    this.x = new Float32Array(size);
    this.y = new Float32Array(size);
    this.heading = new Float32Array(size);
    this.random = rng(seed);
    this.speed = speedAt(celsius);
    // chance of a collision in one step
    this.turnChance = (this.speed / pathAt(celsius)) * STEP;
  }

  /** Put the next particle in the tube at a random place between x0 and x1. */
  protected add(x0: number, x1: number): void {
    if (this.count >= this.size) return;
    const i = this.count++;
    this.x[i] = x0 + this.random() * (x1 - x0);
    this.y[i] = this.random() * SCENT.tubeHeight;
    this.heading[i] = this.random() * Math.PI * 2;
  }

  /** Fill the tube evenly: used for the air, which is there from the start. */
  spread(): this {
    while (this.count < this.size) this.add(0, SCENT.tubeLength);
    return this;
  }

  /** One fixed step: every particle moves, some collide, and the walls turn back any that reach them. */
  protected move(): void {
    const L = SCENT.tubeLength;
    const H = SCENT.tubeHeight;
    const d = this.speed * STEP;
    for (let i = 0; i < this.count; i++) {
      if (this.random() < this.turnChance) this.heading[i] = this.random() * Math.PI * 2;
      let x = this.x[i] + Math.cos(this.heading[i]) * d;
      let y = this.y[i] + Math.sin(this.heading[i]) * d;
      if (x < 0) {
        x = -x;
        this.heading[i] = Math.PI - this.heading[i];
      } else if (x > L) {
        x = 2 * L - x;
        this.heading[i] = Math.PI - this.heading[i];
      }
      if (y < 0) {
        y = -y;
        this.heading[i] = -this.heading[i];
      } else if (y > H) {
        y = 2 * H - y;
        this.heading[i] = -this.heading[i];
      }
      this.x[i] = x;
      this.y[i] = y;
    }
  }

  step(): void {
    this.move();
  }

  protected clear(): void {
    this.count = 0;
    this.random = rng(this.seed);
  }
}

/** One tube: a piece of crushed leaf at one end, a nose at the other and air at a set temperature between. */
export class Tube extends Walkers {
  /** true once a piece of leaf is in the cup */
  loaded = false;
  /** seconds since the leaf went in; stops when the nose notices the scent */
  time = 0;
  /** when the nose noticed the scent, in seconds, or null */
  arrival: number | null = null;
  /** what the nose takes in: a running average of the particles within its reach */
  atNose = 0;
  private clock = 0;

  constructor(celsius: number, seed: number) {
    super(celsius, seed, SCENT.particles);
  }

  load(): boolean {
    if (this.loaded) return false;
    this.loaded = true;
    return true;
  }

  /** Scent particles within the nose's reach now. */
  near(): number {
    let n = 0;
    const edge = SCENT.tubeLength - SCENT.noseReach;
    for (let i = 0; i < this.count; i++) if (this.x[i] > edge) n++;
    return n;
  }

  override step(): void {
    if (!this.loaded) return;
    this.clock += STEP;
    // scent particles leave the leaf at a steady rate until all are out
    const due = Math.min(this.size, Math.floor(this.clock * SCENT.releaseRate) + 1);
    while (this.count < due) this.add(0.02, 0.08);
    this.move();
    this.atNose += (this.near() - this.atNose) * (STEP / SCENT.noseTime);
    if (this.arrival === null) {
      this.time = this.clock;
      if (this.atNose >= SCENT.noseCount) this.arrival = this.clock;
    }
  }

  /** Average distance of the scent particles from the leaf, in metres: how far the scent has spread. */
  meanDistance(): number {
    if (!this.count) return 0;
    let sum = 0;
    for (let i = 0; i < this.count; i++) sum += this.x[i];
    return sum / this.count;
  }

  reset(): void {
    this.clear();
    this.loaded = false;
    this.time = 0;
    this.arrival = null;
    this.atNose = 0;
    this.clock = 0;
  }
}

export type Which = 'warm' | 'cool';

export class ScentModel {
  /** the leaf is off the plant and on the board */
  picked = false;
  /** metres the roller has been rubbed over the leaf */
  rubbed = 0;
  readonly tubes: Record<Which, Tube> = { warm: new Tube(SCENT.warm, SCENT.seeds.warm), cool: new Tube(SCENT.cool, SCENT.seeds.cool) };
  private carry = 0;
  private done = false;

  /** 0 (whole) to 1 (crushed) */
  get crushed(): number {
    return Math.min(1, this.rubbed / SCENT.rubNeeded);
  }

  pick(): boolean {
    if (this.picked) return false;
    this.picked = true;
    return true;
  }

  /** Rub the roller over the leaf for a distance in metres. */
  rub(metres: number): boolean {
    if (!this.picked || this.crushed >= 1) return false;
    this.rubbed += Math.abs(metres);
    // many small movements must add up to exactly a crushed leaf
    if (this.rubbed > SCENT.rubNeeded - 1e-6) this.rubbed = SCENT.rubNeeded;
    return true;
  }

  /** Put a piece of the crushed leaf in a tube's cup. */
  load(which: Which): boolean {
    return this.crushed >= 1 && this.tubes[which].load();
  }

  step(dt: number): void {
    this.carry = Math.min(this.carry + dt, 0.25);
    while (this.carry >= STEP) {
      this.carry -= STEP;
      this.tubes.warm.step();
      this.tubes.cool.step();
    }
    if (this.tubes.warm.arrival !== null && this.tubes.cool.arrival !== null) this.done = true;
  }

  /** Which nose noticed the scent first, once both have. */
  first(): Which | null {
    const { warm, cool } = this.tubes;
    if (warm.arrival === null || cool.arrival === null) return null;
    return warm.arrival <= cool.arrival ? 'warm' : 'cool';
  }

  /** The comparison has been made: the scent has reached both noses. Stays true after a fresh start. */
  get solved(): boolean {
    return this.done;
  }

  /** A fresh leaf and clear tubes, for another run. */
  reset(): void {
    this.picked = false;
    this.rubbed = 0;
    this.carry = 0;
    this.tubes.warm.reset();
    this.tubes.cool.reset();
  }
}
