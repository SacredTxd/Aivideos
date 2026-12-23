// The base-pairing bench beside the cell nucleus with its giant double helix (Body hall, station 7).
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/body/layout';
import type { Station } from '../../types';

/** The stretch of DNA on the bench. */
export const STRETCH = {
  /**
   * The bases along the top strand, from left to right. Chosen so that the strand by itself has unequal
   * numbers of A and T (4 and 2) and of C and G (1 and 3), while the finished stretch of twenty bases has
   * 6 A, 6 T, 4 C and 4 G: 30% A, as in the second check.
   */
  template: 'AGATGACATG',
  /** after this many pairs the student is asked which base the finished stretch will have as many of as A */
  askAfter: 5,
} as const;

export const station: Station = {
  id: 'body-dna',
  hall: 'body',
  number: 7,
  title: 'How does DNA hold the instructions for a living thing?',
  position: ringOf(ANCHORS['body-dna']),
  syllabus: [{ subject: 'Biology', code: 'K325', topic: 12, note: 'Molecular genetics: the structure of DNA, complementary base pairing and genes' }],
  sim: 'body-dna',
  tryIt: 'The top strand of this stretch of DNA has its bases. Lift blocks from the rack and slot them in to build the second strand. Find out which base fits opposite each base, then read the counter for the finished stretch.',
  explain: [
    'A DNA molecule is a double helix: two strands twisted round each other. Each strand is a chain of nucleotides. A nucleotide is made of a sugar, a phosphate group and one of four bases: adenine (A), thymine (T), cytosine (C) and guanine (G).',
    'The bases of the two strands pair up, and the pairing is complementary: A pairs only with T, and C pairs only with G. So the order of the bases along one strand fixes the order along the other.',
    'This is why a DNA molecule has as many A as T, and as many C as G. On the stretch you built there are 6 A and 6 T, 4 C and 4 G. That is 30% A, 30% T, 20% C and 20% G.',
    'A gene is a sequence of nucleotides, part of a DNA molecule, that codes for a polypeptide. The order of the bases is the instruction. The shaped blocks are a model of the pairing rule: in real DNA the bases are far too small to see.',
  ],
  diagram: 'body-dna.svg',
  checks: [
    {
      kind: 'mcq',
      prompt: 'Part of one strand of a DNA molecule has the bases A T G C C. What are the bases opposite them on the other strand, in the same order?',
      options: ['A T G C C', 'C G T A A', 'T A C G G', 'G C A T T'],
      answer: 2,
      feedback: 'A pairs with T and C pairs with G. Opposite A T G C C the other strand has T A C G G.',
    },
    {
      kind: 'number',
      prompt: 'In a DNA molecule, 30% of the bases are adenine (A). What percentage of the bases are guanine (G)?',
      answer: 20,
      tolerance: 0,
      unit: '%',
      feedback: 'A pairs with T, so T is also 30%. A and T together are 60% of the bases, which leaves 40% for C and G. C pairs with G, so they are equal: 20% each.',
    },
  ],
};
