// The amylase bench. Pure: no three.js, so the unit tests can work it.
//
// A model. Three tubes of starch solution stand in water baths at 5 °C, 37 °C and 80 °C. When amylase is
// added, the starch in each tube is digested at a steady rate that depends on the temperature of the bath:
// fastest at the optimum (37 °C), a tenth as fast at 5 °C, and not at all at 80 °C, where the enzyme is
// denatured as soon as it goes in. A denatured enzyme stays denatured when it is cooled; a cold enzyme is
// only slow, and works at full rate once it is warm. A drop of the mixture on iodine solution is blue-black
// while any starch is left and stays yellow-brown once it has gone.
// Beside the baths is a lock-and-key model: a starch piece fits the active site of amylase, a protein piece
// does not, and nothing fits the active site of amylase that has been heated.
import { ENZYME } from '../../data/body/body-enzymes';

export type Tube = 'cold' | 'warm' | 'hot';
export const TUBES: readonly Tube[] = ['cold', 'warm', 'hot'];
export const BATH: Record<Tube, number> = { cold: ENZYME.cold, warm: ENZYME.optimum, hot: ENZYME.hot };
export const TUBE_NAMES: Record<Tube, string> = { cold: `${ENZYME.cold} °C`, warm: `${ENZYME.optimum} °C`, hot: `${ENZYME.hot} °C` };

export type Iodine = 'blue-black' | 'yellow-brown';

/**
 * The model's curve: the fraction of a tube's starch that amylase digests each minute at a temperature in °C.
 * Below the optimum the rate falls tenfold for every ENZYME.tenfold degrees; above it the rate falls in a
 * straight line to nothing at the temperature where the enzyme is denatured.
 */
export function rateAt(temperature: number): number {
  const top = 1 / ENZYME.warmTime;
  if (temperature >= ENZYME.denatures) return 0;
  if (temperature > ENZYME.optimum) return (top * (ENZYME.denatures - temperature)) / (ENZYME.denatures - ENZYME.optimum);
  return top * Math.pow(10, (temperature - ENZYME.optimum) / ENZYME.tenfold);
}

/** Minutes for all the starch in a fresh tube to be digested at a steady temperature; Infinity if it never is. */
export const timeToDigest = (temperature: number): number => (rateAt(temperature) > 0 ? 1 / rateAt(temperature) : Infinity);

/** What a drop of the mixture does to iodine solution. */
export const iodine = (starch: number): Iodine => (starch > 1e-6 ? 'blue-black' : 'yellow-brown');

/** How many times as fast one reaction is as another, from the times each takes to finish. */
export const timesAsFast = (slowMinutes: number, fastMinutes: number): number => slowMinutes / fastMinutes;

class TubeState {
  /** the fraction of the starch that is left */
  starch = 1;
  denatured = false;
  constructor(public temperature: number) {}
  step(minutes: number): void {
    if (this.temperature >= ENZYME.denatures) this.denatured = true;
    const rate = this.denatured ? 0 : rateAt(this.temperature);
    this.starch = Math.max(0, this.starch - rate * minutes);
  }
}

export type Piece = 'starch' | 'protein';
export type Site = 'amylase' | 'heated';
/** the three things to try on the lock-and-key model */
export type Trial = 'starch' | 'protein' | 'heated';
/** Only starch fits, and only the active site of amylase that has not been heated. */
export const fits = (piece: Piece, site: Site): boolean => piece === 'starch' && site === 'amylase';

export type Refusal = 'not-started' | 'tested' | 'move-both' | 'finished';
export type TestResult = { ok: true; stage: 'first' | 'moved'; minute: number; colour: Iodine } | { ok: false; why: Refusal };

const firstClear = (row: (Iodine | null)[]): number => row.findIndex((c) => c === 'yellow-brown');
const testedFrom = (row: (Iodine | null)[], minute: number): boolean => row.some((c, i) => c !== null && i >= minute);

export class EnzymeModel {
  started = false;
  /** minutes since the amylase was added; it stops at ENZYME.end */
  clock = 0;
  /** minutes since both tubes were lifted into the 37 °C bath; it stops at ENZYME.endMoved */
  clockMoved = 0;
  readonly tubes: Record<Tube, TubeState> = { cold: new TubeState(BATH.cold), warm: new TubeState(BATH.warm), hot: new TubeState(BATH.hot) };
  /** the spotting tile: for each tube, the colour of the drop tested in each minute (0 to ENZYME.end) */
  readonly tile: Record<Tube, (Iodine | null)[]> = { cold: this.blank(ENZYME.end), warm: this.blank(ENZYME.end), hot: this.blank(ENZYME.end) };
  /** the second tile, for the two tubes after they were moved (minutes 0 to ENZYME.endMoved) */
  readonly tileMoved: Record<'cold' | 'hot', (Iodine | null)[]> = { cold: this.blank(ENZYME.endMoved), hot: this.blank(ENZYME.endMoved) };
  readonly moved: Record<'cold' | 'hot', boolean> = { cold: false, hot: false };
  readonly tried: Record<Trial, boolean> = { starch: false, protein: false, heated: false };
  /** starch pieces the one model enzyme has digested */
  digested = 0;

  private blank(last: number): (Iodine | null)[] {
    return Array.from({ length: last + 1 }, () => null);
  }

  /** Add the amylase to the three tubes: the clock starts. */
  start(): void {
    if (this.started) return;
    this.started = true;
    for (const t of TUBES) this.tubes[t].step(0);
  }

  get bothMoved(): boolean {
    return this.moved.cold && this.moved.hot;
  }

  /** Let real seconds pass. The model's clocks run ENZYME.secondsPerMinute times faster than a real one. */
  advance(seconds: number): void {
    if (!this.started) return;
    const minutes = seconds / ENZYME.secondsPerMinute;
    if (this.clock < ENZYME.end) {
      const dt = Math.min(minutes, ENZYME.end - this.clock);
      this.clock = Math.min(ENZYME.end, this.clock + dt);
      // many small steps may stop a hair short of the end: the clock has stopped all the same
      if (this.clock > ENZYME.end - 1e-9) this.clock = ENZYME.end;
      for (const t of TUBES) this.tubes[t].step(dt);
    } else if (this.bothMoved && this.clockMoved < ENZYME.endMoved) {
      const dt = Math.min(minutes, ENZYME.endMoved - this.clockMoved);
      this.clockMoved = Math.min(ENZYME.endMoved, this.clockMoved + dt);
      if (this.clockMoved > ENZYME.endMoved - 1e-9) this.clockMoved = ENZYME.endMoved;
      for (const t of TUBES) this.tubes[t].step(dt);
    }
  }

  /** the whole minute a test made now is written against */
  get minute(): number {
    return Math.min(ENZYME.end, Math.floor(this.clock + 1e-9));
  }

  get minuteMoved(): number {
    return Math.min(ENZYME.endMoved, Math.floor(this.clockMoved + 1e-9));
  }

  /** Why a tube cannot be tested just now, or null if it can. */
  refusal(tube: Tube): Refusal | null {
    if (!this.started) return 'not-started';
    if (this.moved.cold || this.moved.hot) {
      if (tube === 'warm') return 'finished';
      if (!this.bothMoved) return 'move-both';
      return this.tileMoved[tube][this.minuteMoved] !== null ? 'tested' : null;
    }
    return this.tile[tube][this.minute] !== null ? 'tested' : null;
  }

  /** Put a drop from a tube on the iodine in this minute's well. One test a tube each minute. */
  test(tube: Tube): TestResult {
    const why = this.refusal(tube);
    if (why) return { ok: false, why };
    const colour = iodine(this.tubes[tube].starch);
    if (this.bothMoved && tube !== 'warm') {
      const m = this.minuteMoved;
      this.tileMoved[tube][m] = colour;
      return { ok: true, stage: 'moved', minute: m, colour };
    }
    const m = this.minute;
    this.tile[tube][m] = colour;
    return { ok: true, stage: 'first', minute: m, colour };
  }

  /**
   * The fastest tube is found once the 37 °C tube has tested yellow-brown and the other two have each been
   * tested in that minute or later, so that all three are compared after the same time.
   */
  get fastestFound(): boolean {
    const at = firstClear(this.tile.warm);
    return at >= 0 && testedFrom(this.tile.cold, at) && testedFrom(this.tile.hot, at);
  }

  /** The two tubes may be lifted into the 37 °C bath once the first clock has stopped and the tile has been read. */
  get canMove(): boolean {
    return this.clock >= ENZYME.end && this.fastestFound;
  }

  /** Lift the cold or the hot tube into the 37 °C bath. */
  move(tube: 'cold' | 'hot'): boolean {
    if (!this.canMove || this.moved[tube]) return false;
    this.moved[tube] = true;
    this.tubes[tube].temperature = BATH.warm;
    return true;
  }

  /** The cold tube has tested yellow-brown at 37 °C, and the tube that was hot has been tested in that minute or later. */
  get recoveryShown(): boolean {
    const at = firstClear(this.tileMoved.cold);
    return at >= 0 && testedFrom(this.tileMoved.hot, at);
  }

  /** Offer a piece to an active site on the lock-and-key model. */
  offer(piece: Piece, site: Site): boolean {
    const ok = fits(piece, site);
    if (site === 'amylase') this.tried[piece] = true;
    else if (piece === 'starch') this.tried.heated = true;
    if (ok) this.digested++;
    return ok;
  }

  get keysTried(): boolean {
    return this.tried.starch && this.tried.protein && this.tried.heated;
  }

  /** 0 add the amylase, 1 read the tile, 2 wait for the clock, 3 move the tubes, 4 test them, 5 the lock and key, 6 done */
  get step(): number {
    if (!this.started) return 0;
    if (!this.fastestFound) return 1;
    if (this.clock < ENZYME.end) return 2;
    if (!this.bothMoved) return 3;
    if (!this.recoveryShown) return 4;
    if (!this.keysTried) return 5;
    return 6;
  }

  get solved(): boolean {
    return this.fastestFound && this.recoveryShown && this.keysTried;
  }
}
