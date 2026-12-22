// The window with the tiny hole: pressures either side of each pane, and the forces they cause. Pure numbers,
// no 3D, so the unit tests can check every figure the station shows.
//
// Outside air: the standard atmosphere below 11 km, p = p0 (1 - 0.0000225577 h)^5.25588, which gives 101.3 kPa
// at sea level and about 23 kPa at 11 000 m (the brief's figures).
// Cabin: follows the outside air down to 75 kPa (reached near 2500 m) and is then held there, so the brief's
// "the cabin stays near 75 kPa" is true for the whole cruise and the cabin is never above ground pressure.
// Air gap: at cabin pressure while the hole is open. With the hole plugged the gap's air is trapped: its
// volume and temperature stay the same here, so it keeps the pressure it had when the stopper went in.
// Resultant force on a pane = (pressure on one side - pressure on the other) x area, from p = F/A.
import { WINDOW_HOLE as W } from '../../data/plane/plane-window-hole';

/** Pressure of the outside air at a height in metres, in kilopascals. */
export const outsidePressure = (height: number): number => W.seaLevel * (1 - 2.25577e-5 * height) ** 5.25588;

/** Pressure in the cabin when the plane is at a height in metres, in kilopascals. */
export const cabinPressure = (height: number): number => Math.max(W.cabinMin, outsidePressure(height));

/** Force in newtons from a pressure difference in kilopascals across one pane: F = p x A. */
export const forceOnPane = (difference: number): number => difference * 1000 * W.paneArea;

/**
 * The force as the station shows it: worked from the pressure difference rounded to a whole kilopascal, so a
 * student who multiplies the figures on the screen gets the figure on the screen.
 */
export const forceShown = (difference: number): number => Math.round(forceOnPane(Math.round(difference)));

export class WindowModel {
  /** height of the plane, in metres */
  altitude = 0;
  /** true while the stopper is in the bleed hole */
  plugged = false;
  /** pressure in the gap between the outer and middle panes, in kilopascals */
  gap: number = W.seaLevel;
  /** the first find: been to cruising height with the hole open */
  seenCruise = false;
  /** the second find: seen a load on the middle pane with the hole plugged */
  seenMoved = false;
  /** metres each second the buttons are climbing at; 0 when holding or when the hand has the wheel */
  private auto = 0;

  get outside(): number {
    return outsidePressure(this.altitude);
  }

  get cabin(): number {
    return cabinPressure(this.altitude);
  }

  /** Pressure difference across the outer pane, in kilopascals: positive pushes the pane outwards. */
  get outerLoad(): number {
    return this.gap - this.outside;
  }

  /** Pressure difference across the middle pane, in kilopascals: positive pushes it outwards (towards the gap). */
  get middleLoad(): number {
    return this.cabin - this.gap;
  }

  get solved(): boolean {
    return this.seenCruise && this.seenMoved;
  }

  get climbing(): number {
    return this.auto;
  }

  /** The hand turned the wheel: change the height by this many metres. */
  climb(metres: number): void {
    this.auto = 0;
    this.altitude = Math.min(W.cruise, Math.max(0, this.altitude + metres));
  }

  /** The buttons: climb (1), descend (-1) or hold the height (0). */
  setAuto(direction: -1 | 0 | 1): void {
    this.auto = direction * W.climbRate;
  }

  setPlugged(on: boolean): void {
    this.plugged = on;
  }

  step(dt: number): void {
    if (this.auto) {
      this.altitude = Math.min(W.cruise, Math.max(0, this.altitude + this.auto * dt));
      if (this.altitude <= 0 || this.altitude >= W.cruise) this.auto = 0;
    }
    if (!this.plugged) {
      // air flows through the hole until the gap matches the cabin; the hole is small, so it takes a moment
      const d = this.cabin - this.gap;
      this.gap = Math.abs(d) < 0.05 ? this.cabin : this.gap + d * (1 - Math.exp(-dt / 0.2));
    }
    if (!this.plugged && this.altitude >= W.goalAltitude && Math.abs(this.middleLoad) < 0.5) this.seenCruise = true;
    if (this.plugged && Math.abs(this.middleLoad) >= W.goalLoad) this.seenMoved = true;
  }
}
