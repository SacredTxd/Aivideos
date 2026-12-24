import { describe, expect, it } from 'vitest';
import { BREATH, GAS, station } from '../../../src/stations/data/body/body-air-sacs';
import { AlveolusModel, GOING, Pump, STOPPED, USUAL, USUAL_CO2 } from '../../../src/stations/sims/body/body-air-sacs.model';

const run = (m: AlveolusModel, seconds: number): void => {
  for (let t = 0; t < seconds; t += 0.05) m.update(0.05);
};
/** past the two molecules that are carried by hand */
const ready = (): AlveolusModel => {
  const m = new AlveolusModel();
  expect(m.carried('carbon')).toBe(false);
  expect(m.carried('oxygen')).toBe(true);
  expect(m.carried('carbon')).toBe(true);
  return m;
};

describe('the levels of the gases', () => {
  it('the warm, moist air breathed in has 21% of what is left beside the water vapour', () => expect(0.21 * (101 - 6.3)).toBeCloseTo(GAS.breathedIn.oxygen, 1));
  it('settle at the usual values while the blood flows and the breathing goes on', () => {
    const m = ready();
    m.flow.auto = m.breath.auto = true;
    run(m, 40);
    expect(m.air.oxygen).toBeCloseTo(GAS.alveolus.oxygen, 1);
    expect(m.air.carbonDioxide).toBeCloseTo(GAS.alveolus.carbonDioxide, 1);
    expect(m.blood.oxygen).toBeCloseTo(9.3, 1);
    expect(m.blood.carbonDioxide).toBeCloseTo(5.7, 1);
    expect(m.rate).toBeCloseTo(1, 2);
    expect(m.carbonRate).toBeCloseTo(1, 2);
  });
  it('0.8 of carbon dioxide moves for each 1 of oxygen', () => expect(USUAL_CO2 / USUAL).toBeCloseTo(0.8, 2));
  it('each gas goes down its gradient: oxygen into the blood, carbon dioxide out of it', () => {
    const m = new AlveolusModel();
    expect(m.air.oxygen).toBeGreaterThan(m.blood.oxygen);
    expect(m.oxygenFlux).toBeGreaterThan(0);
    expect(m.blood.carbonDioxide).toBeGreaterThan(m.air.carbonDioxide);
    expect(m.carbonFlux).toBeGreaterThan(0);
  });
});

describe('stopping one of the two', () => {
  it('no blood flow: the blood fills up with oxygen and the exchange stops', () => {
    const m = ready();
    m.breath.auto = true;
    run(m, 15);
    expect(m.rate).toBeLessThan(STOPPED);
    expect(m.carbonRate).toBeLessThan(STOPPED);
    expect(m.blood.oxygen).toBeGreaterThan(13);
  });
  it('no breathing: the air in the alveolus becomes like the arriving blood and the exchange stops', () => {
    const m = ready();
    m.flow.auto = true;
    run(m, 25);
    expect(m.rate).toBeLessThan(STOPPED);
    expect(m.air.oxygen).toBeLessThan(6);
    expect(m.air.carbonDioxide).toBeCloseTo(GAS.arriving.carbonDioxide, 1);
    expect(m.blood.oxygen).toBeGreaterThanOrEqual(GAS.arriving.oxygen - 0.01);
  });
  it('levels never leave the range between the arriving blood and the fresh air', () => {
    const m = ready();
    for (let i = 0; i < 400; i++) {
      m.flow.auto = Math.floor(i / 60) % 2 === 0;
      m.breath.auto = Math.floor(i / 90) % 2 === 0;
      m.update(0.1);
      for (const o of [m.air.oxygen, m.blood.oxygen]) {
        expect(o).toBeGreaterThanOrEqual(GAS.arriving.oxygen - 0.01);
        expect(o).toBeLessThanOrEqual(GAS.breathedIn.oxygen + 0.01);
      }
      expect(m.blood.carbonDioxide).toBeLessThanOrEqual(GAS.arriving.carbonDioxide + 0.01);
    }
  });
});

describe('the pumps', () => {
  it('run on for a few seconds after the hand lets go, and stop at once when held', () => {
    const p = new Pump();
    p.wind(9);
    expect(p.charge).toBe(Pump.MAX);
    for (let t = 0; t < 4; t += 0.05) p.update(0.05);
    expect(p.speed).toBe(1);
    for (let t = 0; t < 5; t += 0.05) p.update(0.05);
    expect(p.speed).toBe(0);
    p.wind(9);
    for (let t = 0; t < 0.85; t += 0.05) p.update(0.05, true);
    expect(p.speed).toBe(0);
  });
});

describe('the five tasks', () => {
  it('come in order and end when both stops have been seen', () => {
    const m = ready();
    expect(m.task).toBe('both');
    m.flow.auto = true;
    run(m, 12);
    expect(m.task).toBe('both'); // blood alone is not enough
    m.breath.auto = true;
    run(m, 12);
    expect(m.rate).toBeGreaterThan(GOING);
    expect(m.task).toBe('no-blood');
    m.flow.auto = false;
    m.braked = true;
    run(m, 9);
    expect(m.task).toBe('no-breath');
    m.braked = false;
    m.flow.auto = true;
    m.breath.auto = false;
    run(m, 22);
    expect(m.solved).toBe(true);
  });
  it('can be done with one hand: the pumps run on while the other is worked', () => {
    const m = ready();
    for (let i = 0; i < 6; i++) {
      m.flow.wind(1.6);
      run(m, 1);
      m.breath.wind(1.6);
      run(m, 1);
    }
    expect(m.finished).toBeGreaterThanOrEqual(3);
  });
});

describe('the numbers of the question', () => {
  it('25 cm³ of oxygen from one breath', () => {
    const c = station.checks[1];
    const taken = (BREATH.volume * (BREATH.inspired - BREATH.expired)) / 100;
    expect(taken).toBe(25);
    expect(c.kind === 'number' && c.answer).toBe(taken);
    for (const n of Object.values(BREATH)) expect(c.prompt).toContain(String(n));
    expect(c.feedback).toContain('105 - 80 = 25');
  });
});
