import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/fair/fair-wheel';
import { atMost, choose, exactly } from '../../../src/stations/chance';
import { CHANCE, expected, NEED, ROUND, WHEEL, WheelModel } from '../../../src/stations/sims/fair/fair-wheel.model';
import { angleOf, winners } from '../../../src/world/fair/prizewheel';

const WIN = winners(WHEEL.sectors, WHEEL.wins);
const all = [...station.explain, ...station.further!, ...station.checks.flatMap((c) => [c.prompt, c.feedback])].join(' ');

describe('chance', () => {
  it('counts choices and adds up to one', () => {
    expect([choose(10, 0), choose(10, 2), choose(10, 5), choose(10, 10), choose(20, 3), choose(4, 5)]).toEqual([1, 45, 252, 1, 1140, 0]);
    expect(atMost(10, 10, 0.25)).toBeCloseTo(1, 12);
    expect(atMost(1, 3, 0.5)).toBeCloseTo(0.5, 12);
  });
});

describe('the prize wheel', () => {
  it('has 3 winning sectors of 12, evenly spread', () => {
    expect(WIN.length).toBe(12);
    expect(WIN.filter(Boolean).length).toBe(3);
    expect(CHANCE).toBe(0.25);
    expect(winners(12, 6).filter(Boolean).length).toBe(6);
    expect(winners(12, 4).filter(Boolean).length).toBe(4);
    expect(angleOf(0, 12)).toBeCloseTo(Math.PI / 12, 9);
  });
  it('the numbers of the explanation', () => {
    expect(all).toContain('¼ × 200 = 50');
    // two standard deviations of the share after 1000 spins
    const sd = Math.sqrt((0.25 * 0.75) / 1000);
    expect(0.25 - 2 * sd).toBeCloseTo(0.22, 2);
    expect(0.25 + 2 * sd).toBeCloseTo(0.28, 2);
    expect(0.75 ** 5).toBeCloseTo(0.24, 2);
    expect(exactly(2, 10, 0.25)).toBeCloseTo(0.282, 3);
    expect(0.75 ** 8).toBeCloseTo(0.1001, 4);
    expect(45 * 0.0625 * 0.1001).toBeCloseTo(0.282, 3);
    expect(Math.sqrt(10 * 0.25 * 0.75)).toBeCloseTo(1.37, 2);
    expect(exactly(0, 10, 0.25)).toBeCloseTo(0.056, 3);
    // "most rounds give between 1 and 4 wins"
    expect(atMost(4, 10, 0.25) - exactly(0, 10, 0.25)).toBeGreaterThan(0.85);
    expect(0.75 ** 20).toBeCloseTo(0.003, 3);
    const c = station.checks[0];
    expect(c.kind === 'number' && c.answer).toBe((8 / 20) * 150);
  });
  it('the diagram shows the binomial distribution', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map((k) => expected(k).toFixed(2))).toEqual(['0.06', '0.19', '0.28', '0.25', '0.15', '0.06', '0.02']);
  });
  it('settles near a quarter, and rounds of ten spread as the binomial distribution says', () => {
    const m = new WheelModel(7);
    expect(m.open).toBe(false);
    m.spin(2000, WIN);
    expect(m.spins).toBe(2000);
    expect(m.share!).toBeGreaterThan(0.22);
    expect(m.share!).toBeLessThan(0.28);
    expect(m.canSpin).toBe(false);
    m.play(1000, WIN);
    expect(m.tally.reduce((a, b) => a + b, 0)).toBe(1000);
    for (let k = 0; k <= ROUND; k++) expect(Math.abs(m.tally[k] / 1000 - expected(k)), String(k)).toBeLessThan(0.045);
  });
  it('is solved after enough spins and enough rounds', () => {
    const m = new WheelModel(3);
    m.spin(NEED.spins, WIN);
    expect(m.open).toBe(true);
    expect(m.solved).toBe(false);
    m.play(NEED.rounds, WIN);
    expect(m.solved).toBe(true);
  });
});
