// The physics of the Space radio station. Pure numbers, no 3D, so the unit tests can check every figure.
//
// The pump: each stroke lets the air in the jar spread into the jar and the pump's cylinder together, then
// pushes the cylinder's share outside. So each stroke leaves the fraction V ÷ (V + v) of the air: with a
// 12 litre jar and a 6 litre cylinder, two-thirds. The pressure falls in the same proportion (the temperature
// stays the same).
//
// The sound: taken to be as loud as the fraction of the air that is left. With no particles there is nothing
// to pass on the vibrations, and with all the air back the bell is as loud as at the start.
//
// The radio signal: an electromagnetic wave, so the air makes no difference to it. The lamp lights whenever
// the key is down.
import { RADIO } from '../../data/rocket/rocket-space-radio';

/** The fraction of the air that one stroke of the pump leaves in the jar. */
export const STROKE = RADIO.jarVolume / (RADIO.jarVolume + RADIO.strokeVolume);

/** The fraction of the air left after a number of turns of the crank, starting from a full jar. */
export const airAfter = (turns: number): number => Math.max(RADIO.floor, STROKE ** turns);

/** How many turns of the crank bring a full jar down to a fraction of its air. */
export const turnsToReach = (fraction: number): number => Math.log(fraction) / Math.log(STROKE);

/** Time in seconds for a radio wave to cross a distance in metres, in a vacuum. */
export const travelTime = (metres: number): number => metres / RADIO.lightSpeed;

export class RadioModel {
  /** the fraction of the air left in the jar: 1 at the start */
  air = 1;
  /** how far the air valve is open: 0 shut, 1 fully open */
  valve = 0;
  keyDown = false;
  /** signals sent so far, and how many of those crossed the jar with the air pumped out */
  signals = 0;
  signalsInVacuum = 0;

  /** Turn the crank: `turns` may be a fraction of a turn. */
  crank(turns: number): void {
    if (turns <= 0) return;
    this.air = Math.max(RADIO.floor, this.air * STROKE ** turns);
  }

  /** Press or let go of the transmitter's key. */
  key(down: boolean): void {
    if (down && !this.keyDown) {
      this.signals += 1;
      if (this.quiet) this.signalsInVacuum += 1;
    }
    this.keyDown = down;
  }

  /** Air pressure in the jar, in kilopascals. */
  get pressure(): number {
    return RADIO.atmosphere * this.air;
  }

  /** How loud the bell sounds outside the jar: 1 with all the air in, 0 with none. */
  get loudness(): number {
    return this.air;
  }

  /** true while so little air is left that the bell can hardly be heard */
  get quiet(): boolean {
    return this.air <= RADIO.quiet;
  }

  /** The receiver's lamp: radio waves need no medium, so it lights whenever a signal is being sent. */
  get lamp(): boolean {
    return this.keyDown;
  }

  get solved(): boolean {
    return this.signalsInVacuum > 0;
  }

  step(dt: number): void {
    // an open valve lets the air outside push its way back in, fast at first and slower as the jar fills
    if (this.valve > 0.02) this.air += (1 - this.air) * (1 - Math.exp(-dt * 3 * this.valve));
    if (this.air > 0.999) this.air = 1;
  }
}
