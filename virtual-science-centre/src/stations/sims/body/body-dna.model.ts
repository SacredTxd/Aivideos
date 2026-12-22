// Building the second strand of a stretch of DNA. Pure: no three.js, so the unit tests can work it.
//
// A model. The top strand has its ten bases; under each is a gap for a nucleotide of the new strand. A block
// goes into a gap only if its base is the partner of the base above it: A with T, C with G. The blocks on the
// bench are shaped so that only partners fit; this file is the rule those shapes stand for.
import { BASE_PAIR, type Base } from '../../../world/body/layout';
import { STRETCH } from '../../data/body/body-dna';

export const BASES: readonly Base[] = ['A', 'T', 'C', 'G'];
export const BASE_NAMES: Record<Base, string> = { A: 'adenine', T: 'thymine', C: 'cytosine', G: 'guanine' };
/** The bases along the top strand, left to right. */
export const TEMPLATE: readonly Base[] = [...STRETCH.template] as Base[];

/** Complementary base pairing: A pairs with T, and C pairs with G. */
export const partnerOf = (b: Base): Base => BASE_PAIR[b];
export const complementOf = (strand: readonly Base[]): Base[] => strand.map(partnerOf);

/** How many of each base there are on the strands given; gaps (null) are not counted. */
export function countBases(...strands: readonly (Base | null)[][]): Record<Base, number> {
  const n: Record<Base, number> = { A: 0, T: 0, C: 0, G: 0 };
  for (const s of strands) for (const b of s) if (b) n[b]++;
  return n;
}

export const percentOf = (count: number, total: number): number => (count / total) * 100;

/**
 * In a whole DNA molecule, if `a` per cent of the bases are A, then T is also `a` per cent (A pairs with T),
 * and C and G share the rest equally (C pairs with G). Returns the percentage of G, which is also that of C.
 */
export const guanineFor = (a: number): number => (100 - 2 * a) / 2;

/**
 * Half-way along the student says which base the finished stretch will have exactly as many of as it has A,
 * by picking that base's block. It is T, the base that A pairs with; C and G are then equal as well.
 */
export type Guess = 'T' | 'C' | 'G';
export const GUESSES: readonly Guess[] = ['T', 'C', 'G'];
export const RIGHT_GUESS: Guess = partnerOf('A') as Guess;
/** fits: it went in. wrong: not the partner of the base above. taken: no such gap. ask: the question comes first. */
export type Offer = 'fits' | 'wrong' | 'taken' | 'ask';

export class DnaModel {
  /** the new strand, under the template: null where there is still a gap */
  built: (Base | null)[] = TEMPLATE.map(() => null);
  guess: Guess | null = null;
  /** blocks that would not go in */
  refused = 0;
  last: { slot: number; base: Base; result: Offer } | null = null;

  get placed(): number {
    return this.built.filter((b) => b !== null).length;
  }

  /** the leftmost gap, or -1 when the strand is finished */
  get nextEmpty(): number {
    return this.built.indexOf(null);
  }

  /** Half-way along, the student says which base will match A on the counter before going on. */
  get asking(): boolean {
    return this.guess === null && this.placed >= STRETCH.askAfter;
  }

  get complete(): boolean {
    return this.placed === TEMPLATE.length;
  }

  get guessRight(): boolean {
    return this.guess === RIGHT_GUESS;
  }

  get solved(): boolean {
    return this.complete && this.guess !== null;
  }

  /** Bases on the whole stretch so far: the top strand and what has been built under it. */
  get counts(): Record<Base, number> {
    return countBases([...TEMPLATE], this.built);
  }

  /** Try a block in a gap. */
  offer(slot: number, base: Base): Offer {
    let result: Offer;
    if (slot < 0 || slot >= TEMPLATE.length || this.built[slot] !== null) result = 'taken';
    else if (this.asking) result = 'ask';
    else if (partnerOf(TEMPLATE[slot]) !== base) {
      result = 'wrong';
      this.refused++;
    } else {
      result = 'fits';
      this.built[slot] = base;
    }
    this.last = { slot, base, result };
    return result;
  }

  answer(guess: Guess): void {
    if (this.asking) this.guess = guess;
  }
}
