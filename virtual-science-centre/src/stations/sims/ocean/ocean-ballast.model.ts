// Ballast tanks: the forces on a submarine as water is let into its tanks and blown out again, and how its
// depth changes. Pure numbers, no 3D, so the unit tests can check every figure the station shows.
//
// Downwards is positive for depth and speed. Three forces act once the submarine is under water and moving:
// its weight (down), the upward force of the water (upthrust) and the resistance of the water, which acts
// against the motion.
import { BALLAST } from '../../data/ocean/ocean-ballast';

/** Weight of the submarine with a mass of seawater in its ballast tanks, in newtons: W = mg. */
export const weightOf = (ballast: number): number => (BALLAST.emptyMass + ballast) * BALLAST.g;

/** The upward force of the water on the submarine when it is fully under water, in newtons: ρVg (enrichment). */
export const UPTHRUST = BALLAST.density * BALLAST.volume * BALLAST.g;

/** The mass of seawater in the tanks at which the weight equals the upward force, in kilograms. */
export const HOVER_BALLAST = UPTHRUST / BALLAST.g - BALLAST.emptyMass;

/** A force as the labels show it, in kilonewtons to one decimal place, without its direction. */
export const kN = (newtons: number): string => `${(Math.round(Math.abs(newtons) / 100) / 10).toFixed(1)} kN`;

export type BallastState = 'floating' | 'sinking' | 'rising' | 'hovering' | 'bottom';

export class BallastModel {
  /** seawater in the ballast tanks, in kg */
  ballast = 0;
  /** depth of the submarine, in metres: 0 with its top at the surface */
  depth = 0;
  /** speed, in m/s: positive is downwards */
  speed = 0;
  /** 0 = sink, 1 = hover between the marked depths, 2 = rise to the surface, 3 = done */
  step: 0 | 1 | 2 | 3 = 0;
  /** how long it has hovered between the marked depths, in seconds */
  hovered = 0;

  get solved(): boolean {
    return this.step === 3;
  }
  /** how full the tanks are, from 0 to 1 */
  get fill(): number {
    return this.ballast / BALLAST.tankMass;
  }
  get weight(): number {
    return weightOf(this.ballast);
  }
  get atSurface(): boolean {
    return this.depth <= 0;
  }
  get onBottom(): boolean {
    return this.depth >= BALLAST.floor;
  }
  /**
   * The upward force of the water, in newtons. Fully under water it is always the same. A submarine that
   * floats at the surface sits higher in the water, so the water pushes up on it only as hard as it weighs.
   */
  get upward(): number {
    return this.atSurface && this.weight <= UPTHRUST ? this.weight : UPTHRUST;
  }
  /** The resistance of the water, in newtons: positive when it acts downwards (the submarine is rising). */
  get resistance(): number {
    return -BALLAST.resistance * this.speed;
  }
  /** The push of the sea bed on a submarine resting on it, in newtons (upwards). */
  get support(): number {
    return this.onBottom && this.speed === 0 ? Math.max(0, this.weight - UPTHRUST) : 0;
  }
  /** The resultant force, in newtons: positive is downwards. */
  get resultant(): number {
    return this.weight - this.upward + this.resistance - this.support;
  }
  /** weight minus the upward force of the water, in newtons: what the student changes with the tanks */
  get excess(): number {
    return this.weight - this.upward;
  }
  get inBand(): boolean {
    return this.depth >= BALLAST.band[0] && this.depth <= BALLAST.band[1];
  }
  get state(): BallastState {
    if (this.atSurface && this.speed === 0) return 'floating';
    if (this.onBottom && this.speed === 0) return 'bottom';
    if (Math.abs(this.speed) < 0.03 && Math.abs(this.excess) < 1) return 'hovering';
    return this.speed > 0 ? 'sinking' : 'rising';
  }

  /** Let seawater into the tanks (kg). They stop at full. */
  flood(kg: number): void {
    this.ballast = Math.min(BALLAST.tankMass, this.ballast + Math.max(0, kg));
  }

  /** Blow seawater out of the tanks with compressed air (kg). They stop at empty. */
  blow(kg: number): void {
    this.ballast = Math.max(0, this.ballast - Math.max(0, kg));
  }

  update(dt: number): void {
    const mass = BALLAST.emptyMass + this.ballast;
    // resultant force = weight - upward force - resistance; acceleration = resultant force / mass
    const force = this.weight - UPTHRUST - BALLAST.resistance * this.speed;
    this.speed += (force / mass) * dt;
    this.depth += this.speed * dt;
    if (this.depth <= 0) {
      // at the surface it can go no higher: it floats
      this.depth = 0;
      if (this.speed < 0 || this.weight <= UPTHRUST) this.speed = 0;
    } else if (this.depth >= BALLAST.floor) {
      this.depth = BALLAST.floor;
      if (this.speed > 0 || this.weight >= UPTHRUST) this.speed = 0;
    }

    if (this.step === 0 && this.depth > BALLAST.sinkDepth) this.step = 1;
    if (this.step === 1) {
      if (this.inBand && Math.abs(this.speed) < BALLAST.hoverSpeed) this.hovered += dt;
      else this.hovered = 0;
      if (this.hovered >= BALLAST.hoverSeconds) this.step = 2;
    }
    if (this.step === 2 && this.atSurface) this.step = 3;
  }
}
