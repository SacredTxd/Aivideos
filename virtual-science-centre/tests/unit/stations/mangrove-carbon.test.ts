import { describe, expect, it } from 'vitest';
import { CARBON, station } from '../../../src/stations/data/mangrove/mangrove-carbon';
import { BALLS, CarbonModel, FLOWS, NOT_BY_AIR, PROCESSES, STORES, airInOut, netStored, signed, yearChange, yearPlan, type Process } from '../../../src/stations/sims/mangrove/mangrove-carbon.model';
import { StationSchema } from '../../../src/stations/types';

const counts = (m: CarbonModel) => ({ air: m.count('air'), tree: m.count('tree'), animal: m.count('animal'), mud: m.count('mud') });
/** Work handles in turn; every one must be accepted. */
function work(m: CarbonModel, ...steps: Process[]): void {
  for (const s of steps) expect(m.work(s).ok, s).toBe(true);
}
/** A model with two routes found, ready for the year crank. */
function routed(): CarbonModel {
  const m = new CarbonModel();
  work(m, 'photosynthesis', 'respire-tree', 'photosynthesis', 'feeding', 'respire-animal');
  expect(m.routesDone).toBe(true);
  return m;
}

describe('carbon table: the station', () => {
  it('passes the schema and is station 2 of the mangrove, Biology topic 11', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.id).toBe('mangrove-carbon');
    expect(station.hall).toBe('mangrove');
    expect(station.number).toBe(2);
    expect(station.syllabus).toEqual([expect.objectContaining({ subject: 'Biology', code: 'K325', topic: 11 })]);
    expect(station.sim).toBe('mangrove-carbon');
    expect(station.diagram).toBe('mangrove-carbon.svg');
  });
  it('starts with 10 balls in the air, 6 in the trees, 2 in the animals and 12 in the mud: 30 in all', () => {
    const m = new CarbonModel();
    expect(counts(m)).toEqual({ air: 10, tree: 6, animal: 2, mud: 12 });
    expect(counts(m)).toEqual(CARBON.start);
    expect(m.total).toBe(30);
    expect(BALLS).toBe(30);
  });
});

describe('carbon table: the direction of every step', () => {
  it('photosynthesis takes carbon from the air into the trees', () => {
    expect(FLOWS.photosynthesis).toMatchObject({ from: 'air', to: 'tree' });
  });
  it('photosynthesis is the only handle that takes carbon out of the air', () => {
    expect(PROCESSES.filter((p) => FLOWS[p]?.from === 'air')).toEqual(['photosynthesis']);
  });
  it('respiration, decomposition and combustion all return carbon to the air', () => {
    expect(FLOWS['respire-tree']).toMatchObject({ from: 'tree', to: 'air', name: 'Respiration' });
    expect(FLOWS['respire-animal']).toMatchObject({ from: 'animal', to: 'air', name: 'Respiration' });
    expect(FLOWS.decompose).toMatchObject({ from: 'litter', to: 'air', name: 'Decomposition' });
    expect(FLOWS.burn).toMatchObject({ from: 'tree', to: 'air', name: 'Combustion' });
    expect(FLOWS.decay).toMatchObject({ from: 'tree', to: 'air' });
    expect(FLOWS.disturbed).toMatchObject({ from: 'buried', to: 'air' });
  });
  it('feeding passes carbon from the one eaten to the eater', () => {
    expect(FLOWS.feeding).toMatchObject({ from: 'tree', to: 'animal' });
  });
  it('death and waste carry carbon onto the mud, and burial keeps it there', () => {
    expect(FLOWS['death-tree']).toMatchObject({ from: 'tree', to: 'litter' });
    expect(FLOWS['death-animal']).toMatchObject({ from: 'animal', to: 'litter' });
    expect(FLOWS.bury).toMatchObject({ from: 'litter', to: 'buried' });
    // nothing on the table takes buried carbon out again by hand
    expect(PROCESSES.filter((p) => FLOWS[p]?.from === 'buried')).toEqual([]);
  });
  it('air straight into an animal does not happen, and the table says why', () => {
    expect(FLOWS['air-animal']).toBeNull();
    const m = new CarbonModel();
    const r = m.work('air-animal');
    expect(r.ok).toBe(false);
    expect(!r.ok && r.reason).toBe(NOT_BY_AIR);
    expect(NOT_BY_AIR).toMatch(/only by feeding/);
    expect(counts(m)).toEqual(CARBON.start);
  });
});

describe('carbon table: working the handles', () => {
  it('each handle moves one ball and the total never changes', () => {
    const m = new CarbonModel();
    work(m, 'photosynthesis');
    expect(counts(m)).toEqual({ air: 9, tree: 7, animal: 2, mud: 12 });
    work(m, 'feeding');
    expect(counts(m)).toEqual({ air: 9, tree: 6, animal: 3, mud: 12 });
    work(m, 'death-animal');
    expect(counts(m)).toEqual({ air: 9, tree: 6, animal: 2, mud: 13 });
    expect(m.countAt('litter')).toBe(1);
    work(m, 'decompose');
    expect(counts(m)).toEqual({ air: 10, tree: 6, animal: 2, mud: 12 });
    work(m, 'burn', 'respire-tree', 'respire-animal', 'death-tree', 'bury');
    expect(counts(m)).toEqual({ air: 13, tree: 3, animal: 1, mud: 13 });
    expect(m.total).toBe(30);
  });
  it('a handle with nothing to move is refused with the reason', () => {
    const m = new CarbonModel();
    const r = m.work('decompose');
    expect(!r.ok && r.reason).toMatch(/no dead matter or waste/);
    expect(m.work('bury').ok).toBe(false);
    for (let i = 0; i < 10; i++) work(m, 'photosynthesis');
    const empty = m.work('photosynthesis');
    expect(!empty.ok && empty.reason).toMatch(/no carbon dioxide left/);
    expect(m.total).toBe(30);
  });
});

describe('carbon table: following the gold ball', () => {
  it('air, trees, air is one route; the same stores again is not a new one', () => {
    const m = new CarbonModel();
    work(m, 'photosynthesis');
    expect(m.balls[m.marked!]).toBe('tree');
    work(m, 'respire-tree');
    expect(m.routes).toEqual(['air → trees → air']);
    expect(m.outcome).toBe('new');
    work(m, 'photosynthesis', 'burn');
    expect(m.routes).toEqual(['air → trees → air']);
    expect(m.outcome).toBe('repeat');
    expect(m.routesDone).toBe(false);
  });
  it('air, trees, animals, mud, air is a second route', () => {
    const m = new CarbonModel();
    work(m, 'photosynthesis', 'respire-tree', 'photosynthesis', 'feeding', 'death-animal', 'decompose');
    expect(m.routes).toEqual(['air → trees → air', 'air → trees → animals → mud → air']);
    expect(m.routesDone).toBe(true);
    expect(CARBON.routes).toBe(2);
  });
  it('a buried gold ball stays buried and the mark moves to a ball in the air', () => {
    const m = new CarbonModel();
    work(m, 'photosynthesis', 'death-tree');
    const was = m.marked!;
    work(m, 'bury');
    expect(m.outcome).toBe('buried');
    expect(m.balls[was]).toBe('buried');
    expect(m.marked).not.toBe(was);
    expect(m.balls[m.marked!]).toBe('air');
    expect(m.routes).toEqual([]);
  });
});

describe('carbon table: a model year', () => {
  it('forest standing: 3 balls leave the air and 2 come back; the air loses 1 and the mud gains 1', () => {
    expect(airInOut(false)).toEqual({ out: 3, back: 2 });
    expect(yearChange(false)).toEqual({ air: -1, tree: 0, animal: 0, mud: 1 });
    expect(yearPlan(false).filter((s) => s === 'photosynthesis')).toHaveLength(CARBON.standing.photosynthesis);
    expect(yearPlan(false).filter((s) => s === 'bury')).toHaveLength(1);
  });
  it('forest cleared: no photosynthesis, 2 balls from the felled trees and 1 from the mud; the air gains 3', () => {
    expect(airInOut(true)).toEqual({ out: 0, back: 3 });
    expect(yearChange(true)).toEqual({ air: 3, tree: -2, animal: 0, mud: -1 });
    expect(yearPlan(true)).not.toContain('photosynthesis');
    expect(CARBON.cleared.burnt + CARBON.cleared.decayed).toBe(2);
  });
  it('a year changes the stores by amounts that add up to zero', () => {
    for (const cleared of [false, true]) expect(STORES.reduce((sum, s) => sum + yearChange(cleared)[s], 0)).toBe(0);
  });
  it('the crank waits until two routes are found', () => {
    const m = new CarbonModel();
    const r = m.crank();
    expect(!r.ok && r.reason).toMatch(/two different routes/);
  });
  it('the first turn puts every ball back, then each year with the forest standing moves 1 from the air to the mud', () => {
    const m = routed();
    expect(m.crank().ok).toBe(true);
    expect(counts(m)).toEqual({ air: 9, tree: 6, animal: 2, mud: 13 });
    expect(m.last).toMatchObject({ cleared: false, year: 1, change: { air: -1, mud: 1 } });
    expect(m.crank().ok).toBe(true);
    expect(counts(m)).toEqual({ air: 8, tree: 6, animal: 2, mud: 14 });
    expect(m.countAt('litter')).toBe(0);
    expect(m.total).toBe(30);
  });
  it('conserves the total every year, standing and cleared, until the model runs out', () => {
    const m = routed();
    let years = 0;
    while (m.crank().ok) {
      years++;
      expect(m.total).toBe(30);
      expect(m.count('air')).toBe(10 - years);
      expect(m.count('mud')).toBe(12 + years);
    }
    expect(years).toBe(8);
    expect(m.whyNoCrank()).toMatch(/run out of balls/);
    m.cyclePrediction();
    expect(m.toggleForest()).toBe(true);
    years = 0;
    while (m.crank().ok) {
      years++;
      expect(m.total).toBe(30);
      expect(counts(m)).toEqual({ air: 10 + 3 * years, tree: 6 - 2 * years, animal: 2, mud: 12 - years });
    }
    expect(years).toBe(3);
    expect(m.whyNoCrank()).toMatch(/felled trees has gone to the air/);
  });
});

describe('carbon table: predicting, then clearing the forest', () => {
  it('the prediction waits for a year with the forest standing', () => {
    const m = routed();
    expect(m.canPredict()).toBe(false);
    expect(m.cyclePrediction()).toBe(false);
    m.crank();
    expect(m.canPredict()).toBe(true);
    expect(m.cyclePrediction()).toBe(true);
    expect(m.prediction).toBe('rises');
    m.cyclePrediction();
    expect(m.prediction).toBe('same');
    m.cyclePrediction();
    expect(m.prediction).toBe('falls');
    expect(m.matched).toBe(false);
  });
  it('the tree block cannot be lifted before the routes, a standing year and a prediction', () => {
    const m = new CarbonModel();
    expect(m.toggleForest()).toBe(false);
    expect(m.whyNoLift()).toMatch(/two different routes/);
    work(m, 'photosynthesis', 'respire-tree', 'photosynthesis', 'feeding', 'respire-animal');
    expect(m.whyNoLift()).toMatch(/year crank/);
    m.crank();
    expect(m.whyNoLift()).toMatch(/predict/);
    m.predict('rises');
    expect(m.whyNoLift()).toBe('');
  });
  it('cleared, the balls go back to the start, nothing photosynthesises and the air gains 3 a year', () => {
    const m = routed();
    m.crank();
    m.predict('rises');
    expect(m.toggleForest()).toBe(true);
    expect(m.cleared).toBe(true);
    expect(counts(m)).toEqual(CARBON.start);
    expect(m.work('photosynthesis').ok).toBe(false);
    expect(m.whyNot('photosynthesis')).toMatch(/cleared/);
    expect(m.crank().ok).toBe(true);
    expect(counts(m)).toEqual({ air: 13, tree: 4, animal: 2, mud: 11 });
    expect(m.last).toMatchObject({ cleared: true, year: 1, change: { air: 3, tree: -2, mud: -1 } });
    expect(m.matched).toBe(true);
    expect(m.solved).toBe(true);
    // the prediction stands once the forest is cleared
    expect(m.predict('falls')).toBe(false);
  });
  it('is solved only with the routes, a standing year, a prediction and a cleared year', () => {
    const m = routed();
    expect(m.solved).toBe(false);
    m.crank();
    expect(m.solved).toBe(false);
    m.predict('same');
    expect(m.solved).toBe(false);
    m.toggleForest();
    expect(m.solved).toBe(false);
    m.crank();
    expect(m.solved).toBe(true);
  });
});

describe('carbon table: the checks and the words', () => {
  it('a sink that takes in 120 units and returns 70 + 40 stores 10 units', () => {
    const [number] = station.checks;
    expect(number.kind).toBe('number');
    if (number.kind !== 'number') return;
    expect(number.answer).toBe(netStored(120, [70, 40]));
    expect(number.answer).toBe(10);
    expect(number.prompt).toContain('120 units');
    expect(number.feedback).toContain('120 − (70 + 40) = 10 units');
    expect(number.unit.length).toBeGreaterThan(0);
  });
  it('photosynthesis is the one process that removes carbon dioxide from the air', () => {
    const mcq = station.checks[1];
    expect(mcq.kind).toBe('mcq');
    if (mcq.kind !== 'mcq') return;
    expect(mcq.options[mcq.answer]).toBe('Photosynthesis');
    expect(mcq.options).toEqual(expect.arrayContaining(['Respiration', 'Decomposition', 'Combustion']));
  });
  it('the explanation gives the model year the table ran', () => {
    const text = station.explain.join(' ');
    const standing = airInOut(false);
    const cleared = yearChange(true);
    expect(text).toContain(`${standing.out} balls left the air by photosynthesis and only ${standing.back} came back`);
    expect(text).toContain(`the air lost ${-yearChange(false).air} ball and the mud gained ${yearChange(false).mud}`);
    expect(text).toContain(`the air gained ${cleared.air} balls in a year`);
    expect(text).toContain('model’s own');
  });
  it('writes a change with its sign', () => {
    expect(signed(3)).toBe('+3');
    expect(signed(-1)).toBe('−1');
    expect(signed(0)).toBe('0');
  });
});
