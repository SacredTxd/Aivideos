import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/mangrove/mangrove-breathing-roots';
import { AERIAL, AIR, daysToFall, INFLOW, LEAN, oxygenAfter, ROOTS, RootsModel, TANK, type Root } from '../../../src/stations/sims/mangrove/mangrove-breathing-roots.model';

const days = (m: RootsModel, n: number): void => {
  for (let i = 0; i < n * 100; i++) m.tick(TANK.daySeconds / 100);
};
/** plant, wait for the reading, push */
const test = (m: RootsModel, r: Root): void => {
  m.plant(r);
  days(m, TANK.settleDays + 0.1);
  m.pushed();
};

describe('oxygen in the roots', () => {
  it('settles where what comes in equals what is used', () => {
    expect(INFLOW).toBeCloseTo(1.875);
    expect(INFLOW * (AIR.outside - AIR.open)).toBeCloseTo(AIR.used);
    expect(oxygenAfter(AIR.open, 5, true)).toBeCloseTo(AIR.open);
    expect(oxygenAfter(AIR.start, 2, true)).toBeCloseTo(17, 0);
    // stepping in small parts gives the same as one long step
    let o = AIR.start as number;
    for (let i = 0; i < 100; i++) o = oxygenAfter(o, 0.01, true);
    expect(o).toBeCloseTo(oxygenAfter(AIR.start, 1, true));
  });
  it('covered, it falls from 17% to 2% in the two days of the check', () => {
    expect(daysToFall(17, 2)).toBe(2);
    expect(oxygenAfter(17, 1, false)).toBeCloseTo(9.5);
    expect(oxygenAfter(17, 2, false)).toBeCloseTo(2);
    expect(oxygenAfter(17, 9, false)).toBe(AIR.least);
    const c = station.checks[1];
    expect(c.kind === 'number' && c.answer).toBe(daysToFall(AIR.open, AIR.least));
    // six hours under the tide cost less than 2 percentage points
    expect(17 - oxygenAfter(17, 6 / 24, false)).toBeCloseTo(1.875);
  });
  it('the values lie inside what was measured: 15% to 18% open, 2% or less covered', () => {
    expect(AIR.open).toBeGreaterThanOrEqual(15);
    expect(AIR.open).toBeLessThanOrEqual(18);
    expect(AIR.least).toBeLessThanOrEqual(2);
    expect(AIR.outside).toBe(21);
  });
});

describe('the tank', () => {
  it('ordinary roots run out of oxygen, the others do not', () => {
    const m = new RootsModel();
    for (const r of ROOTS) {
      test(m, r);
      expect(m.air[r]).toBe(AERIAL[r] ? 17 : 2);
    }
    expect(m.allMeasured && m.allPushed).toBe(true);
    expect(m.solved).toBe(false);
  });
  it('wax and the tide both shut the air out, and it comes back', () => {
    for (const how of ['wax', 'tide'] as const) {
      const m = new RootsModel();
      m.plant('pencil');
      days(m, 3);
      expect(m.oxygen).toBeCloseTo(17, 1);
      if (how === 'wax') m.wax(true);
      else m.setTide(1);
      expect(m.cover).toBe(how);
      days(m, 2.01);
      expect(m.oxygen).toBeCloseTo(2);
      expect(m.ranOut).toBe(how);
      m.wax(false);
      m.setTide(0);
      days(m, 3);
      expect(m.oxygen).toBeCloseTo(17, 0);
    }
  });
  it('ordinary roots have no pores to cover', () => {
    const m = new RootsModel();
    m.plant('plain');
    expect(m.wax(true)).toBe(false);
    m.setTide(1);
    expect(m.cover).toBeNull();
  });
  it('is solved only with the whole table and the best roots in the mud', () => {
    expect(RootsModel.best()).toBe('prop');
    expect(Math.min(...ROOTS.map((r) => LEAN[r]))).toBe(LEAN.prop);
    const m = new RootsModel();
    test(m, 'prop');
    m.wax(true);
    days(m, 2.1);
    for (const r of ['plain', 'knee', 'pencil'] as const) test(m, r);
    expect(m.known).toBe(true);
    expect(m.solved).toBe(false);
    m.plant('prop');
    expect(m.solved).toBe(true);
  });
});
