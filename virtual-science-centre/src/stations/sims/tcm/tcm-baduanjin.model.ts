// The figure on the tilting board as plain numbers, with nothing drawn.
//
// The model, and what it leaves out:
// - The figure is stiff and does not slip. It stands with its centre of gravity over the middle of its base.
// - On a board tilted by an angle, the line of action of the weight meets the board at (height × tan angle) from the
//   middle of the base, on the lower side. The figure topples when that is more than half the width of the base:
//   tan(angle) = half the base ÷ height of the centre of gravity.
// - As the feet slide apart the hips sink evenly, from the figures for feet together to those for the horse stance.
// - Lengths are those of a life-size person. The angle depends only on their ratio, so a half-size figure topples
//   at the same angle.
import { STANCE } from '../../data/tcm/tcm-baduanjin';

const DEG = 180 / Math.PI;

/** The angle at which a body topples, in degrees, from half the width of its base and the height of its centre of gravity. */
export const toppleAngle = (half: number, height: number): number => Math.atan(half / height) * DEG;
const cm = (x: number): number => Math.round(x * 100) / 100;
/** The working as the panel writes it: tan(angle) = half the base ÷ the height, to two significant figures. */
export const working = (half: number, height: number): string => `${half.toFixed(2)} m ÷ ${height.toFixed(2)} m = ${(half / height).toPrecision(2)}`;
/** Two significant figures, as the station writes angles. */
export const degrees = (a: number): string => `${a < 9.95 ? a.toFixed(1) : Math.round(a)}°`;

export type Stand = 'together' | 'horse' | 'flat' | 'toes';
export type Facing = 'front' | 'side';
export type BoardEvent = 'edge' | 'topple';

export class BoardModel {
  facing: Facing = 'front';
  /** how far the feet are apart: 0 together, 1 the full horse stance */
  apart = 0;
  heels = false;
  /** tilt of the board, in degrees */
  angle = 0;
  /** the figure has gone over and has not been stood up again */
  down = false;
  /** the angle at which it toppled in each of the four stands, once it has */
  readonly fell: Record<Stand, number | null> = { together: null, horse: null, flat: null, toes: null };
  /** the last fall, in whatever stance it was */
  last: { stand: Stand | null; angle: number } | null = null;
  private warned = false;

  /** half the base, to the nearest centimetre, so that the working on the panel gives exactly the angle seen */
  get half(): number {
    if (this.facing === 'side') return this.heels ? STANCE.toes.half : STANCE.flat.half;
    return cm(STANCE.together.half + (STANCE.horse.half - STANCE.together.half) * this.apart);
  }
  /** the height of the centre of gravity, to the nearest centimetre */
  get height(): number {
    if (this.facing === 'side') return this.heels ? STANCE.toes.height : STANCE.flat.height;
    return cm(STANCE.together.height + (STANCE.horse.height - STANCE.together.height) * this.apart);
  }
  get critical(): number {
    return toppleAngle(this.half, this.height);
  }
  /** where the line of action meets the board: 0 the middle of the base, 1 its edge */
  get reach(): number {
    return (this.height * Math.tan(this.angle / DEG)) / this.half;
  }
  /** which of the four stands of the station this is, or null for something in between */
  get stand(): Stand | null {
    if (this.facing === 'side') return this.heels ? 'toes' : 'flat';
    if (this.heels) return null;
    return this.apart < 0.02 ? 'together' : this.apart > 0.98 ? 'horse' : null;
  }
  get stage(): 'together' | 'horse' | 'toes' | 'done' {
    if (this.fell.together === null) return 'together';
    if (this.fell.horse === null) return 'horse';
    return this.fell.toes === null ? 'toes' : 'done';
  }
  get solved(): boolean {
    return this.stage === 'done';
  }
  /** the figure may be posed only while it stands on a level board */
  get level(): boolean {
    return !this.down && this.angle < 0.5;
  }

  /** Slide the feet: 0 together to 1 the horse stance. Only while it faces the visitor, with its heels down. */
  spread(apart: number): boolean {
    if (!this.level || this.facing !== 'front' || this.heels) return false;
    this.apart = Math.min(1, Math.max(0, apart));
    if (this.apart > 0.93) this.apart = 1;
    if (this.apart < 0.05) this.apart = 0;
    return true;
  }
  /** Turn it to face the visitor or side on. It stands with its feet together to turn. */
  turn(facing: Facing): boolean {
    if (!this.level || facing === this.facing) return false;
    this.facing = facing;
    this.apart = 0;
    this.heels = false;
    return true;
  }
  /** Lift its heels or set them down: only side on, where the difference can be seen. */
  lift(up: boolean): boolean {
    if (!this.level || this.facing !== 'side' || up === this.heels) return false;
    this.heels = up;
    return true;
  }

  /** Tilt the board towards an angle. It stops at the angle where the figure goes over. */
  tilt(to: number): BoardEvent | null {
    if (this.down) return null;
    const c = this.critical;
    this.angle = Math.min(STANCE.most, Math.max(0, to));
    if (this.angle >= c) {
      this.angle = c;
      this.down = true;
      this.warned = false;
      const stand = this.stand;
      if (stand) this.fell[stand] = c;
      this.last = { stand, angle: c };
      return 'topple';
    }
    const near = this.reach > 0.8;
    const first = near && !this.warned;
    this.warned = near;
    return first ? 'edge' : null;
  }

  /** Stand the figure up again on a level board. */
  right(): void {
    this.down = false;
    this.angle = 0;
    this.warned = false;
  }
}
