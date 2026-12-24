// Drag on a shape that a helicopter carries through still air, and the spring arm that measures it. Pure numbers, no 3D,
// so the unit tests can work every figure that is shown.
//
//   drag = ½ × density of the air × speed² × drag coefficient × area facing the wind
//   e.g. the flat plate at 20 m/s: ½ × 1.2 kg/m³ × (20 m/s)² × 1.2 × 0.10 m² = 28.8 N
//
// The arm keeps the shape facing the wind and its spring gives in proportion to the force, so the newton meter reads the
// drag itself. The weight of the shape is held by the arm's pivot and does not turn the pointer.
import { DRAG as D, type ShapeId } from '../../data/sky/sky-drag';

/** Drag in newtons on a shape at a speed in m/s. */
export const dragOn = (shape: ShapeId, speed: number): number => 0.5 * D.density * speed * speed * D.shapes[shape].cd * D.shapes[shape].area;

/** A force as it is written at this station: to 0.1 N, as the meter is read. */
export const reading = (n: number): string => `${n.toFixed(1)}\u00a0N`;

export class DragModel {
  shape: ShapeId | null = null;
  /** which of the three speeds is chosen */
  gear = 0;
  /** the speed through the air now, in m/s: the helicopter takes a moment to change it */
  speed = 0;
  /** what the meter shows, in newtons: the arm takes a moment to follow */
  shown = 0;
  /** the readings taken so far, by shape and speed */
  readonly taken = new Map<ShapeId, Map<number, number>>();
  private still = 0;

  get wanted(): number {
    return D.speeds[this.gear];
  }
  get force(): number {
    return this.shape ? dragOn(this.shape, this.speed) : 0;
  }
  get steady(): boolean {
    return Math.abs(this.speed - this.wanted) < 0.02 && Math.abs(this.shown - this.force) < 0.04;
  }

  hang(shape: ShapeId | null): void {
    if (shape === this.shape) return;
    this.shape = shape;
    this.still = 0;
  }
  setGear(gear: number): void {
    const next = Math.min(D.speeds.length - 1, Math.max(0, Math.round(gear)));
    if (next === this.gear) return;
    this.gear = next;
    this.still = 0;
  }

  /** Returns true when a new reading has just been taken. */
  step(dt: number): boolean {
    const gap = this.wanted - this.speed;
    this.speed += Math.sign(gap) * Math.min(Math.abs(gap), dt * 9);
    this.shown += (this.force - this.shown) * (1 - Math.exp(-dt * 5));
    if (!this.shape || !this.steady) {
      this.still = 0;
      return false;
    }
    this.still += dt;
    if (this.still < D.settle || this.of(this.shape, this.wanted) !== null) return false;
    if (!this.taken.has(this.shape)) this.taken.set(this.shape, new Map());
    this.taken.get(this.shape)!.set(this.wanted, dragOn(this.shape, this.wanted));
    return true;
  }

  /** the reading for a shape at a speed, or null if it has not been taken */
  of(shape: ShapeId, speed: number): number | null {
    return this.taken.get(shape)?.get(speed) ?? null;
  }
  /** shapes still to be measured at 20 m/s */
  get left(): ShapeId[] {
    return D.order.filter((s) => this.of(s, D.compare) === null);
  }
  /** one shape has been measured at 10 m/s and at 20 m/s */
  get twoSpeeds(): boolean {
    return D.order.some((s) => this.of(s, 10) !== null && this.of(s, D.compare) !== null);
  }
  get solved(): boolean {
    return !this.left.length && this.twoSpeeds;
  }
}
