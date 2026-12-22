// Pure metal and alloy: two ball models pushed through spring gauges, and a bend test on two strips. Pure
// numbers, no 3D, so the unit tests can check every figure the station shows.
//
// Both parts behave the same way. A part is pushed through something springy; the force rises in step with
// the push (force = stiffness × how far the spring is squeezed, or the strip is flexed) until it reaches a
// limit. Past the limit the part gives way for good: the layers of the ball model slide, or the strip bends
// permanently. When the push is taken away, what gave way stays where it is.
//   Ball models: the limit is the push at which the layers slide: 4 N for the pure metal. The alloy model's
//     limit, 50 N, is more than the bar can deliver (500 N/m × 0.093 m = 46.5 N), so its layers never slide.
//   Strips: clamped at one end and pushed down at the other (a cantilever), free length L, width b, thickness t.
//     The strip bends for good when the stress at the clamp reaches the yield stress s of the metal:
//       force at the free end F = s b t² / (6 L)
//       deflection of the free end at that force = 2 s L² / (3 E t), with E the Young modulus
//     Pure aluminium and its alloys have the same E, so the strips are equally stiff: only the limit differs.
import { ALLOY as A } from '../../data/plane/plane-alloy';

/** Something that is pushed through a spring and gives way for good once the force passes its limit. */
export class Yielding {
  /** how far it has been pushed, in metres */
  pushed = 0;
  /** how much of that has given way for good, in metres */
  set = 0;

  constructor(readonly stiffness: number, readonly limit: number) {}

  /** force of the push, in newtons */
  get force(): number {
    return this.stiffness * (this.pushed - this.set);
  }

  /** Push it to `x` metres (or let it come back: it never comes back further than what has given way). */
  moveTo(x: number): void {
    this.pushed = Math.max(this.set, x);
    const most = this.limit / this.stiffness;
    if (this.pushed - this.set > most + 1e-12) this.set = this.pushed - most;
  }

  /** Take the push away: only what gave way is left. */
  release(): void {
    this.pushed = this.set;
  }

  reset(): void {
    this.pushed = this.set = 0;
  }
}

/** Force at the free end that bends a strip for good, in newtons, for a yield stress in pascals. */
export const yieldForce = (stress: number): number => (stress * A.strip.width * A.strip.thickness ** 2) / (6 * A.strip.length);

/** How far the free end has been pushed down when the strip starts to bend for good, in metres. */
export const yieldDeflection = (stress: number): number => (2 * stress * A.strip.length ** 2) / (3 * A.strip.stiffness * A.strip.thickness);

/** Stiffness of a strip at its free end, in newtons per metre: 3EI / L³ with I = b t³ / 12. The same for both metals. */
export const stripStiffness = (): number => (3 * A.strip.stiffness * ((A.strip.width * A.strip.thickness ** 3) / 12)) / A.strip.length ** 3;

/** Mass in grams of one test strip of a metal of this density (kg/m³): mass = density × volume. */
export const stripMass = (density: number): number => density * A.strip.length * A.strip.width * A.strip.thickness * 1000;

export type Part = 'pure' | 'alloy' | 'bend';

/** How fast the buttons push, as travel each second; how long they hold; how fast a part comes back when let go. */
const PUSH_RATE = 0.9;
const HOLD = 0.5;
const BACK_RATE = 3;

export class AlloyModel {
  /** the two ball models */
  readonly pure = new Yielding(A.lattice.stiffness, A.lattice.slipPure);
  readonly alloy = new Yielding(A.lattice.stiffness, A.lattice.slipAlloy);
  /** the two strips in the bend test */
  readonly stripPure = new Yielding(stripStiffness(), yieldForce(A.strip.yieldPure));
  readonly stripAlloy = new Yielding(stripStiffness(), yieldForce(A.strip.yieldAlloy));
  /** where the hand or the button has each mover: the two push bars and the bend handle, in metres */
  readonly at: Record<Part, number> = { pure: 0, alloy: 0, bend: 0 };
  /** the three finds */
  seenSlide = false;
  seenHold = false;
  seenBend = false;
  /** the hardest the strips were pushed in the last test, for the readout */
  bentTo = 0;
  private held: Record<Part, boolean> = { pure: false, alloy: false, bend: false };
  private auto: { part: Part; hold: number } | null = null;

  get solved(): boolean {
    return this.seenSlide && this.seenHold && this.seenBend;
  }

  /** which part a button is working, if any */
  get running(): Part | null {
    return this.auto?.part ?? null;
  }

  private travel(part: Part): number {
    return part === 'bend' ? A.strip.travel : A.lattice.travel;
  }

  /** where a mover rests when nothing pushes it */
  private rest(part: Part): number {
    return part === 'pure' ? this.pure.set : part === 'alloy' ? this.alloy.set : 0;
  }

  /** The hand has a mover and has taken it to `x` metres from where it started. */
  move(part: Part, x: number): void {
    if (this.auto?.part === part) this.auto = null;
    this.held[part] = true;
    this.place(part, x);
  }

  letGo(part: Part): void {
    this.held[part] = false;
  }

  /** A button: push this part all the way, hold it, and let go. */
  run(part: Part): void {
    this.held[part] = false;
    this.auto = { part, hold: HOLD };
  }

  /** Put the layers back and fit a fresh strip of pure aluminium. The finds are kept. */
  again(): void {
    this.auto = null;
    for (const y of [this.pure, this.alloy, this.stripPure, this.stripAlloy]) y.reset();
    this.at.pure = this.at.alloy = this.at.bend = 0;
    this.bentTo = 0;
  }

  private place(part: Part, x: number): void {
    const to = Math.min(this.travel(part), Math.max(this.rest(part), x));
    this.at[part] = to;
    if (part === 'bend') {
      this.stripPure.moveTo(to);
      this.stripAlloy.moveTo(to);
      this.bentTo = Math.max(this.bentTo, to);
    } else this[part].moveTo(to);
    if (this.pure.set >= A.lattice.goalSlide) this.seenSlide = true;
    if (this.alloy.force >= A.lattice.goalPush && this.alloy.set === 0) this.seenHold = true;
  }

  step(dt: number): void {
    for (const part of ['pure', 'alloy', 'bend'] as const) {
      const full = this.travel(part);
      if (this.auto?.part === part) {
        if (this.at[part] < full) this.place(part, this.at[part] + full * PUSH_RATE * dt);
        else if ((this.auto.hold -= dt) <= 0) this.auto = null;
      } else if (!this.held[part] && this.at[part] > this.rest(part)) {
        // let go: the mover springs back, and whatever gave way stays
        this.place(part, Math.max(this.rest(part), this.at[part] - full * BACK_RATE * dt));
        // the bend test counts once the handle is back up after a full push
        if (part === 'bend' && this.at.bend === 0 && this.bentTo >= A.strip.goalDeflect) this.seenBend = true;
      }
    }
  }
}
