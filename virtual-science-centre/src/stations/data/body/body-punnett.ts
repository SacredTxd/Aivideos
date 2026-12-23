// The Punnett board on the mezzanine of the genes gallery (Body hall, station 8): Mendel's pea plants.
import { ringOf } from '../../../core/anchor';
import { ANCHORS } from '../../../world/body/layout';
import type { Station } from '../../types';

/** The crosses on the board. T is the allele for tall (dominant) and t the allele for short (recessive). */
export const CROSS = {
  /** the first cross: two tall plants, both heterozygous */
  parents: ['Tt', 'Tt'],
  /** seedlings the drum plants in the first cross, and the start of its fixed pseudo-random sequence */
  seedlings: 40,
  seed: 19,
  /** the test cross: a tall plant of unknown genotype (it is Tt) crossed with a short plant */
  mystery: 'Tt',
  tester: 'tt',
  testSeedlings: 20,
  testSeed: 32,
  /** seedlings planted by one turn of the drum's handle, and by one press of the button */
  perTurn: 4,
  perPress: 5,
} as const;

export const station: Station = {
  id: 'body-punnett',
  hall: 'body',
  number: 8,
  title: 'How can two tall plants have a short one?',
  position: ringOf(ANCHORS['body-punnett']),
  syllabus: [{ subject: 'Biology', code: 'K325', topic: 14, note: 'Inheritance: alleles, dominant and recessive, genotype and phenotype, monohybrid crosses and their ratios' }],
  sim: 'body-punnett',
  tryIt: 'Two tall pea plants are crossed. Each has the alleles T and t. Lift each allele into a gamete, then carry copies of the gametes into the four boxes to see the offspring. Turn the drum to grow 40 seedlings, then use a test cross to find the genotype of a mystery tall plant.',
  explain: [
    'The height of these pea plants is controlled by one gene with two alleles: T for tall and t for short. T is dominant and t is recessive, so a recessive allele shows in the phenotype only when no dominant allele is present. TT and Tt plants are tall; only tt plants are short.',
    'Both parents were heterozygous (Tt). Each gamete carries only one allele of the pair, so half of each parent’s gametes carry T and half carry t. The Punnett square shows every way the gametes can meet: TT, Tt, Tt and tt. That is 3 tall to 1 short (the phenotypic ratio 3 : 1), and 1 TT : 2 Tt : 1 tt (the genotypic ratio). The short plant got a t from each tall parent.',
    'The ratio is a matter of chance. Each fertilisation is independent of the last, and each offspring has a 1 in 4 chance of being short. The drum planted 31 tall and 9 short seedlings out of 40, close to the expected 30 and 10 but not exactly. A real cross would vary too; the larger the number of offspring, the closer the numbers usually come to 3 : 1. (The drum’s draws on this board are a fixed sequence, so it gives the same seedlings each time.)',
    'A tall plant may be TT (homozygous dominant) or Tt (heterozygous): the two look the same. A test cross with a short plant (tt) tells them apart. The short parent can only give t. The mystery plant had 11 tall and 9 short offspring, about 1 : 1, so it must be Tt. Had it been TT, every offspring would have been Tt and tall.',
  ],
  diagram: 'body-punnett.svg',
  checks: [
    {
      kind: 'number',
      prompt: 'A heterozygous tall plant (Tt) is crossed with a short plant (tt). The cross produces 200 offspring. About how many of them would you expect to be short?',
      answer: 100,
      tolerance: 0,
      unit: 'plants',
      feedback: 'The Tt parent’s gametes carry T or t; the tt parent’s gametes all carry t. The square gives Tt, Tt, tt and tt: half of the offspring are expected to be short. Half of 200 is 100.',
    },
    {
      kind: 'mcq',
      prompt: 'Two tall pea plants are crossed, and one of their offspring is short. What are the genotypes of the two parents?',
      options: ['TT and TT', 'TT and Tt', 'Tt and Tt', 'Tt and tt'],
      answer: 2,
      feedback: 'A short plant is tt, so it got a t from each parent. Both parents are tall, so each also has a T. Both parents are Tt. (A tt parent would be short, and a TT parent has no t to give.)',
    },
  ],
};
