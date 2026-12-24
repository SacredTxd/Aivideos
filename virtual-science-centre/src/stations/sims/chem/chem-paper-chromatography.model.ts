// Paper chromatography: a start line drawn by hand, four spots, a paper hung so that only its edge is in the
// solvent, the solvent that climbs and takes each dye a fixed share of the way, a front that has to be marked before
// the paper dries, and the distances read off a ruler. No three.js here: chem-paper-chromatography.ts reads the
// hands and moves the exhibit.
//
// MODEL: every dye moves its Rf value times the distance of the solvent front above the start line, from the start.
// The front rises ever more slowly, as liquid does in paper (its speed is inversely proportional to its height above
// the liquid), but far faster than in a real beaker, and it waits at 10.0 cm above the line.
import { PAPER as P } from '../../data/chem/chem-paper-chromatography';

export type Tool = 'pencil' | 'pen';
export type Lane = 'G' | 'B' | 'Y' | 'R';
export type Dye = 'blue' | 'yellow' | 'red';
export type Target = 'front' | 'blue' | 'yellow';
export type Step = 'line' | 'spots' | 'hang' | 'dip' | 'run' | 'out' | 'mark' | 'ruler' | 'measure' | 'washed' | 'faded' | 'done';

export const LANES: readonly Lane[] = ['G', 'B', 'Y', 'R'];
export const TARGETS: readonly Target[] = ['front', 'blue', 'yellow'];
export const NAMES: Record<Lane, string> = { G: 'green ink', B: 'blue dye', Y: 'yellow dye', R: 'red dye' };

const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));

/** Rf value: the distance moved by the substance divided by the distance moved by the solvent front. */
export const rf = (substance: number, front: number): number => substance / front;
/** How far a dye has moved when the solvent front is this far above the start line, in cm. */
export const moved = (dye: Dye, front: number): number => P.rf[dye] * Math.max(0, front);

export class PaperModel {
  /** height of the start line above the bottom edge of the paper, in cm; null until it is drawn */
  line: number | null = null;
  readonly spots: Record<Lane, boolean> = { G: false, B: false, Y: false, R: false };
  place: 'board' | 'beaker' = 'board';
  /** how far the bottom edge is under the surface of the solvent, in cm (negative: above it) */
  dip: number = P.hung;
  /** height of the wet edge above the bottom edge of the paper, in cm */
  wet = 0;
  /** how dry the paper is again after it has come out, 0 to 1 */
  dry = 0;
  marked = false;
  /** height of the ruler's zero above the start line, in cm; null while it is not on the paper */
  ruler: number | null = null;
  readonly measured: Partial<Record<Target, number>> = {};
  washed = false;
  private under = 0;

  /** How far the solvent front is above the start line, in cm. */
  get front(): number {
    return this.line === null ? 0 : Math.max(0, this.wet - this.line);
  }
  /** The wet edge has come as far as it goes. */
  get full(): boolean {
    return this.front >= P.stop - 1e-6;
  }
  get next(): Lane | null {
    return LANES.find((l) => !this.spots[l]) ?? null;
  }
  get toMeasure(): Target | null {
    return TARGETS.find((t) => this.measured[t] === undefined) ?? null;
  }

  get step(): Step {
    if (this.washed) return 'washed';
    if (this.line === null) return 'line';
    if (this.next) return 'spots';
    if (this.place === 'beaker') return this.full ? 'out' : this.climbing ? 'run' : 'dip';
    if (!this.full) return 'hang';
    if (!this.marked) return this.dry >= 1 ? 'faded' : 'mark';
    if (!this.toMeasure) return 'done';
    return this.ruler === 0 ? 'measure' : 'ruler';
  }
  get solved(): boolean {
    return this.step === 'done';
  }
  /** The edge is in the solvent and the start line is above it. */
  get climbing(): boolean {
    return this.place === 'beaker' && this.line !== null && this.dip >= P.touch && this.dip < this.line - 0.05;
  }

  /** Draw the start line. Null when it is drawn, or why not. */
  drawLine(tool: Tool, height: number): string | null {
    if (tool === 'pen') return 'Ink dissolves in the solvent. The line would run up the paper with the dyes. Use the pencil.';
    if (this.line !== null) return 'The start line is drawn already.';
    if (height < P.low) return 'Too low. The solvent has to touch the edge of the paper and still stay below this line.';
    if (height > P.high) return 'Too high. The dyes need room to climb. Draw the line about 2 cm from the bottom edge.';
    this.line = P.line;
    return null;
  }

  /** Touch a sample to a mark on the start line. */
  spot(sample: Lane, lane: Lane | null): string | null {
    if (this.line === null) return 'Draw the start line first. It shows where every dye begins.';
    if (this.place !== 'board' || this.wet > 0) return 'The solvent is already on the paper.';
    if (this.spots[sample]) return `The ${NAMES[sample]} has its spot already.`;
    if (lane !== sample) return `The ${NAMES[sample]} goes on the mark with its own letter, ${sample}. Otherwise nobody can tell which spot is which.`;
    this.spots[sample] = true;
    return null;
  }

  hang(): string | null {
    if (this.line === null) return 'Draw the start line and put the spots on it first.';
    if (this.next) return `The ${NAMES[this.next]} has no spot yet.`;
    if (this.place === 'beaker' || this.full) return 'The paper has had its turn in the beaker.';
    this.place = 'beaker';
    this.dip = P.hung;
    return null;
  }

  /** Lower the paper (more) or raise it (less), in cm. */
  setDip(cm: number): void {
    if (this.place === 'beaker' && !this.full && !this.washed) this.dip = clamp(cm, P.hung, P.deep);
  }

  /** Lift the paper out. */
  takeOut(): string | null {
    if (this.place !== 'beaker') return 'The paper is not in the beaker.';
    if (!this.full) return this.climbing ? 'The dyes are still close together. Let the solvent climb almost to the top.' : 'The solvent has not climbed the paper yet.';
    this.place = 'board';
    this.dry = 0;
    return null;
  }

  /** Draw a pencil line along the wet edge, at this height above the bottom edge of the paper. */
  markFront(tool: Tool, height: number): string | null {
    if (this.step !== 'mark') return this.step === 'faded' ? 'The paper is dry. The solvent front cannot be seen any more.' : 'There is no solvent front to mark now.';
    if (tool === 'pen') return 'Use the pencil. The paper is still wet and ink would run.';
    if (Math.abs(height - this.wet) > P.near) return 'That is not the solvent front. Draw along the top edge of the wet part.';
    this.marked = true;
    return null;
  }

  /** Lay the ruler beside the spots, with its zero this far above the start line. */
  layRuler(zero: number): string | null {
    if (!this.marked) return 'Mark the solvent front first.';
    this.ruler = Math.abs(zero) < P.snap ? 0 : zero;
    return this.ruler === 0 ? null : 'Slide the zero of the ruler onto the start line. Every distance is measured from there.';
  }

  /** What lies at this reading of the ruler, and how far it is above the start line. */
  at(reading: number): Target | null {
    const height = reading + (this.ruler ?? 0);
    return TARGETS.find((t) => Math.abs(height - this.distance(t)) < P.aim) ?? null;
  }
  distance(t: Target): number {
    return t === 'front' ? this.front : moved(t, this.front);
  }

  /** Write down the distance the red line is at. */
  read(reading: number): string | null {
    if (this.ruler === null) return 'Lay the ruler on the paper first.';
    if (this.ruler !== 0) return 'The zero of the ruler is not on the start line, so this reading would be wrong.';
    const t = this.at(reading);
    if (!t) return 'Nothing to measure there. Put the red line on the pencil line at the front, or through the middle of a spot.';
    this.measured[t] = this.distance(t);
    return null;
  }

  rfOf(t: 'blue' | 'yellow'): number | null {
    const [s, f] = [this.measured[t], this.measured.front];
    return s === undefined || f === undefined ? null : rf(s, f);
  }

  /** A fresh paper, with its line and its spots, after the spots washed off or the front was lost. */
  again(): boolean {
    if (this.step !== 'washed' && this.step !== 'faded') return false;
    this.washed = false;
    this.under = 0;
    this.place = 'board';
    this.dip = P.hung;
    this.wet = 0;
    this.dry = 0;
    return true;
  }

  update(dt: number): void {
    if (this.place === 'board') {
      if (this.full && !this.marked) this.dry = Math.min(1, this.dry + dt / P.dries);
      else if (this.marked) this.dry = Math.min(1, this.dry + dt / 3);
      return;
    }
    if (this.line === null || this.washed) return;
    if (this.dip >= this.line - 0.05) {
      // the start line is under the surface: the spots dissolve into the solvent
      this.under += dt;
      if (this.under > P.washes) this.washed = true;
      return;
    }
    this.under = Math.max(0, this.under - dt);
    if (!this.climbing) return;
    const top = this.line + P.stop;
    this.wet = Math.min(top, Math.max(this.wet, this.dip + 0.4) + (P.climb * dt) / Math.max(1, this.wet - this.dip));
  }
}
