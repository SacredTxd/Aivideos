// The misting window: how much of the water vapour trapped between the panes condenses on the cold outer
// pane, and what the bleed hole does about it. Pure numbers, no 3D, so the unit tests can check every figure.
//
// Air can hold only so much water vapour, and less the colder it is. The most it can hold is given by the
// saturation vapour pressure, here from the Magnus formula: 0.6112 exp(17.62 T / (243.12 + T)) kPa, T in °C.
// The air trapped in the gap is just saturated at its dew point (10 °C). Against a pane colder than that, the
// vapour that the air can no longer hold condenses on the pane; the fraction that can stay as vapour is
// saturation(pane) / saturation(dew point). So nothing condenses at 10 °C or above, about half has condensed
// at 0 °C and nearly all of it at -50 °C.
// With the bleed hole open, the gap's air is exchanged with the cabin's. As in the brief, the cabin's air is
// taken to be dry enough to keep the gap clear: the moisture in the gap falls away, and the mist with it.
import { FOGGY as F } from '../../data/plane/plane-foggy-windows';

/** Saturation vapour pressure of water at a temperature in degrees Celsius, in kilopascals (Magnus formula). */
export const saturation = (celsius: number): number => 0.6112 * Math.exp((17.62 * celsius) / (243.12 + celsius));

/** The fraction of the trapped water vapour that can stay as vapour beside a pane at this temperature. */
export const stillVapour = (celsius: number): number => Math.min(1, saturation(celsius) / saturation(F.dewPoint));

export type Weather = 'clear' | 'misting' | 'misted' | 'clearing';

export class FogModel {
  /** temperature of the outer pane, in degrees Celsius */
  pane: number = F.cabin;
  /** true while the stopper is in the bleed hole; the station starts with moist air trapped */
  plugged = true;
  /** water in the gap, vapour and mist together, as a fraction of what was trapped: 1 at the start */
  moisture = 1;
  /** water condensed on the pane, as a fraction of what was trapped */
  mist = 0;
  /** the pane's temperature when mist was first seen, or null */
  onset: number | null = null;
  /** the first find: the pane has misted up with the hole plugged */
  seenMist = false;
  /** the second find: the hole cleared the mist while the pane was still colder than the dew point */
  solved = false;
  /** degrees each second the buttons are changing the pane by; 0 when holding or when the hand has the valve */
  private auto = 0;

  get changing(): number {
    return this.auto;
  }

  /** Water vapour still moving freely in the gap, as a fraction of what was trapped. */
  get vapour(): number {
    return Math.max(0, this.moisture - this.mist);
  }

  get weather(): Weather {
    if (this.mist < 0.02) return 'clear';
    if (!this.plugged) return 'clearing';
    return this.mist >= F.goalMist ? 'misted' : 'misting';
  }

  /** The hand turned the valve: change the pane's temperature by this many degrees. */
  chill(degrees: number): void {
    this.auto = 0;
    this.pane = Math.min(F.cabin, Math.max(F.coldest, this.pane + degrees));
  }

  /** The buttons: colder (-1), warmer (1) or hold (0). */
  setAuto(direction: -1 | 0 | 1): void {
    this.auto = direction * F.rate;
  }

  setPlugged(on: boolean): void {
    this.plugged = on;
  }

  /** Seal moist air in the gap again, as at the start. */
  trapMoistAir(): void {
    this.plugged = true;
    this.moisture = 1;
  }

  step(dt: number): void {
    if (this.auto) {
      this.pane = Math.min(F.cabin, Math.max(F.coldest, this.pane + this.auto * dt));
      if (this.pane <= F.coldest || this.pane >= F.cabin) this.auto = 0;
    }
    // with the hole open the gap's moist air is exchanged for the cabin's dry air
    if (!this.plugged) this.moisture *= Math.exp(-dt / 1.6);
    if (this.moisture < 0.002) this.moisture = 0;
    // vapour beyond what the air beside the pane can hold condenses; mist evaporates again when there is room
    const want = Math.max(0, this.moisture - stillVapour(this.pane));
    this.mist += (want - this.mist) * (1 - Math.exp(-dt / (want > this.mist ? 0.35 : 0.6)));
    if (this.mist < 0.001) this.mist = 0;
    this.mist = Math.min(this.mist, this.moisture);

    if (this.plugged && this.onset === null && this.mist > 0.01) this.onset = this.pane;
    if (this.plugged && this.mist >= F.goalMist) this.seenMist = true;
    if (this.seenMist && !this.plugged && this.mist <= F.goalClear && this.pane < F.dewPoint) this.solved = true;
  }
}
