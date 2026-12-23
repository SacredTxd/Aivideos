// The dialysis machine's model. No drawing here: only what is in the blood, what is in each bottle of dialysis
// fluid, what crosses the membrane and what the blood holds when it goes back to the arm.
// Concentrations are in made-up units (see DIALYSIS in the data file): this is a model, and the station says so.
import { DIALYSIS } from '../../data/body/body-dialysis';

export type Bottle = 'A' | 'B' | 'C';
export type Flow = 'same' | 'opposite';
export type Line = 'red' | 'blue';
export type Solute = 'urea' | 'glucose' | 'salts';
export type Kind = Solute | 'protein' | 'cell';
export const BOTTLES: Bottle[] = ['A', 'B', 'C'];
export const LINES: Line[] = ['red', 'blue'];
export const SOLUTES: Solute[] = ['urea', 'glucose', 'salts'];
export const KINDS: Kind[] = ['urea', 'glucose', 'salts', 'protein', 'cell'];

/** the blood that leaves the arm: too much urea, and more mineral salts than healthy blood */
export const BLOOD: Record<Solute, number> = { ...DIALYSIS.blood };
/**
 * A: pure water. B: glucose and mineral salts at the concentrations of healthy blood, and no urea.
 * C: as B, but with as much urea as the blood.
 */
export const FLUIDS: Record<Bottle, Record<Solute, number>> = {
  A: { urea: 0, glucose: 0, salts: 0 },
  B: { urea: 0, glucose: DIALYSIS.healthy.glucose, salts: DIALYSIS.healthy.salts },
  C: { urea: DIALYSIS.blood.urea, glucose: DIALYSIS.healthy.glucose, salts: DIALYSIS.healthy.salts },
};

/** the fraction of the difference between blood and fluid that one pass evens out */
export const exchanged = (flow: Flow): number => (flow === 'same' ? DIALYSIS.same : DIALYSIS.opposite);

/** What the blood holds of one solute after a pass: it moves towards the fluid's concentration, never past it. */
export function returned(blood: number, fluid: number, flow: Flow): number {
  return blood - exchanged(flow) * (blood - fluid);
}

export function bloodBack(bottle: Bottle, flow: Flow): Record<Solute, number> {
  const f = FLUIDS[bottle];
  return { urea: returned(BLOOD.urea, f.urea, flow), glucose: returned(BLOOD.glucose, f.glucose, flow), salts: returned(BLOOD.salts, f.salts, flow) };
}

/** the percentage of what came in that did not go back */
export function percentRemoved(cameIn: number, wentBack: number): number {
  return ((cameIn - wentBack) / cameIn) * 100;
}

/** Small molecules and ions pass through the partially permeable membrane; blood cells and proteins are too large. */
export const passes = (kind: Kind): boolean => kind !== 'protein' && kind !== 'cell';

export type Net = 'out' | 'in' | 'none' | 'blocked';
/** Net movement is from the higher concentration to the lower: `out` is out of the blood, into the fluid. */
export function net(kind: Kind, bottle: Bottle): Net {
  if (kind === 'protein' || kind === 'cell') return 'blocked';
  const difference = BLOOD[kind] - FLUIDS[bottle][kind];
  return difference > 0 ? 'out' : difference < 0 ? 'in' : 'none';
}

export type Verdict = 'harmful' | 'no-urea' | 'half' | 'best';
export function verdict(bottle: Bottle, flow: Flow): Verdict {
  const back = bloodBack(bottle, flow);
  // the blood must not go back with less glucose or mineral salts than healthy blood has
  if (back.glucose < DIALYSIS.healthy.glucose || back.salts < DIALYSIS.healthy.salts) return 'harmful';
  if (back.urea >= BLOOD.urea) return 'no-urea';
  return flow === 'opposite' ? 'best' : 'half';
}

export class DialysisModel {
  joined: Record<Line, boolean> = { red: false, blue: false };
  /** the bottle in the holder */
  bottle: Bottle | null = null;
  /** which way the fluid flows, against the blood */
  flow: Flow = 'same';
  /** how far the blood is through one pass of the tubing, 0 to 1 */
  progress = 0;
  /** bottles that have had a whole pass */
  tried: Record<Bottle, boolean> = { A: false, B: false, C: false };
  /** directions of flow that have had a whole pass with bottle B */
  flows: Record<Flow, boolean> = { same: false, opposite: false };
  looked: Record<Kind, boolean> = { urea: false, glucose: false, salts: false, protein: false, cell: false };

  get linesJoined(): boolean {
    return this.joined.red && this.joined.blue;
  }

  join(line: Line): boolean {
    if (this.joined[line]) return false;
    this.joined[line] = true;
    return true;
  }

  /** A different bottle or a different direction starts the pass again. */
  hang(bottle: Bottle): void {
    if (this.bottle === bottle) return;
    this.bottle = bottle;
    this.progress = 0;
  }

  setFlow(flow: Flow): void {
    if (this.flow === flow) return;
    this.flow = flow;
    this.progress = 0;
  }

  /** why turning the pump does nothing just now, or null if it sends the blood on */
  get blocked(): 'lines' | 'bottle' | 'done' | null {
    if (!this.linesJoined) return 'lines';
    if (!this.bottle) return 'bottle';
    return this.progress >= 1 ? 'done' : null;
  }

  /** Turn the pump wheel by an angle in radians (either way). True when this finishes the pass. */
  turn(radians: number): boolean {
    if (this.blocked || !this.bottle) return false;
    this.progress = Math.min(1, this.progress + Math.abs(radians) / (Math.PI * 2 * DIALYSIS.passTurns));
    if (this.progress < 1 - 1e-9) return false;
    this.progress = 1;
    this.tried[this.bottle] = true;
    if (this.bottle === 'B') this.flows[this.flow] = true;
    return true;
  }

  get passDone(): boolean {
    return this.progress >= 1;
  }

  /** what the blood holds as it goes back to the arm, once a pass is finished */
  get back(): Record<Solute, number> | null {
    return this.bottle && this.passDone ? bloodBack(this.bottle, this.flow) : null;
  }

  look(kind: Kind): void {
    this.looked[kind] = true;
  }

  get allTried(): boolean {
    return this.tried.A && this.tried.B && this.tried.C;
  }
  get bothFlows(): boolean {
    return this.flows.same && this.flows.opposite;
  }
  get allLooked(): boolean {
    return KINDS.every((k) => this.looked[k]);
  }

  /** 0 join the lines, 1 try the three bottles, 2 try both directions with bottle B, 3 read the panel, 4 done */
  get step(): number {
    if (!this.linesJoined) return 0;
    if (!this.allTried) return 1;
    if (!this.bothFlows) return 2;
    return this.allLooked ? 4 : 3;
  }

  get solved(): boolean {
    return this.linesJoined && this.allTried && this.bothFlows && this.allLooked;
  }
}
