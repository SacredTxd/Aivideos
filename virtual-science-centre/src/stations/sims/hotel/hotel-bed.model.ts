// Three beds and one sleeper: how the same weight is shared out over the parts of the body that touch.
// The table holds a simple model of one sleeper who lies on their back: the forces on the parts add up to the weight,
// and the areas add up to the area of contact. Pressure = force ÷ area, for a part and for the whole body.

export type Bed = 'board' | 'medium' | 'soft';
export const BEDS: Bed[] = ['board', 'medium', 'soft'];
export type Part = 'head' | 'shoulders' | 'back' | 'hips' | 'legs' | 'heels';
export const PARTS: Part[] = ['head', 'shoulders', 'back', 'hips', 'legs', 'heels'];

/** the sleeper's weight, in newtons: a mass of 60 kg at g = 10 N/kg */
export const WEIGHT = 600;

export interface Contact {
  /** newtons that press on the bed under this part */
  force: number;
  /** square metres that touch */
  area: number;
  /** how far this part sinks in, in metres */
  sink: number;
}

export const TABLE: Record<Bed, Record<Part, Contact>> = {
  board: {
    head: { force: 48, area: 0.008, sink: 0 },
    shoulders: { force: 200, area: 0.04, sink: 0 },
    back: { force: 0, area: 0, sink: 0 },
    hips: { force: 252, area: 0.036, sink: 0 },
    legs: { force: 52, area: 0.03, sink: 0 },
    heels: { force: 48, area: 0.006, sink: 0 },
  },
  medium: {
    head: { force: 48, area: 0.018, sink: 0.02 },
    shoulders: { force: 198, area: 0.09, sink: 0.03 },
    back: { force: 60, area: 0.045, sink: 0.036 },
    hips: { force: 180, area: 0.072, sink: 0.04 },
    legs: { force: 84, area: 0.063, sink: 0.03 },
    heels: { force: 30, area: 0.012, sink: 0.02 },
  },
  soft: {
    head: { force: 48, area: 0.024, sink: 0.05 },
    shoulders: { force: 176, area: 0.11, sink: 0.08 },
    back: { force: 72, area: 0.06, sink: 0.125 },
    hips: { force: 198, area: 0.11, sink: 0.16 },
    legs: { force: 82, area: 0.078, sink: 0.095 },
    heels: { force: 24, area: 0.018, sink: 0.04 },
  },
};

const tidy = (v: number): number => Math.round(v * 1e6) / 1e6;
/** square metres of the body that touch this bed */
export const contactArea = (b: Bed): number => tidy(PARTS.reduce((a, p) => a + TABLE[b][p].area, 0));
/** the mean pressure on the whole body, in pascals */
export const meanPressure = (b: Bed): number => Math.round(WEIGHT / contactArea(b));
/** the mean pressure under one part, in pascals; 0 where it does not touch */
export const pressure = (b: Bed, p: Part): number => (TABLE[b][p].area ? TABLE[b][p].force / TABLE[b][p].area : 0);
/** the part that is pressed the hardest */
export const hardest = (b: Bed): Part => PARTS.reduce((a, p) => (pressure(b, p) > pressure(b, a) ? p : a));
/** how much lower the hips lie than the shoulders, in metres: the sag of the spine */
export const sag = (b: Bed): number => tidy(TABLE[b].hips.sink - TABLE[b].shoulders.sink);

/** what counts here as a spine in line, in metres of sag, and as pressing gently, in pascals under any part */
export const IN_LINE = 0.02;
export const GENTLE = 3000;
export const inLine = (b: Bed): boolean => sag(b) <= IN_LINE;
export const gentle = (b: Bed): boolean => pressure(b, hardest(b)) <= GENTLE;

/** what is wrong with a bed for this sleeper: it presses too hard, the spine sags, or nothing */
export type Verdict = 'hard' | 'sag' | 'best';
export const judge = (b: Bed): Verdict => (!inLine(b) ? 'sag' : !gentle(b) ? 'hard' : 'best');

export class BedModel {
  /** the bed the sleeper lies on, or null while they are carried */
  on: Bed | null = 'board';
  readonly tried = new Set<Bed>(['board']);
  /** the bed that carries the ribbon */
  ribbon: Bed | null = null;

  lift(): void {
    this.on = null;
  }
  lay(b: Bed): void {
    this.on = b;
    this.tried.add(b);
  }
  /** The ribbon can be given once all three beds have been tried. */
  get ready(): boolean {
    return this.tried.size === BEDS.length;
  }
  give(b: Bed): Verdict | null {
    if (!this.ready) return null;
    this.ribbon = b;
    return judge(b);
  }
  takeBack(): void {
    if (!this.solved) this.ribbon = null;
  }
  get solved(): boolean {
    return this.ribbon !== null && judge(this.ribbon) === 'best';
  }
}
