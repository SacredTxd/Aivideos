import { describe, expect, it } from 'vitest';
import { CROSS, station } from '../../../src/stations/data/body/body-punnett';
import {
  FIRST_SEEDLINGS,
  PunnettModel,
  TEST_SEEDLINGS,
  chanceShort,
  draws,
  expectedShort,
  gametesOf,
  genotypeOf,
  isHomozygous,
  phenotypeOf,
  square,
  tally,
  verdictReason,
} from '../../../src/stations/sims/body/body-punnett.model';
import { StationSchema } from '../../../src/stations/types';
import { ANCHORS } from '../../../src/world/body/layout';

describe('the Punnett board', () => {
  it('keeps to the station schema and stands in the garden beside the body', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.hall).toBe('body');
    expect(station.number).toBe(8);
    expect(station.syllabus[0]).toMatchObject({ subject: 'Biology', topic: 14 });
    const a = ANCHORS['body-punnett'];
    expect(station.position[0]).toBeCloseTo(a.x + Math.sin(a.yaw) * 2.6, 5);
    expect(station.position[1]).toBeCloseTo(0, 5);
    expect(station.position[2]).toBeCloseTo(a.z + Math.cos(a.yaw) * 2.6, 5);
  });

  it('T is dominant: only tt is short, and genotypes are written with the dominant allele first', () => {
    expect(genotypeOf('T', 'T')).toBe('TT');
    expect(genotypeOf('T', 't')).toBe('Tt');
    expect(genotypeOf('t', 'T')).toBe('Tt');
    expect(genotypeOf('t', 't')).toBe('tt');
    expect(phenotypeOf('TT')).toBe('tall');
    expect(phenotypeOf('Tt')).toBe('tall');
    expect(phenotypeOf('tt')).toBe('short');
    expect(isHomozygous('TT')).toBe(true);
    expect(isHomozygous('tt')).toBe(true);
    expect(isHomozygous('Tt')).toBe(false);
  });

  it('each gamete carries one allele of the pair', () => {
    expect(gametesOf('Tt')).toEqual(['T', 't']);
    expect(gametesOf('TT')).toEqual(['T', 'T']);
    expect(gametesOf('tt')).toEqual(['t', 't']);
  });

  it('Tt x Tt gives TT, Tt, Tt, tt: 3 tall to 1 short, and 1 TT : 2 Tt : 1 tt', () => {
    const boxes = square(gametesOf('Tt'), gametesOf('Tt'));
    expect([...boxes].sort()).toEqual(['TT', 'Tt', 'Tt', 'tt']);
    expect(tally(boxes)).toEqual({ tall: 3, short: 1, TT: 1, Tt: 2, tt: 1 });
    expect(chanceShort('Tt', 'Tt')).toBe(0.25);
    expect(expectedShort('Tt', 'Tt', CROSS.seedlings)).toBe(10);
  });

  it('the test cross: Tt x tt gives 1 tall to 1 short, TT x tt gives all tall', () => {
    expect(tally(square(gametesOf('Tt'), gametesOf('tt')))).toEqual({ tall: 2, short: 2, TT: 0, Tt: 2, tt: 2 });
    expect(tally(square(gametesOf('TT'), gametesOf('tt')))).toEqual({ tall: 4, short: 0, TT: 0, Tt: 4, tt: 0 });
    expect(chanceShort('Tt', 'tt')).toBe(0.5);
    expect(chanceShort('TT', 'tt')).toBe(0);
    // the first check: 200 offspring of Tt x tt
    const check = station.checks[0];
    expect(check.kind === 'number' && check.answer).toBe(expectedShort('Tt', 'tt', 200));
    expect(expectedShort('Tt', 'tt', 200)).toBe(100);
  });

  it('the second check: only Tt x Tt gives two tall parents a short offspring', () => {
    const check = station.checks[1];
    expect(check.kind === 'mcq' && check.options[check.answer]).toBe('Tt and Tt');
    expect(chanceShort('TT', 'TT')).toBe(0);
    expect(chanceShort('TT', 'Tt')).toBe(0);
    expect(chanceShort('Tt', 'Tt')).toBeGreaterThan(0);
    // Tt x tt can give a short offspring, but one of those parents is short
    expect(phenotypeOf('tt')).toBe('short');
  });

  it('the drum plants the same seedlings every time: 31 tall and 9 short of 40, then 11 tall and 9 short of 20', () => {
    expect(FIRST_SEEDLINGS).toHaveLength(40);
    expect(tally(FIRST_SEEDLINGS)).toEqual({ tall: 31, short: 9, TT: 12, Tt: 19, tt: 9 });
    expect(TEST_SEEDLINGS).toHaveLength(20);
    expect(tally(TEST_SEEDLINGS)).toEqual({ tall: 11, short: 9, TT: 0, Tt: 11, tt: 9 });
    expect(draws('Tt', 'Tt', 40, CROSS.seed)).toEqual([...FIRST_SEEDLINGS]);
    // the explanation quotes these numbers
    expect(station.explain[2]).toContain('31 tall and 9 short');
    expect(station.explain[3]).toContain('11 tall and 9 short');
    // a homozygous tall plant never has a short offspring, whatever the draws
    expect(tally(draws('TT', 'tt', 200, 7)).short).toBe(0);
    // with many offspring the share of short plants comes close to 1 in 4
    const many = tally(draws('Tt', 'Tt', 4000, 3));
    expect(many.short / 4000).toBeGreaterThan(0.23);
    expect(many.short / 4000).toBeLessThan(0.27);
  });

  it('is worked from the alleles to the mystery plant', () => {
    const m = new PunnettModel();
    expect(m.phase).toBe('gametes');
    // an allele will not go into the other parent's gamete, nor into a gamete that has one
    expect(m.place(0, 0, 1, 0)).toBe('other');
    expect(m.place(0, 0, 0, 0)).toBe('ok');
    expect(m.place(0, 1, 0, 0)).toBe('taken');
    expect(m.place(0, 1, 0, 1)).toBe('ok');
    expect(m.nextLoose).toEqual([1, 0, 0]);
    // parent 2's alleles go in the other way round: the square still holds the same four offspring
    expect(m.place(1, 0, 1, 1)).toBe('ok');
    expect(m.place(1, 1, 1, 0)).toBe('ok');
    expect(m.gametes).toEqual([['T', 't'], ['t', 'T']]);
    expect(m.phase).toBe('predict');
    expect(m.drop(0, 0, 0)).toBe('no');
    m.predict(1);
    expect(m.predictionRight).toBe(true);
    expect(m.phase).toBe('boxes');
    // a gamete's copy goes only into its own column or row
    expect(m.drop(0, 0, 1)).toBe('line');
    expect(m.drop(1, 0, 2)).toBe('line');
    expect(m.drop(0, 0, 0)).toBe('ok');
    expect(m.drop(0, 0, 0)).toBe('taken');
    expect(m.genotypeIn(0)).toBeNull();
    expect(m.drop(1, 0, 0)).toBe('ok');
    expect(m.genotypeIn(0)).toBe('Tt');
    expect(m.nextBoxFor(0, 0)).toBe(2);
    for (let n = m.nextCopy; n; n = m.nextCopy) expect(m.drop(n[0], n[1], n[2])).toBe('ok');
    expect(m.offspring).toEqual(['Tt', 'tt', 'TT', 'Tt']);
    expect(tally(m.offspring)).toMatchObject({ tall: 3, short: 1 });
    expect(m.phase).toBe('drum');
    expect(m.plant(5)).toBe(5);
    expect(m.seedlings).toEqual(FIRST_SEEDLINGS.slice(0, 5));
    expect(m.plant(100)).toBe(35);
    expect(m.phase).toBe('ready');
    expect(m.counts).toMatchObject({ tall: 31, short: 9 });
    expect(m.plant(1)).toBe(0);
    expect(m.startTest()).toBe(true);
    expect(m.testing).toBe(true);
    expect(m.seedlings).toHaveLength(0);
    expect(m.plant(CROSS.testSeedlings)).toBe(20);
    expect(m.phase).toBe('verdict');
    expect(m.counts).toMatchObject({ tall: 11, short: 9 });
    // wrong answers are turned away with the reason, and the right one settles it
    expect(m.say('TT')).toBe(false);
    expect(verdictReason('TT', m.counts)).toContain('9 of the seedlings are short');
    expect(m.say('tt')).toBe(false);
    expect(verdictReason('tt', m.counts)).toContain('mystery plant is tall');
    expect(m.solved).toBe(false);
    expect(verdictReason('Tt', m.counts)).toBe('');
    expect(m.say('Tt')).toBe(true);
    expect(m.wrongVerdicts).toBe(2);
    expect(m.solved).toBe(true);
    expect(CROSS.mystery).toBe('Tt');
  });

  it('a wrong prediction still goes on, and is told so', () => {
    const m = new PunnettModel();
    for (let n = m.nextLoose; n; n = m.nextLoose) m.place(n[0], n[1], n[0], n[2]);
    m.predict(2);
    expect(m.predictionRight).toBe(false);
    expect(m.phase).toBe('boxes');
  });
});
