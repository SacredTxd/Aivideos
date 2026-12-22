// Popping ears: the cabin air on one face of the eardrum, the air shut in the middle ear on the other, and the
// tube that joins the middle ear to the throat. Pure numbers, no 3D, so the unit tests can check every figure.
//
// Cabin: the pump handle takes the cabin from the pressure on the ground to the pressure it is held at for the
// cruise, the same two figures as the window station (about 101 kPa and 75 kPa).
// Middle ear: its air is shut in, so it keeps its pressure while the tube is closed. A swallow opens the tube
// for a moment; air then moves from the higher pressure to the lower until the two are equal.
// Eardrum: resultant force = pressure difference x area, from p = F/A.
import { EARS as E } from '../../data/plane/plane-popping-ears';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Cabin pressure in kilopascals for a pump handle position: 0 on the ground, 1 at cruising height. */
export const cabinAt = (climb: number): number => E.ground - clamp01(climb) * (E.ground - E.cruise);

/** Resultant force on the eardrum in newtons for a pressure difference in kilopascals: F = p x A. */
export const forceOnEardrum = (difference: number): number => Math.abs(difference) * 1000 * (E.eardrumArea / 10000);

/**
 * The force as the station shows it: worked from the pressure difference rounded to a whole kilopascal and
 * given to two decimal places, so the figures on the screen agree with each other.
 */
export const forceShown = (difference: number): number => Math.round(forceOnEardrum(Math.round(Math.abs(difference))) * 100) / 100;

export class EarModel {
  /** where the pump handle is: 0 on the ground, 1 at cruising height */
  climb = 0;
  /** pressure of the air in the middle ear, in kilopascals */
  middle: number = E.ground;
  /** the two finds: the ear was equalised by a swallow after a climb, and after a descent */
  poppedOnClimb = false;
  poppedOnDescent = false;
  /** which way the buttons are moving the handle: 1 climbing, -1 descending, 0 not at all */
  private auto: -1 | 0 | 1 = 0;
  /** seconds the tube stays open for */
  private open = 0;
  /** the pressure difference at the moment of the swallow, in kilopascals */
  private atSwallow = 0;

  get cabin(): number {
    return cabinAt(this.climb);
  }

  /** Middle ear minus cabin, in kilopascals: positive pushes the eardrum outwards, towards the ear canal. */
  get difference(): number {
    return this.middle - this.cabin;
  }

  /** How far the eardrum bulges: 1 fully outwards (towards the ear canal), -1 fully inwards, 0 flat. */
  get bulge(): number {
    return Math.max(-1, Math.min(1, this.difference / (E.ground - E.cruise)));
  }

  get tubeOpen(): boolean {
    return this.open > 0;
  }

  /** Air through the open tube: 1 leaving the middle ear for the throat, -1 entering it, 0 none. */
  get flow(): -1 | 0 | 1 {
    if (!this.tubeOpen || Math.abs(this.difference) < 0.05) return 0;
    return this.difference > 0 ? 1 : -1;
  }

  get moving(): -1 | 0 | 1 {
    return this.auto;
  }

  /** true while the pressure difference is large enough to stretch the eardrum noticeably */
  get stretched(): boolean {
    return Math.abs(this.difference) >= E.goalDifference;
  }

  get solved(): boolean {
    return this.poppedOnClimb && this.poppedOnDescent;
  }

  /** The hand moved the pump handle by this fraction of its travel (positive pulls it out: a climb). */
  move(fraction: number): void {
    this.auto = 0;
    this.climb = clamp01(this.climb + fraction);
  }

  /** The buttons: climb (1), descend (-1) or stop (0). */
  setAuto(direction: -1 | 0 | 1): void {
    this.auto = direction;
  }

  /** Swallow: the tube opens for a moment. Returns the pressure difference there was, in kilopascals. */
  swallow(): number {
    const d = this.difference;
    if (!this.tubeOpen) this.atSwallow = d;
    this.open = E.swallowTime;
    return d;
  }

  step(dt: number): void {
    if (this.auto) {
      this.climb = clamp01(this.climb + (this.auto * dt) / E.travelTime);
      if (this.climb <= 0 || this.climb >= 1) this.auto = 0;
    }
    if (this.open > 0) {
      const d = this.cabin - this.middle;
      this.middle = Math.abs(d) < 0.05 ? this.cabin : this.middle + d * (1 - Math.exp(-dt / E.equaliseTime));
      this.open = Math.max(0, this.open - dt);
      if (this.middle === this.cabin) {
        if (this.atSwallow >= E.goalDifference) this.poppedOnClimb = true;
        if (this.atSwallow <= -E.goalDifference) this.poppedOnDescent = true;
        this.atSwallow = 0;
      }
    }
  }
}
