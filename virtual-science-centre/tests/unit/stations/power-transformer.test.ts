import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/power/power-transformer';
import { BENCH, GRID, TransformerModel, grid, lineCurrent, lineDrop, powerLost, secondaryCurrent, secondaryVolts } from '../../../src/stations/sims/power/power-transformer.model';

const run = (m: TransformerModel, seconds: number) => {
  const events: string[] = [];
  for (let t = 0; t < seconds; t += 1 / 60) events.push(...m.step(1 / 60));
  return events;
};

describe('transformer bench', () => {
  it('has a primary coil of 200 turns on 12 V and loose coils of 100, 200 and 400 turns', () => {
    expect(BENCH.primaryTurns).toBe(200);
    expect(BENCH.supplyVolts).toBe(12);
    expect([...BENCH.coils]).toEqual([100, 200, 400]);
  });
  it('gives 6 V, 12 V and 24 V: Vs = Vp x Ns / Np', () => {
    expect(secondaryVolts(12, 200, 100)).toBe(6);
    expect(secondaryVolts(12, 200, 200)).toBe(12);
    expect(secondaryVolts(12, 200, 400)).toBe(24);
    // every reading fits on the meter's scale
    for (const turns of BENCH.coils) expect(secondaryVolts(12, 200, turns)).toBeLessThanOrEqual(BENCH.meterFull);
  });
  it('keeps Vp / Vs equal to Np / Ns', () => {
    for (const turns of BENCH.coils) expect(BENCH.supplyVolts / secondaryVolts(BENCH.supplyVolts, BENCH.primaryTurns, turns)).toBeCloseTo(BENCH.primaryTurns / turns, 12);
  });
  it('induces nothing on steady d.c.', () => {
    for (const turns of BENCH.coils) expect(secondaryVolts(12, 200, turns, 'dc')).toBe(0);
  });
  it('loses no power in an ideal transformer: Vp x Ip = Vs x Is', () => {
    // 12 V and 2 A in; 24 V out means 1 A out
    expect(secondaryCurrent(12, 2, 24)).toBe(1);
    expect(12 * 2).toBe(24 * secondaryCurrent(12, 2, 24));
    // stepping up ten times makes the current ten times smaller
    expect(secondaryCurrent(200, 10, 2000)).toBe(1);
  });
  it('reads the voltmeter from the coil on the core', () => {
    const m = new TransformerModel();
    expect(m.volts).toBe(0);
    m.coil = 100;
    expect(m.volts).toBe(6);
    m.coil = 400;
    expect(m.volts).toBe(24);
    m.supply = 'dc';
    expect(m.volts).toBe(0);
  });
});

describe('model power line', () => {
  it('sends 2000 W along a 10 ohm line from a 200 V generator, with 1 : 10 transformers', () => {
    expect(GRID).toMatchObject({ power: 2000, generatorVolts: 200, lineOhms: 10, ratio: 10 });
  });
  it('straight from the generator: 10 A, 1000 W lost, 1000 W and 100 V at the town', () => {
    expect(lineCurrent(2000, 200)).toBe(10);
    expect(powerLost(10, 10)).toBe(1000);
    expect(lineDrop(10, 10)).toBe(100);
    const g = grid('direct', 'direct');
    expect(g.state).toBe('direct');
    expect(g.lineVolts).toBe(200);
    expect(g.lineAmps).toBe(10);
    expect(g.lost).toBe(1000);
    expect(g.delivered).toBe(1000);
    expect(g.townVolts).toBe(100);
    expect(g.share).toBe(0.5);
    // the power reaching the town is the town's voltage times the current
    expect(g.townVolts * g.lineAmps).toBe(g.delivered);
  });
  it('through the transformers: 2000 V, 1.0 A, 10 W lost, 1990 W and 199 V at the town', () => {
    expect(lineCurrent(2000, 2000)).toBe(1);
    expect(powerLost(1, 10)).toBe(10);
    expect(lineDrop(1, 10)).toBe(10);
    const g = grid('transformer', 'transformer');
    expect(g.state).toBe('stepped');
    expect(g.lineVolts).toBe(2000);
    expect(g.lineAmps).toBe(1);
    expect(g.lost).toBe(10);
    expect(g.delivered).toBe(1990);
    expect(g.townVolts).toBe(199);
    expect(g.share).toBeCloseTo(0.995, 12);
    // the step-down transformer is ideal too: 1990 V x 1.0 A in, 199 V x 10 A out
    expect(g.townVolts * secondaryCurrent(1990, 1, 199)).toBe(g.delivered);
  });
  it('ten times the voltage means a tenth of the current and a hundredth of the loss', () => {
    const low = grid('direct', 'direct');
    const high = grid('transformer', 'transformer');
    expect(low.lineAmps / high.lineAmps).toBe(10);
    expect(low.lost / high.lost).toBe(100);
  });
  it('carries no current with a switch open, or with a transformer at one end only', () => {
    expect(grid('open', 'open')).toMatchObject({ state: 'open', lineVolts: 0, lineAmps: 0, lost: 0, delivered: 0 });
    expect(grid('direct', 'open')).toMatchObject({ state: 'open', lineVolts: 200, lineAmps: 0 });
    expect(grid('open', 'direct')).toMatchObject({ state: 'open', lineVolts: 0, lineAmps: 0 });
    expect(grid('transformer', 'direct')).toMatchObject({ state: 'too-high', lineVolts: 2000, lineAmps: 0, delivered: 0 });
    expect(grid('direct', 'transformer')).toMatchObject({ state: 'too-low', lineVolts: 200, lineAmps: 0, delivered: 0 });
    // what the readout says about those two cases
    expect(GRID.generatorVolts * GRID.ratio).toBe(2000);
    expect(GRID.generatorVolts / GRID.ratio).toBe(20);
  });
});

describe('transformer station: the goal', () => {
  it('needs a reading from each coil, steady d.c. tried, and the line run both ways', () => {
    const m = new TransformerModel();
    expect(run(m, 2)).toEqual([]);
    for (const turns of BENCH.coils) {
      m.coil = null;
      run(m, 0.2);
      m.coil = turns;
      expect(run(m, 1)).toEqual(['reading']);
    }
    expect([...m.readings.entries()]).toEqual([
      [100, 6],
      [200, 12],
      [400, 24],
    ]);
    expect(m.benchDone).toBe(false);
    m.supply = 'dc';
    expect(run(m, 1)).toEqual(['dc']);
    expect(m.benchDone).toBe(true);
    expect(m.solved).toBe(false);
    m.station = 'direct';
    expect(run(m, 2)).toEqual([]);
    m.town = 'direct';
    expect(run(m, 2)).toEqual(['direct']);
    m.station = 'transformer';
    expect(run(m, 2)).toEqual([]);
    expect(m.solved).toBe(false);
    m.town = 'transformer';
    expect(run(m, 2)).toEqual(['stepped']);
    expect(m.gridDone).toBe(true);
    expect(m.solved).toBe(true);
  });
  it('does not count a reading before the coil has sat on the closed core for a moment', () => {
    const m = new TransformerModel();
    m.coil = 200;
    expect(run(m, BENCH.dwell * 0.5)).toEqual([]);
    expect(m.readings.size).toBe(0);
  });
  it('does not count a d.c. reading as one of the three a.c. readings', () => {
    const m = new TransformerModel();
    m.supply = 'dc';
    m.coil = 400;
    run(m, 2);
    expect(m.readings.size).toBe(0);
    expect(m.dcTried).toBe(true);
  });
});

describe('transformer station: the checks', () => {
  it('the number check is the model line at 2000 V', () => {
    const check = station.checks[0];
    expect(check.kind === 'number' && check.answer).toBe(powerLost(lineCurrent(2000, 2000), 10));
    expect(check.kind === 'number' && check.answer).toBe(grid('transformer', 'transformer').lost);
  });
  it('the d.c. check is 0 V, and its options are the other readings', () => {
    const check = station.checks[1];
    if (check.kind !== 'mcq') throw new Error('expected a choice');
    expect(check.options[check.answer]).toBe(`${secondaryVolts(12, 200, 400, 'dc')} V`);
    expect(check.options.slice(1)).toEqual(BENCH.coils.map((t) => `${secondaryVolts(12, 200, t)} V`));
  });
});
