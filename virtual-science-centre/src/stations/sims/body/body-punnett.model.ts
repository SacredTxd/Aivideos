// Mendel's pea plants on the Punnett board. Pure: no three.js, so the unit tests can work it.
//
// One gene with two alleles: T (tall), which is dominant, and t (short), which is recessive. Each parent has
// two alleles of the gene and passes one of them, in a gamete, to each offspring. A plant is short only when
// it has no dominant allele: tt.
import { CROSS } from '../../data/body/body-punnett';

export type Allele = 'T' | 't';
export type Genotype = 'TT' | 'Tt' | 'tt';
export type Phenotype = 'tall' | 'short';

/** The two alleles an offspring gets, written with the dominant allele first. */
export const genotypeOf = (a: Allele, b: Allele): Genotype => (a === 'T' && b === 'T' ? 'TT' : a === 't' && b === 't' ? 'tt' : 'Tt');
/** A recessive allele shows in the phenotype only when no dominant allele is present. */
export const phenotypeOf = (g: Genotype): Phenotype => (g === 'tt' ? 'short' : 'tall');
/** The alleles a parent can put into its gametes: one of its pair in each. */
export const gametesOf = (g: Genotype): [Allele, Allele] => [g[0] as Allele, g[1] as Allele];
export const isHomozygous = (g: Genotype): boolean => g[0] === g[1];

/**
 * The Punnett square of a cross: four boxes, row by row. The columns are the first parent's two gametes and
 * the rows the second parent's.
 */
export function square(cols: readonly [Allele, Allele], rows: readonly [Allele, Allele]): Genotype[] {
  return [0, 1, 2, 3].map((i) => genotypeOf(cols[i % 2], rows[i >> 1]));
}

export interface Tally {
  tall: number;
  short: number;
  TT: number;
  Tt: number;
  tt: number;
}

export function tally(offspring: readonly Genotype[]): Tally {
  const n: Tally = { tall: 0, short: 0, TT: 0, Tt: 0, tt: 0 };
  for (const g of offspring) {
    n[g]++;
    n[phenotypeOf(g)]++;
  }
  return n;
}

/** The chance that one offspring of a cross is short: the fraction of the square's four boxes that hold tt. */
export const chanceShort = (p1: Genotype, p2: Genotype): number => tally(square(gametesOf(p1), gametesOf(p2))).short / 4;
/** How many short plants to expect among n offspring of a cross. */
export const expectedShort = (p1: Genotype, p2: Genotype, n: number): number => chanceShort(p1, p2) * n;

/**
 * The drum. Each turn it draws one gamete from each parent at random and plants the seedling. The draws come
 * from a fixed pseudo-random sequence (a "mulberry" generator started from the seed in the data file), so the
 * board gives the same seedlings every time and the tests can pin them. A real cross would vary.
 */
export function draws(p1: Genotype, p2: Genotype, n: number, seed: number): Genotype[] {
  let s = seed >>> 0;
  const next = (): number => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  const a = gametesOf(p1);
  const b = gametesOf(p2);
  const out: Genotype[] = [];
  for (let i = 0; i < n; i++) out.push(genotypeOf(a[next() < 0.5 ? 0 : 1], b[next() < 0.5 ? 0 : 1]));
  return out;
}

/** The seedlings the drum plants in the first cross, and in the test cross, in order. */
export const FIRST_SEEDLINGS: readonly Genotype[] = draws(CROSS.parents[0], CROSS.parents[1], CROSS.seedlings, CROSS.seed);
export const TEST_SEEDLINGS: readonly Genotype[] = draws(CROSS.mystery, CROSS.tester, CROSS.testSeedlings, CROSS.testSeed);

/** Before filling the boxes the student says how many of the four will hold a short plant. */
export const PREDICTIONS = [0, 1, 2] as const;
export type Prediction = (typeof PREDICTIONS)[number];
export const VERDICTS: readonly Genotype[] = ['TT', 'Tt', 'tt'];

export type Phase = 'gametes' | 'predict' | 'boxes' | 'drum' | 'ready' | 'test' | 'verdict' | 'done';
/** ok: it went in. taken: that gamete already has its allele. other: the slot belongs to the other parent. no: not now. */
export type Placed = 'ok' | 'taken' | 'other' | 'no';
/** ok: the copy went in. line: the box is not in that gamete's column or row. taken: the box has it already. no: not now. */
export type Dropped = 'ok' | 'line' | 'taken' | 'no';

/** Why a tall plant crossed with a short one cannot be this genotype, or '' if it is the mystery plant's. */
export function verdictReason(g: Genotype, seen: Tally): string {
  if (g === 'tt') return 'A plant with tt is short, and the mystery plant is tall. It must have at least one T.';
  if (g === 'TT' && seen.short > 0) return `If it were TT, every seedling would get a T from it and be tall. But ${seen.short} of the seedlings are short.`;
  return '';
}

export class PunnettModel {
  phase: Phase = 'gametes';
  /** the allele in each gamete: [parent][slot], null until placed */
  gametes: [(Allele | null)[], (Allele | null)[]] = [[null, null], [null, null]];
  /** which of a parent's two alleles (0 = T, 1 = t for a Tt parent) has gone into which slot, or -1 */
  where: [number[], number[]] = [[-1, -1], [-1, -1]];
  prediction: Prediction | null = null;
  /** for each of the four boxes (row by row): has it its copy from the column gamete, and from the row gamete? */
  boxes: { col: boolean; row: boolean }[] = [0, 1, 2, 3].map(() => ({ col: false, row: false }));
  /** seedlings planted so far in the cross on the drum */
  planted = 0;
  verdict: Genotype | null = null;
  wrongVerdicts = 0;

  /** the alleles of a parent of the first cross, as its two loose tokens */
  alleles(parent: 0 | 1): [Allele, Allele] {
    return gametesOf(CROSS.parents[parent]);
  }

  /** Lift one of a parent's two alleles into one of its two gametes. */
  place(parent: 0 | 1, allele: 0 | 1, toParent: 0 | 1, slot: 0 | 1): Placed {
    if (this.phase !== 'gametes' || this.where[parent][allele] >= 0) return 'no';
    if (toParent !== parent) return 'other';
    if (this.gametes[parent][slot] !== null) return 'taken';
    this.gametes[parent][slot] = this.alleles(parent)[allele];
    this.where[parent][allele] = slot;
    if (this.gametes.every((g) => g.every((a) => a !== null))) this.phase = 'predict';
    return 'ok';
  }

  /** the next allele that is still loose: [parent, allele, the first empty slot], or null */
  get nextLoose(): [0 | 1, 0 | 1, 0 | 1] | null {
    for (const p of [0, 1] as const) for (const a of [0, 1] as const) if (this.where[p][a] < 0) return [p, a, this.gametes[p][0] === null ? 0 : 1];
    return null;
  }

  predict(n: Prediction): void {
    if (this.phase !== 'predict') return;
    this.prediction = n;
    this.phase = 'boxes';
  }

  /** the genotype in a box, once both its gametes are in */
  genotypeIn(box: number): Genotype | null {
    const b = this.boxes[box];
    const c = this.gametes[0][box % 2];
    const r = this.gametes[1][box >> 1];
    return b.col && b.row && c && r ? genotypeOf(c, r) : null;
  }

  /** Carry a copy of a gamete (parent 0: a column, parent 1: a row) into a box. */
  drop(parent: 0 | 1, slot: 0 | 1, box: number): Dropped {
    if (this.phase !== 'boxes' || box < 0 || box > 3) return 'no';
    const inLine = parent === 0 ? box % 2 === slot : box >> 1 === slot;
    if (!inLine) return 'line';
    const b = this.boxes[box];
    const key = parent === 0 ? 'col' : 'row';
    if (b[key]) return 'taken';
    b[key] = true;
    if (this.boxes.every((x) => x.col && x.row)) this.phase = 'drum';
    return 'ok';
  }

  /** the next copy to carry, box by box: [parent, slot, box], or null */
  get nextCopy(): [0 | 1, 0 | 1, number] | null {
    for (let box = 0; box < 4; box++) {
      if (!this.boxes[box].col) return [0, (box % 2) as 0 | 1, box];
      if (!this.boxes[box].row) return [1, (box >> 1) as 0 | 1, box];
    }
    return null;
  }

  /** the next box in a gamete's own column or row that still lacks its copy, or -1 */
  nextBoxFor(parent: 0 | 1, slot: 0 | 1): number {
    for (let box = 0; box < 4; box++) {
      const inLine = parent === 0 ? box % 2 === slot : box >> 1 === slot;
      if (inLine && !this.boxes[box][parent === 0 ? 'col' : 'row']) return box;
    }
    return -1;
  }

  /** the four offspring of the square, once it is full */
  get offspring(): Genotype[] {
    return [0, 1, 2, 3].map((i) => this.genotypeIn(i)).filter((g): g is Genotype => g !== null);
  }

  get predictionRight(): boolean {
    return this.prediction === tally(square(gametesOf(CROSS.parents[0]), gametesOf(CROSS.parents[1]))).short;
  }

  /** which cross is on the drum */
  get testing(): boolean {
    return this.phase === 'test' || this.phase === 'verdict' || this.phase === 'done';
  }

  get sequence(): readonly Genotype[] {
    return this.testing ? TEST_SEEDLINGS : FIRST_SEEDLINGS;
  }

  /** the seedlings standing in the tray */
  get seedlings(): readonly Genotype[] {
    return this.phase === 'ready' ? FIRST_SEEDLINGS : this.sequence.slice(0, this.planted);
  }

  get counts(): Tally {
    return tally(this.seedlings);
  }

  /** Turn the drum: plant up to n more seedlings. Returns how many were planted. */
  plant(n = 1): number {
    if (this.phase !== 'drum' && this.phase !== 'test') return 0;
    const total = this.sequence.length;
    const add = Math.min(n, total - this.planted);
    this.planted += add;
    if (this.planted === total) this.phase = this.phase === 'drum' ? 'ready' : 'verdict';
    return add;
  }

  /** Put the mystery plant and the short plant on the drum: the tray is cleared for the test cross. */
  startTest(): boolean {
    if (this.phase !== 'ready') return false;
    this.phase = 'test';
    this.planted = 0;
    return true;
  }

  /** Say the mystery plant's genotype. A wrong answer can be tried again. */
  say(g: Genotype): boolean {
    if (this.phase !== 'verdict') return false;
    this.verdict = g;
    if (g !== CROSS.mystery) {
      this.wrongVerdicts++;
      return false;
    }
    this.phase = 'done';
    return true;
  }

  get solved(): boolean {
    return this.phase === 'done';
  }
}
