import { describe, expect, it } from 'vitest';
import { STRETCH, station } from '../../../src/stations/data/body/body-dna';
import { BASES, BASE_NAMES, DnaModel, GUESSES, RIGHT_GUESS, TEMPLATE, complementOf, countBases, guanineFor, partnerOf, percentOf } from '../../../src/stations/sims/body/body-dna.model';
import { StationSchema } from '../../../src/stations/types';
import { ANCHORS, BASE_PAIR, type Base } from '../../../src/world/body/layout';

const strand = (s: string): Base[] => [...s] as Base[];

describe('the DNA bench', () => {
  it('keeps to the station schema', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.hall).toBe('body');
    expect(station.number).toBe(7);
    expect(station.syllabus[0]).toMatchObject({ subject: 'Biology', topic: 12 });
    const a = ANCHORS['body-dna'];
    expect(station.position[0]).toBeCloseTo(a.x + Math.sin(a.yaw) * 2.6, 5);
    expect(station.position[2]).toBeCloseTo(a.z + Math.cos(a.yaw) * 2.6, 5);
  });

  it('pairs A with T and C with G, and nothing else', () => {
    expect(BASE_PAIR).toEqual({ A: 'T', T: 'A', C: 'G', G: 'C' });
    expect(partnerOf('A')).toBe('T');
    expect(partnerOf('T')).toBe('A');
    expect(partnerOf('C')).toBe('G');
    expect(partnerOf('G')).toBe('C');
    for (const b of BASES) expect(partnerOf(partnerOf(b))).toBe(b);
    expect(BASE_NAMES).toEqual({ A: 'adenine', T: 'thymine', C: 'cytosine', G: 'guanine' });
  });

  it('works out the complementary strand, as the first check asks', () => {
    expect(complementOf(strand('ATGCC')).join(' ')).toBe('T A C G G');
    const check = station.checks[0];
    expect(check.kind === 'mcq' && check.options[check.answer]).toBe('T A C G G');
    expect(STRETCH.template).toBe('AGATGACATG');
    expect(TEMPLATE).toHaveLength(10);
    expect(complementOf(TEMPLATE).join('')).toBe('TCTACTGTAC');
  });

  it('counts the bases: unequal on one strand, A = T and C = G on the finished stretch', () => {
    // the top strand by itself: 4 A, 2 T, 1 C, 3 G
    expect(countBases([...TEMPLATE])).toEqual({ A: 4, T: 2, C: 1, G: 3 });
    // the strand built under it: 2 A, 4 T, 3 C, 1 G
    expect(countBases(complementOf(TEMPLATE))).toEqual({ A: 2, T: 4, C: 3, G: 1 });
    // both together: 6 A, 6 T, 4 C, 4 G of twenty bases
    const all = countBases([...TEMPLATE], complementOf(TEMPLATE));
    expect(all).toEqual({ A: 6, T: 6, C: 4, G: 4 });
    expect(all.A + all.T + all.C + all.G).toBe(20);
    expect(percentOf(all.A, 20)).toBe(30);
    expect(percentOf(all.T, 20)).toBe(30);
    expect(percentOf(all.C, 20)).toBe(20);
    expect(percentOf(all.G, 20)).toBe(20);
    expect(station.explain[2]).toContain('6 A and 6 T, 4 C and 4 G');
    expect(station.explain[2]).toContain('30% A, 30% T, 20% C and 20% G');
  });

  it('works the second check: 30% A means 20% G', () => {
    // T = A = 30%, so A + T = 60%; C + G = 40%, and C = G, so G = 20%
    expect(guanineFor(30)).toBe(20);
    expect((100 - 30 - 30) / 2).toBe(20);
    expect(guanineFor(25)).toBe(25);
    expect(guanineFor(50)).toBe(0);
    const check = station.checks[1];
    expect(check.kind === 'number' && check.answer).toBe(guanineFor(30));
    expect(check.kind === 'number' && check.unit).toBe('%');
  });

  it('lets a block into a gap only opposite its partner', () => {
    const m = new DnaModel();
    expect(m.nextEmpty).toBe(0);
    // the first base of the top strand is A: only T fits
    expect(m.offer(0, 'A')).toBe('wrong');
    expect(m.offer(0, 'C')).toBe('wrong');
    expect(m.offer(0, 'G')).toBe('wrong');
    expect(m.refused).toBe(3);
    expect(m.placed).toBe(0);
    expect(m.offer(0, 'T')).toBe('fits');
    expect(m.built[0]).toBe('T');
    expect(m.offer(0, 'T')).toBe('taken');
    expect(m.offer(-1, 'T')).toBe('taken');
    expect(m.offer(10, 'T')).toBe('taken');
    expect(m.nextEmpty).toBe(1);
    // gaps may be filled in any order
    expect(m.offer(9, 'C')).toBe('fits');
    expect(m.last).toEqual({ slot: 9, base: 'C', result: 'fits' });
    expect(m.counts).toEqual({ A: 4, T: 3, C: 2, G: 3 });
  });

  it('asks half-way which base will match A on the counter, and is solved when the strand is whole', () => {
    const m = new DnaModel();
    const answer = complementOf(TEMPLATE);
    for (let i = 0; i < STRETCH.askAfter; i++) expect(m.offer(i, answer[i])).toBe('fits');
    expect(m.asking).toBe(true);
    expect(m.offer(5, answer[5])).toBe('ask');
    expect(m.placed).toBe(5);
    // half-way the counter does not give the answer away: 5 A, 4 T, 3 C, 3 G
    expect(m.counts).toEqual({ A: 5, T: 4, C: 3, G: 3 });
    m.answer('C');
    expect(m.asking).toBe(false);
    expect(m.guessRight).toBe(false);
    for (let i = STRETCH.askAfter; i < TEMPLATE.length; i++) expect(m.offer(i, answer[i])).toBe('fits');
    expect(m.complete).toBe(true);
    expect(m.solved).toBe(true);
    expect(m.nextEmpty).toBe(-1);
    expect(m.built).toEqual(answer);
    expect(m.counts).toEqual({ A: 6, T: 6, C: 4, G: 4 });
    expect(GUESSES).toEqual(['T', 'C', 'G']);
    expect(RIGHT_GUESS).toBe('T');
    expect(m.counts.A).toBe(m.counts[RIGHT_GUESS]);
    const right = new DnaModel();
    for (let i = 0; i < 5; i++) right.offer(i, answer[i]);
    right.answer('T');
    expect(right.guessRight).toBe(true);
    // an answer given before the question is asked does not count
    const early = new DnaModel();
    early.answer('T');
    expect(early.guess).toBeNull();
  });
});
