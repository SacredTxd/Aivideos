// The voltage lock as plain data: six half-cells with their standard electrode potentials, and four doors that open for one
// cell each. The voltage of a cell is the potential of the electrode at the red lead minus that of the one at the black lead.
export type Metal = 'Mg' | 'Zn' | 'Fe' | 'Pb' | 'Cu' | 'Ag';

export interface HalfCell {
  id: Metal;
  name: string;
  ion: string;
  /** electrons for each atom */
  n: 1 | 2;
  /** standard electrode potential, in volts (data booklet) */
  e: number;
  /** the colours of the strip and of the solution, and of the salt's name */
  metal: number;
  solution: number;
}
export const CELLS: readonly HalfCell[] = [
  { id: 'Mg', name: 'magnesium', ion: 'Mg²⁺', n: 2, e: -2.38, metal: 0xd4d8dc, solution: 0xe6f1f5 },
  { id: 'Zn', name: 'zinc', ion: 'Zn²⁺', n: 2, e: -0.76, metal: 0x9fa9b3, solution: 0xe6f1f5 },
  { id: 'Fe', name: 'iron', ion: 'Fe²⁺', n: 2, e: -0.44, metal: 0x6f6a66, solution: 0xbfe3c0 },
  { id: 'Pb', name: 'lead', ion: 'Pb²⁺', n: 2, e: -0.13, metal: 0x565d68, solution: 0xe6f1f5 },
  { id: 'Cu', name: 'copper', ion: 'Cu²⁺', n: 2, e: 0.34, metal: 0xc46f3c, solution: 0x4aa3e0 },
  { id: 'Ag', name: 'silver', ion: 'Ag⁺', n: 1, e: 0.8, metal: 0xf1f2f0, solution: 0xe6f1f5 },
];
export const cell = (id: Metal): HalfCell => CELLS.find((c) => c.id === id)!;
/** The voltage of a cell, in volts: red lead minus black lead. */
export const voltage = (black: Metal, red: Metal): number => Math.round((cell(red).e - cell(black).e) * 100) / 100;
export const volts = (v: number): string => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)} V`;
export const signed = (v: number): string => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(2)}`;
const MANY = (n: number): string => (n > 1 ? `${n}e⁻` : 'e⁻');
export const oxidised = (id: Metal): string => `${id} → ${cell(id).ion} + ${MANY(cell(id).n)}`;
export const reduced = (id: Metal): string => `${cell(id).ion} + ${MANY(cell(id).n)} → ${id}`;

export interface Door {
  clue: string;
  black: Metal;
  red: Metal;
}
export const DOORS: readonly Door[] = [
  { clue: 'Bolt 1 opens at 1.10 V.', black: 'Zn', red: 'Cu' },
  { clue: 'Bolt 2 opens at 1.24 V.', black: 'Fe', red: 'Ag' },
  { clue: 'Bolt 3 opens at the largest voltage that these six can give.', black: 'Mg', red: 'Ag' },
  { clue: 'Bolt 4 opens for the cell in which copper is oxidised.', black: 'Cu', red: 'Ag' },
];

export type Result = 'open' | 'reversed' | 'wrong';

export class LockModel {
  black: Metal | null = null;
  red: Metal | null = null;
  /** how many bolts are drawn back */
  bolts = 0;
  tries = 0;
  /** what the last closing of the switch gave; null when the leads have been moved since */
  last: { v: number; result: Result } | null = null;

  get solved(): boolean {
    return this.bolts === DOORS.length;
  }
  get door(): Door | null {
    return DOORS[this.bolts] ?? null;
  }
  /** Put a lead on a beaker: the black one first, then the red one. A tap on a beaker with a lead takes the lead off. */
  tap(id: Metal): void {
    this.last = null;
    if (this.black === id) this.black = null;
    else if (this.red === id) this.red = null;
    else if (!this.black) this.black = id;
    else this.red = id;
  }
  /** move one lead on to the next free beaker */
  next(lead: 'black' | 'red'): void {
    this.last = null;
    const other = lead === 'black' ? this.red : this.black;
    let i = CELLS.findIndex((c) => c.id === this[lead]);
    do i = (i + 1) % CELLS.length;
    while (CELLS[i].id === other);
    this[lead] = CELLS[i].id;
  }
  swap(): void {
    [this.black, this.red] = [this.red, this.black];
    this.last = null;
  }
  get ready(): boolean {
    return !!this.black && !!this.red && !this.last;
  }
  close(): Result | null {
    if (!this.black || !this.red || this.last) return null;
    const v = voltage(this.black, this.red);
    const d = this.door;
    let result: Result = 'wrong';
    if (d && this.black === d.black && this.red === d.red) result = 'open';
    else if (d && this.black === d.red && this.red === d.black) result = 'reversed';
    this.last = { v, result };
    if (d) this.tries++;
    if (result === 'open') this.bolts++;
    return result;
  }
}
