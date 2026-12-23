import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/mangrove/mangrove-salt';
import { flow, keptOut, LOW, PUMP, SaltModel, SAP, SEAWATER, TREES } from '../../../src/stations/sims/mangrove/mangrove-salt.model';

/** one stroke a second until the tube is full; how many seconds it took */
const pumpFull = (m: SaltModel): number => {
  let s = 0;
  while (m.tube < 1 && s < 120) {
    m.pump();
    for (let i = 0; i < 20; i++) m.tick(0.05);
    s++;
  }
  return s;
};

describe('salt kept out', () => {
  it('is 90% for api-api and 98% for bakau, as the check and the text say', () => {
    expect(SEAWATER).toBe(35);
    expect(SEAWATER - SAP.apiapi).toBeCloseTo(31.5);
    expect(keptOut(SAP.apiapi)).toBeCloseTo(90);
    expect(keptOut(SAP.bakau)).toBeCloseTo(98);
    const c = station.checks[0];
    expect(c.kind === 'number' && c.answer).toBeCloseTo(keptOut(SAP.apiapi));
  });
});

describe('the pump', () => {
  it('lets nothing through until about 25 times the pressure of the air', () => {
    expect(PUMP.need).toBe(25);
    expect(flow(25)).toBe(0);
    expect(flow(24)).toBe(0);
    expect(flow(30)).toBeGreaterThan(0);
    const m = new SaltModel();
    m.fit('apiapi');
    m.pump();
    m.pump();
    for (let i = 0; i < 40; i++) m.tick(0.1);
    expect(m.tube).toBe(0);
  });
  it('fills a tube in a few strokes and measures the sap once', () => {
    const m = new SaltModel();
    expect(m.pump()).toBe(false);
    m.fit('bakau');
    expect(pumpFull(m)).toBeLessThan(8);
    expect(m.sap.bakau).toBe(0.7);
    expect(m.pressure).toBeLessThanOrEqual(PUMP.max);
    m.fit('apiapi');
    expect(m.tube).toBe(0);
    expect(m.pressure).toBe(0);
    pumpFull(m);
    expect(m.sap).toEqual({ bakau: 0.7, apiapi: 3.5 });
  });
});

describe('the seedlings', () => {
  it('stick or fall flat at low tide and float at high tide', () => {
    const m = new SaltModel();
    expect(LOW.map(() => m.drop())).toEqual([...LOW]);
    expect(LOW).toContain('stands');
    expect(LOW).toContain('flat');
    m.tide = 1;
    expect(m.drop()).toBe('floats');
    expect(m.dropsDone).toBe(true);
  });
  it('the bench is solved with both saps, both leaves and drops at both tides', () => {
    const m = new SaltModel();
    for (const t of TREES) {
      m.fit(t);
      pumpFull(m);
      m.look(t);
    }
    m.drop();
    m.drop();
    expect(m.solved).toBe(false);
    m.tide = 1;
    m.drop();
    expect(m.solved).toBe(true);
  });
});
