// The tuina practice bag as plain numbers, with nothing drawn.
//
// The model, and what it leaves out:
// - Pressure = force ÷ area of contact, with each wooden hand touching the bag over its whole area at once.
// - The push on the dial is the hand's push alone: the scale reads zero with the bag on it, and the wooden hands
//   are held by the student, so their weight is left out.
// - How deep a hand sinks grows with the pressure. The depths are chosen to look right for a firm bag of rice; they
//   are only shown, never given as figures.
// - The hand is steadied: a pull of the pointer anywhere near the mark is taken as a push of exactly 40 N.
import { TUINA } from '../../data/tcm/tcm-tuina';

export type Press = 'palm' | 'elbow' | 'thumb';
export type Tool = Press | 'fist';
export const TOOLS: Tool[] = ['palm', 'elbow', 'thumb', 'fist'];
export const isPress = (t: Tool | null): t is Press => t !== null && t !== 'fist';

/** An area in square centimetres as square metres: 1 m² is 10 000 cm². */
export const squareMetres = (cm2: number): number => cm2 / 10_000;
/** Pressure in pascals of a push in newtons over an area in square centimetres (p = F ÷ A). */
export const pressure = (force: number, cm2: number): number => (force * 10_000) / cm2;

/** The push that a pull of the pointer gives. Within `wide` newtons of the mark it settles on the mark, so that a push that counts is always exactly 40 N. */
export function steady(raw: number, wide = 7): number {
  const T = TUINA.target;
  const lo = T - wide;
  const hi = T + wide;
  if (raw <= 0) return 0;
  const edge = TUINA.band + 1;
  if (raw < lo) return (raw * (T - edge)) / lo;
  if (raw <= hi) return T;
  return Math.min(TUINA.full, T + edge + (raw - hi));
}

/** How far a hand sinks into the bag, in metres (a drawing, not a measurement): deeper for a greater pressure. */
export function dent(tool: Tool, force: number): number {
  if (force <= 0) return 0;
  // the back of the hand rolls on about as much of the bag as the palm covers
  const p = pressure(force, tool === 'fist' ? 60 : TUINA.area[tool]);
  return Math.min(0.066, 0.0075 * (p / 4000) ** 0.6);
}

export type TuinaEvent = 'held' | 'mark' | 'roll' | 'rolled' | 'missed';

export class TuinaModel {
  /** the hand on the bag, or null */
  tool: Tool | null = null;
  /** the push on the bag now, in newtons */
  force = 0;
  /** seconds the push has been on the mark without a break */
  held = 0;
  /** which hands have held the mark */
  readonly done: Record<Press, boolean> = { palm: false, elbow: false, thumb: false };
  /** the last side the rolling hand reached: −1 left, 1 right */
  private side = 0;
  private clock = 0;
  /** how many times the rolling hand has reached a side with the push in the band */
  private turns = 0;
  /** when it did, since the last rest: for the pace */
  private times: number[] = [];
  private onMark = false;

  /** What the dial shows: whole newtons. */
  get reading(): number {
    return Math.round(this.force);
  }
  get inBand(): boolean {
    return Math.abs(this.force - TUINA.target) <= (this.tool === 'fist' ? TUINA.rollBand : TUINA.band);
  }
  /** the pressure under the hand now, in pascals, worked from the reading */
  get pressure(): number {
    return isPress(this.tool) ? pressure(this.reading, TUINA.area[this.tool]) : 0;
  }
  /** a roll is there and back: two sides */
  get rolls(): number {
    return Math.min(TUINA.rolls, Math.floor(this.turns / 2));
  }
  /** the student's own pace, in rolls a minute, over up to the last four rolls; null until there is one to measure */
  get pace(): number | null {
    const t = this.times;
    if (t.length < 3) return null;
    const n = Math.min(8, t.length - 1);
    const span = t[t.length - 1] - t[t.length - 1 - n];
    return span > 0 ? (60 * (n / 2)) / span : null;
  }
  /** what to do now */
  get stage(): 'palm' | 'thumb' | 'roll' | 'done' {
    if (!this.done.palm) return 'palm';
    if (!this.done.thumb) return 'thumb';
    return this.rolls < TUINA.rolls ? 'roll' : 'done';
  }
  get solved(): boolean {
    return this.stage === 'done';
  }

  /** Put a hand on the bag, or take it off. */
  fit(tool: Tool | null): void {
    if (tool === this.tool) return;
    this.tool = tool;
    this.force = 0;
    this.held = 0;
    this.side = 0;
    this.onMark = false;
  }

  push(force: number): void {
    this.force = this.tool ? Math.min(TUINA.full, Math.max(0, force)) : 0;
  }

  /** The rolling hand has reached a side: −1 left, 1 right. Rolls count from the first side reached, with the push in the band. */
  roll(side: -1 | 1): TuinaEvent | null {
    if (this.tool !== 'fist' || side === this.side) return null;
    this.side = side;
    if (!this.inBand) return 'missed';
    // a rest of more than two seconds starts the timing again, but keeps the rolls
    if (this.times.length && this.clock - this.times[this.times.length - 1] > 2) this.times = [];
    this.times.push(this.clock);
    const before = this.rolls;
    this.turns += 1;
    if (this.rolls === before) return null;
    return this.rolls === TUINA.rolls && before < TUINA.rolls ? 'rolled' : 'roll';
  }

  step(dt: number): TuinaEvent[] {
    const events: TuinaEvent[] = [];
    this.clock += dt;
    const on = this.tool !== null && this.inBand;
    if (on && !this.onMark) events.push('mark');
    this.onMark = on;
    if (!isPress(this.tool)) return events;
    if (!on) this.held = 0;
    else if (!this.done[this.tool]) {
      this.held += dt;
      if (this.held >= TUINA.hold) {
        this.done[this.tool] = true;
        events.push('held');
      }
    }
    return events;
  }
}
