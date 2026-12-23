// The fractionating column: a model of the furnace, the temperatures up the column, the draw-off taps, the
// board of uses and the last question. Pure, no 3D, so the unit tests can check every figure and message.
//
// What is simplified, and said to be so:
//   - the temperature at each draw-off is the lower end of that fraction's typical boiling range, so a fraction
//     condenses at the first level, going up, that is no hotter than its boiling points;
//   - while the furnace warms up, every level warms in step from the air's temperature to its working
//     temperature, and nothing is drawn off until the crude oil is at its working temperature (about 400 °C);
//   - how long a flask takes to fill only shows how runny the fraction is.
import { COLUMN_RUN, FRACTIONS, NEED, USE_ORDER, boils } from '../../data/chem/chem-fractions';

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const cap = (word: string): string => word[0].toUpperCase() + word.slice(1);

/** how fast the furnace follows its fuel valve: the share of its full heat gained each second */
export const HEAT_RATE = 0.22;
/** the fraction asked about at the end is the first of these that was not collected */
const ASK_ORDER = [3, 2, 4, 1, 5, 6, 0];

/** Temperature of the crude oil leaving the furnace, in °C, for a heat from 0 (cold) to 1 (working). */
export const furnaceTemp = (heat: number): number => COLUMN_RUN.room + (COLUMN_RUN.furnace - COLUMN_RUN.room) * clamp(heat, 0, 1);
/** Temperature of the column at fraction `f`'s draw-off, in °C. */
export const trayTemp = (f: number, heat: number): number => COLUMN_RUN.room + (FRACTIONS[f].tray - COLUMN_RUN.room) * clamp(heat, 0, 1);

/**
 * Where a vapour whose lowest boiling point is `low` °C comes off: the first draw-off, going up from the
 * bottom, that is no hotter than that. Returns the fraction's place counted from the top (0) to the bottom (6).
 */
export function comesOffAt(low: number): number {
  for (let f = FRACTIONS.length - 1; f > 0; f--) if (FRACTIONS[f].tray <= low) return f;
  return 0;
}

/** The level of fraction `f`, counted from the bottom of the column: 1 (bitumen) to 7 (petroleum gas). */
export const levelOf = (f: number): number => FRACTIONS.length - f;
/** The fraction drawn off at a level. */
export const fractionAt = (level: number): number => FRACTIONS.length - level;

export type Stage = 'collect' | 'ask' | 'done';

export class ColumnModel {
  /** the furnace's fuel valve: 0 shut, 1 fully open */
  valve = 0;
  /** how hot the furnace is, 0 to 1 */
  heat = 0;
  /** where the student is: 0 on the ground by the furnace, 1 to 7 at a draw-off level */
  at = 0;
  /** the fraction whose tap is open, or -1 */
  tap = -1;
  /** how full each sample flask is, 0 to 1 */
  fill = FRACTIONS.map(() => 0);
  /** flasks that have been put on the right use */
  matched = FRACTIONS.map(() => false);
  /** the fraction the last question asks about, or -1 */
  asked = -1;
  answered = false;
  message = '';
  /** counts wrong tries, for the sound of each */
  refused = 0;

  get running(): boolean {
    return this.heat >= 1 - 1e-9;
  }

  /** temperature of the crude oil, in °C, to the nearest 5 */
  get crude(): number {
    return Math.round(furnaceTemp(this.heat) / 5) * 5;
  }

  collected(f: number): boolean {
    return this.fill[f] >= 1;
  }

  get count(): number {
    return this.fill.filter((v) => v >= 1).length;
  }

  /** flasks that are full but not yet on their use */
  get waiting(): number[] {
    return FRACTIONS.map((_, f) => f).filter((f) => this.collected(f) && !this.matched[f]);
  }

  get stage(): Stage {
    return this.answered ? 'done' : this.asked >= 0 ? 'ask' : 'collect';
  }

  get solved(): boolean {
    return this.answered;
  }

  setValve(opening: number): void {
    this.valve = clamp(opening, 0, 1);
    if (this.valve < 0.03) this.valve = 0;
    if (this.valve > 0.97) this.valve = 1;
  }

  go(level: number): void {
    this.at = clamp(Math.round(level), 0, FRACTIONS.length);
  }

  /** Open the tap of fraction `f`. */
  openTap(f: number): boolean {
    if (this.stage !== 'collect') return false;
    if (!this.running) {
      this.message = `Nothing comes off yet: the crude oil is only at ${this.crude} °C. Open the fuel valve fully and let the furnace heat it to about ${COLUMN_RUN.furnace} °C.`;
      this.refused++;
      return false;
    }
    if (this.collected(f)) {
      this.message = `This flask is already full of ${FRACTIONS[f].name}.`;
      return false;
    }
    this.tap = f;
    this.message = '';
    return true;
  }

  closeTap(): void {
    this.tap = -1;
  }

  update(dt: number): void {
    this.heat = this.heat < this.valve ? Math.min(this.valve, this.heat + HEAT_RATE * dt) : Math.max(this.valve, this.heat - HEAT_RATE * dt);
    const f = this.tap;
    if (f < 0 || !this.running) return;
    this.fill[f] = Math.min(1, this.fill[f] + dt / FRACTIONS[f].seconds);
    if (this.fill[f] < 1) return;
    this.tap = -1;
    const x = FRACTIONS[f];
    this.message = `${cap(x.name)}: ${x.look}. It comes off where the column is at about ${x.tray} °C.`;
    if (this.count === NEED) this.message += ` That is ${NEED} flasks: carry them to the sample bench when you are ready.`;
  }

  /** Put the flask of fraction `f` on tile `tile` of the board of uses. */
  match(f: number, tile: number): boolean {
    if (this.stage !== 'collect' || !this.collected(f) || this.matched[f]) return false;
    const x = FRACTIONS[f];
    if (USE_ORDER[tile] !== f) {
      // (nothing is said about what the fraction is not used for: kerosene is also a fuel for cooking, and diesel for cars)
      this.message = `Not that one: on this board that use belongs to another fraction. Try another use for ${x.name}.`;
      this.refused++;
      return false;
    }
    this.matched[f] = true;
    this.message = `Yes. ${cap(x.name)}: ${x.use}.`;
    if (this.count >= NEED && this.waiting.length === 0) {
      this.asked = ASK_ORDER.find((k) => !this.collected(k)) ?? ASK_ORDER[0];
      this.tap = -1;
      this.message += ' Every flask is on its use: now one more question, back at the column.';
    } else if (this.waiting.length === 0) this.message += ` Fill ${NEED - this.count} more at the column.`;
    return true;
  }

  /** Answer the last question: the named fraction comes off at fraction `f`'s level. */
  answer(f: number): boolean {
    if (this.stage !== 'ask') return false;
    const x = FRACTIONS[this.asked];
    if (f === this.asked) {
      this.answered = true;
      this.message =
        x.low === null
          ? `Yes. ${cap(x.name)} boils ${boils(x)}: it is still a gas at the top of the column, and leaves there.`
          : x.high === null
            ? `Yes. ${cap(x.name)} boils ${boils(x)}, so it never becomes a vapour: it is left at the bottom.`
            : `Yes. ${cap(x.name)} boils at ${boils(x)}, so it condenses at the first level, going up, that is cool enough: about ${x.tray} °C.`;
      return true;
    }
    this.refused++;
    if (f < this.asked)
      this.message =
        x.high === null
          ? `Too high. ${cap(x.name)} boils ${boils(x)}, hotter than any part of the column, so it cannot rise as a vapour at all.`
          : `Too high. On its way up, the vapour of ${x.name} first meets a level cool enough for it to condense lower down, at about ${x.tray} °C.`;
    else this.message = `Too low. This level is at about ${FRACTIONS[f].tray} °C, too hot for ${x.name} to condense (it boils ${x.low !== null ? 'at ' : ''}${boils(x)}), so here it is still a vapour and keeps rising.`;
    return false;
  }
}
