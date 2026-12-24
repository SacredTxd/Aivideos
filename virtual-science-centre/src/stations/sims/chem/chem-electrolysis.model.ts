// The electrolysis of sodium chloride solution: the solution in the cell, the leads, the charge that has passed, the gas
// in each tube, the tests of the gases, and what is left in the solution. No three.js here: chem-electrolysis.ts reads
// the hands and moves the exhibit.
//
// MODEL: the supply keeps the current at 0.50 A. The amount of gas follows from the charge Q = It: 2 mol of electrons
// for each mole of hydrogen or chlorine, 4 mol for each mole of oxygen, and 24 dm³ a mole at r.t.p. The first 3 cm³ of
// chlorine dissolves (a round model value: chlorine is moderately soluble in water).
import { CELL as C } from '../../data/chem/chem-electrolysis';

export type Solution = 'dilute' | 'concentrated';
export type Side = 'left' | 'right';
export type LeadId = 'red' | 'black';
export type Gas = 'hydrogen' | 'oxygen' | 'chlorine';
export type Tester = 'lit' | 'glow' | 'blue' | 'red';
export type Step = 'fill' | 'leads' | 'on' | 'run' | 'test' | 'alkali' | 'refill' | 'done';

export const other = (s: Side): Side => (s === 'left' ? 'right' : 'left');
export const SOLUTIONS: readonly Solution[] = ['dilute', 'concentrated'];

/** Volumes in cm³ at r.t.p. from a charge in C. */
export const hydrogenFrom = (q: number): number => (q / (2 * C.faraday)) * C.molarVolume;
export const oxygenFrom = (q: number): number => (q / (4 * C.faraday)) * C.molarVolume;
/** all the chlorine formed, and what collects once some has dissolved */
export const chlorineFrom = (q: number): number => (q / (2 * C.faraday)) * C.molarVolume;
export const chlorineCollected = (q: number): number => Math.max(0, chlorineFrom(q) - C.dissolves);

/** What a tester does. `names`: it settles what the gas is. */
export interface Result {
  /** what is seen: the splint pops, relights, burns brighter, or nothing; the paper bleaches, turns blue, or nothing */
  seen: 'pop' | 'relight' | 'brighter' | 'bleach' | 'blue' | 'none' | 'wrong';
  names: boolean;
  text: string;
}

export function testGas(gas: Gas, tester: Tester): Result {
  const none = (text: string): Result => ({ seen: 'none', names: false, text });
  switch (tester) {
    case 'lit':
      if (gas === 'hydrogen') return { seen: 'pop', names: true, text: 'The gas burns with a "pop": it is hydrogen.' };
      if (gas === 'oxygen') return { seen: 'brighter', names: false, text: 'The splint burns more brightly. Try the glowing splint to be sure.' };
      return { seen: 'wrong', names: false, text: 'A lighted splint is not the test for this gas. Look at its colour.' };
    case 'glow':
      if (gas === 'oxygen') return { seen: 'relight', names: true, text: 'The glowing splint relights: the gas is oxygen.' };
      return none('The glowing splint does not relight, so the gas is not oxygen.');
    case 'blue':
      if (gas === 'chlorine') return { seen: 'bleach', names: true, text: 'The damp blue litmus paper turns red and is then bleached: the gas is chlorine.' };
      return none('The damp blue litmus paper does not change, so the gas is not chlorine.');
    default:
      if (gas === 'chlorine') return { seen: 'bleach', names: false, text: 'The damp red litmus paper is bleached. Try the blue paper as well.' };
      return none('The gas does not change the damp red litmus paper.');
  }
}

export class CellModel {
  solution: Solution | null = null;
  readonly leads: Record<LeadId, Side | null> = { red: null, black: null };
  on = false;
  /** how long the current has flowed through this solution, in s of real time */
  seconds = 0;
  /** by solution: which gases have been named, and the volumes that collected */
  readonly found: Record<Solution, { cathode: boolean; anode: boolean }> = { dilute: { cathode: false, anode: false }, concentrated: { cathode: false, anode: false } };
  /** the solution left in the cell has been found to be alkaline */
  alkaline = false;

  get joined(): boolean {
    return !!this.leads.red && !!this.leads.black;
  }
  /** the electrode joined to the negative terminal */
  get cathode(): Side | null {
    return this.joined ? this.leads.black : null;
  }
  get charge(): number {
    return C.current * this.seconds;
  }
  gasAt(side: Side): Gas {
    return side === this.cathode ? 'hydrogen' : this.solution === 'dilute' ? 'oxygen' : 'chlorine';
  }
  /** gas in a tube, in cm³ */
  volume(side: Side): number {
    if (!this.joined || !this.solution || !this.seconds) return 0;
    const g = this.gasAt(side);
    return g === 'hydrogen' ? hydrogenFrom(this.charge) : g === 'oxygen' ? oxygenFrom(this.charge) : chlorineCollected(this.charge);
  }
  get enough(): boolean {
    return hydrogenFrom(this.charge) >= C.enough;
  }
  both(s: Solution): boolean {
    return this.found[s].cathode && this.found[s].anode;
  }
  named(side: Side): boolean {
    return !!this.solution && this.joined && this.found[this.solution][side === this.cathode ? 'cathode' : 'anode'];
  }
  get solved(): boolean {
    return this.both('dilute') && this.both('concentrated') && this.alkaline;
  }
  get step(): Step {
    if (this.solved) return 'done';
    if (!this.solution) return 'fill';
    if (!this.joined) return 'leads';
    if (this.on) return 'run';
    if (this.both(this.solution)) return this.solution === 'concentrated' && !this.alkaline ? 'alkali' : 'refill';
    return this.enough ? 'test' : 'on';
  }

  /** Clip a lead to an electrode. If the other lead is there, the two change places. */
  connect(lead: LeadId, side: Side): string | null {
    if (this.on) return 'Switch off before you move a lead.';
    if (this.seconds > 0 && this.leads[lead] !== side) return 'There is gas in the tubes. Test the gases before you move the leads.';
    const twin: LeadId = lead === 'red' ? 'black' : 'red';
    if (this.leads[twin] === side) this.leads[twin] = this.leads[lead] ?? null;
    this.leads[lead] = side;
    return null;
  }

  fill(s: Solution): string | null {
    if (this.on) return 'Switch off before you pour.';
    if (this.solution && this.both(this.solution) && this.solution === 'concentrated' && !this.alkaline) return 'First test the solution at the cathode with damp red litmus paper.';
    if (this.solution && this.seconds > 0 && !this.both(this.solution)) return 'Test both gases before you pour this solution away.';
    if (this.solution === s) return 'That solution is in the cell already.';
    if (this.both(s)) return `You have finished with the ${s} solution. Use the other one.`;
    this.solution = s;
    this.seconds = 0;
    return null;
  }

  switchOn(): string | null {
    if (!this.solution) return 'The cell is empty. Pour a salt solution into it first.';
    if (!this.joined) return 'The circuit is not complete. Clip a lead to each electrode.';
    if (this.seconds >= C.timer) return 'The timer has stopped the current. There is enough gas to test.';
    if (this.both(this.solution)) return 'You have tested these gases. Use the other solution.';
    this.on = true;
    return null;
  }
  switchOff(): void {
    this.on = false;
  }

  /** Hold a tester at the jet of a tube. A string when it cannot be done yet. */
  test(tester: Tester, side: Side): Result | string {
    if (this.on) return 'Switch off before you let the gas out.';
    if (!this.solution || !this.seconds) return 'There is no gas in the tube yet.';
    if (!this.enough) return `There is not enough gas to test. Collect at least ${C.enough} cm³ of hydrogen.`;
    const end = side === this.cathode ? 'cathode' : 'anode';
    if (tester === 'red' && end === 'cathode' && this.found[this.solution].cathode) {
      if (this.solution === 'concentrated') this.alkaline = true;
      return { seen: 'blue', names: false, text: 'The solution turns the damp red litmus paper blue: OH⁻ ions are left behind here, so it is alkaline.' };
    }
    const r = testGas(this.gasAt(side), tester);
    if (r.names) this.found[this.solution][end] = true;
    return r;
  }

  update(dt: number): void {
    if (!this.on) return;
    this.seconds = Math.min(C.timer, this.seconds + dt * C.speed);
    if (this.seconds >= C.timer) this.on = false;
  }
}
