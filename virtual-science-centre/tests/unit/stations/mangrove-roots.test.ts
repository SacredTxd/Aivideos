import { describe, expect, it } from 'vitest';
import { OSMOSIS, station } from '../../../src/stations/data/mangrove/mangrove-roots';
import {
  BEAKERS,
  FLOWS,
  OsmosisModel,
  POTENTIAL,
  cellsFor,
  flowFor,
  flowIn,
  grams,
  lengthAfter,
  massAfter,
  mm,
  percent,
  percentChange,
  progress,
} from '../../../src/stations/sims/mangrove/mangrove-roots.model';

/** A model with all three strips lowered, soaked and measured. */
function measured(): OsmosisModel {
  const m = new OsmosisModel();
  for (const b of BEAKERS) m.lower(b);
  m.tick(OSMOSIS.soakSeconds);
  for (const b of BEAKERS) expect(m.lift(b)).toBe(true);
  return m;
}

describe('osmosis: the direction of water movement', () => {
  it('water molecules move, overall, from the higher water potential to the lower', () => {
    expect(flowFor('higher')).toBe('in');
    expect(flowFor('same')).toBe('none');
    expect(flowFor('lower')).toBe('out');
  });
  it('distilled water has the higher water potential, seawater the lower', () => {
    expect(POTENTIAL).toEqual({ water: 'higher', equal: 'same', sea: 'lower' });
    expect(flowIn('water')).toBe('in');
    expect(flowIn('equal')).toBe('none');
    expect(flowIn('sea')).toBe('out');
  });
  it('a cell that gains water is turgid, one that loses water is plasmolysed', () => {
    expect(cellsFor('in')).toBe('turgid');
    expect(cellsFor('none')).toBe('unchanged');
    expect(cellsFor('out')).toBe('plasmolysed');
  });
});

describe('osmosis: the figures on the bench', () => {
  it('a fresh strip is 100 mm and 10.0 g', () => {
    expect(mm(lengthAfter('water', 0))).toBe('100 mm');
    expect(grams(massAfter('sea', 0))).toBe('10.0 g');
  });
  it('after the soak: 104 mm and 10.8 g in distilled water', () => {
    expect(lengthAfter('water')).toBeCloseTo(100 * 1.04, 9);
    expect(massAfter('water')).toBeCloseTo(10 * 1.08, 9);
    expect(mm(lengthAfter('water'))).toBe('104 mm');
    expect(grams(massAfter('water'))).toBe('10.8 g');
  });
  it('after the soak: no change in the solution with the same water potential as the cell sap', () => {
    expect(lengthAfter('equal')).toBe(100);
    expect(massAfter('equal')).toBe(10);
  });
  it('after the soak: 92 mm and 8.4 g in seawater', () => {
    expect(lengthAfter('sea')).toBeCloseTo(100 * 0.92, 9);
    expect(massAfter('sea')).toBeCloseTo(10 * 0.84, 9);
    expect(mm(lengthAfter('sea'))).toBe('92 mm');
    expect(grams(massAfter('sea'))).toBe('8.4 g');
  });
  it('percentage change = change ÷ value at the start × 100%', () => {
    expect(percentChange(10, 10.8)).toBeCloseTo(8, 9);
    expect(percentChange(10, 8.4)).toBeCloseTo(-16, 9);
    expect(percentChange(100, 104)).toBeCloseTo(4, 9);
    expect(percentChange(100, 92)).toBeCloseTo(-8, 9);
    expect(percent(percentChange(OSMOSIS.mass, massAfter('water')))).toBe('+8%');
    expect(percent(percentChange(OSMOSIS.mass, massAfter('equal')))).toBe('0%');
    expect(percent(percentChange(OSMOSIS.mass, massAfter('sea')))).toBe('−16%');
  });
  it('the sign of each change agrees with the direction of water movement', () => {
    for (const b of BEAKERS) {
      const sign = Math.sign(massAfter(b) - OSMOSIS.mass);
      expect(sign, b).toBe(flowIn(b) === 'in' ? 1 : flowIn(b) === 'out' ? -1 : 0);
      expect(Math.sign(lengthAfter(b) - OSMOSIS.length), b).toBe(sign);
    }
  });
  it('the change is quick at first, slows down and is complete at the end of the soak', () => {
    expect(progress(0)).toBe(0);
    expect(progress(OSMOSIS.soakMinutes / 2)).toBeCloseTo(0.75, 9);
    expect(progress(OSMOSIS.soakMinutes)).toBe(1);
    expect(progress(OSMOSIS.soakMinutes * 3)).toBe(1);
    expect(massAfter('sea', 20)).toBeCloseTo(10 * (1 - 0.16 * 0.75), 9);
  });
});

describe('osmosis: the bench', () => {
  it('a strip must soak for the whole 40 minutes before it is lifted out', () => {
    const m = new OsmosisModel();
    expect(m.lift('sea')).toBe(false);
    expect(m.lower('sea')).toBe(true);
    expect(m.lower('sea')).toBe(false);
    m.tick(OSMOSIS.soakSeconds / 2);
    expect(m.minutes.sea).toBeCloseTo(20, 9);
    expect(m.step('sea')).toBe(null);
    expect(m.lift('sea')).toBe(false);
    m.tick(OSMOSIS.soakSeconds / 2);
    expect(m.soaked('sea')).toBe(true);
    expect(m.step('sea')).toBe('lift');
    expect(m.lift('sea')).toBe(true);
    expect(m.measured.sea).toBe(true);
    // out of the liquid it changes no more
    m.tick(60);
    expect(m.minutes.sea).toBe(OSMOSIS.soakMinutes);
    expect(m.minutes.water).toBe(0);
  });
  it('only one strip is on the balance at a time', () => {
    const m = measured();
    expect(m.onBalance).toBe('sea');
    expect(m.where).toEqual({ water: 'dish', equal: 'dish', sea: 'balance' });
    expect(m.lift('water')).toBe(true);
    expect(m.where).toEqual({ water: 'balance', equal: 'dish', sea: 'dish' });
    expect(m.rest('water')).toBe(true);
    expect(m.onBalance).toBe(null);
  });
  it('the arrow cannot be turned before the strip is measured', () => {
    const m = new OsmosisModel();
    expect(m.turn('water')).toBe(null);
    m.lower('water');
    m.tick(OSMOSIS.soakSeconds);
    expect(m.answer('water', 'in')).toBe(null);
    m.lift('water');
    expect(m.answer('water', 'in')?.ok).toBe(true);
  });
  it('says why a wrong direction does not fit what was measured', () => {
    const m = measured();
    expect(m.answer('sea', 'in')).toEqual({ ok: false, reason: 'This strip became shorter and lighter, so its cells lost water. Turn the arrow again.' });
    expect(m.answer('water', 'out')?.reason).toMatch(/longer and heavier, so its cells gained water/);
    expect(m.answer('equal', 'in')?.reason).toMatch(/did not change in length or in mass/);
    expect(m.answer('sea', 'out')?.reason).toMatch(/lower water potential than the cell sap.*out of the cells/);
    expect(m.answer('water', 'in')?.reason).toMatch(/higher water potential than the cell sap.*into the cells/);
    expect(m.answer('equal', 'none')?.reason).toMatch(/same water potential as the cell sap.*no net movement/);
  });
  it('the arrow steps through into, no net movement and out of', () => {
    const m = measured();
    const seen = [];
    for (let i = 0; i < 4; i++) {
      m.turn('sea');
      seen.push(m.flow.sea);
    }
    expect(seen).toEqual([...FLOWS, FLOWS[0]]);
  });
  it('is solved only when all three strips are measured and all three directions are right', () => {
    const m = measured();
    expect(m.solved).toBe(false);
    m.answer('water', 'in');
    m.answer('equal', 'none');
    expect(m.solved).toBe(false);
    m.answer('sea', 'in');
    expect(m.solved).toBe(false);
    m.answer('sea', 'out');
    expect(m.solved).toBe(true);
  });
});

describe('osmosis: the station', () => {
  it('is station 3 of the mangrove, for Biology topic 2', () => {
    expect(station.id).toBe('mangrove-roots');
    expect(station.hall).toBe('mangrove');
    expect(station.number).toBe(3);
    expect(station.syllabus[0]).toMatchObject({ subject: 'Biology', code: 'K325', topic: 2 });
  });
  it('the checks agree with the model', () => {
    const [why, sum] = station.checks;
    expect(why.kind === 'mcq' && why.options[why.answer]).toMatch(/lower water potential than the cell sap.*out of the cells/);
    expect(flowIn('sea')).toBe('out');
    expect(sum.kind === 'number' && sum.answer).toBeCloseTo(percentChange(OSMOSIS.mass, massAfter('water')), 9);
    expect(sum.kind === 'number' && sum.prompt).toContain(`${grams(OSMOSIS.mass)}`);
    expect(sum.kind === 'number' && sum.prompt).toContain(`${grams(massAfter('water'))}`);
    expect(sum.kind === 'number' && sum.prompt).toContain(`${OSMOSIS.soakMinutes} minutes`);
  });
  it('the explanation uses the syllabus words and says the figures are model values', () => {
    const text = station.explain.join(' ');
    for (const word of ['net movement of water molecules', 'higher water potential', 'lower water potential', 'partially permeable membrane', 'turgid', 'plasmolysis', 'cell wall', 'model values', 'Enrichment'])
      expect(text).toContain(word);
  });
});
