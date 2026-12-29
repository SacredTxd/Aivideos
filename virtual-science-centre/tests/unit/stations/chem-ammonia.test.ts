import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/chem/chem-ammonia';
import { AmmoniaModel, levelOf, NITROGEN, reactedFor, RUN, settles, shareAt } from '../../../src/stations/sims/chem/chem-ammonia.model';
import { after, equilibrium, kp, madeFrom, NO_IRON, parts } from '../../../src/stations/sims/chem/haber';

const text = [...station.explain, ...station.further!, ...station.checks.flatMap((c) => [c.prompt, c.feedback])].join(' ');

describe('ammonia at equilibrium', () => {
  // published values for one part nitrogen and three parts hydrogen (Larson and Dodge; Larson)
  it.each([
    [450, 300, 35.5],
    [475, 300, 31.0],
    [500, 300, 26.4],
    [500, 100, 10.6],
    [500, 50, 5.6],
    [400, 100, 25.1],
  ])('at %i °C and %i atm it is close to the published %f%%', (t, p, y) => {
    expect(Math.abs(equilibrium(t, p) * 100 - y)).toBeLessThan(0.4);
  });
  it('rises with the pressure and falls with the temperature', () => {
    for (let p = 50; p < 400; p += 50) expect(equilibrium(450, p + 50)).toBeGreaterThan(equilibrium(450, p));
    for (let t = 350; t < 600; t += 50) expect(equilibrium(t + 50, 250)).toBeLessThan(equilibrium(t, 250));
  });
  it('the share, the pressures and the amounts fit together', () => {
    const y = equilibrium(450, 250);
    const q = parts(y, 250);
    expect(q.n2 + q.h2 + q.nh3).toBeCloseTo(250, 9);
    expect(q.h2 / q.n2).toBeCloseTo(3, 9);
    // 1 mol of the mixture with x mol of ammonia made has lost 2x and gained x
    const x = madeFrom(y);
    expect(x / (1 - x)).toBeCloseTo(y, 12);
  });
});

describe('the station', () => {
  const add = (...a: Parameters<typeof equilibrium>): string => `${Math.round(equilibrium(...a) * 100)}%`;
  it('the numbers of the explanation', () => {
    expect([add(450, 250), add(550, 250)]).toEqual(['32%', '16%']);
    expect(text).toContain('32% ammonia at 450 °C and only 16% at 550 °C');
    const y = equilibrium(450, 50);
    expect((y * 100).toFixed(1)).toBe('9.1');
    const p = parts(y, 50);
    expect([p.nh3, p.n2, p.h2].map((v) => v.toFixed(1))).toEqual(['4.6', '11.4', '34.1']);
    expect((kp(y, 50) * 1e5).toFixed(1)).toBe('4.7');
    const cooler = kp(equilibrium(350, 50), 50);
    expect((cooler * 1e4).toFixed(1)).toBe('7.7');
    expect(Math.round(cooler / kp(y, 50))).toBe(17);
    expect(Math.round(92000 / 199)).toBe(462);
    expect(462 - 273).toBe(189);
    const c = station.checks[1];
    expect(c.kind === 'number' && c.answer).toBe((90 * 2) / 3);
  });
  it('iron: faster, the same level. Pressure: faster and higher. Heat: faster and lower', () => {
    const base = { atm: 200, celsius: 450, iron: true };
    expect(shareAt({ ...base, iron: false }, RUN.seconds)).toBeLessThan(0.001);
    expect(levelOf({ ...base, iron: false })).toBe(levelOf(base));
    expect(settles({ ...base, atm: 300 })).toBeLessThan(settles(base));
    expect(levelOf({ ...base, atm: 300 })).toBeGreaterThan(levelOf(base));
    expect(settles({ ...base, celsius: 500 })).toBeLessThan(settles(base));
    expect(levelOf({ ...base, celsius: 500 })).toBeLessThan(levelOf(base));
    // the line of the first run with iron is level before the graph ends
    expect(settles(base)).toBeLessThan(60);
    expect(after(20, 450, 200, NO_IRON)).toBeLessThan(1e-3);
  });
  it('the window shows the right number of reactions', () => {
    expect(reactedFor(0)).toBe(0);
    // 8 N₂ and 24 H₂: with 4 of the 8 used there are 8 NH₃ in 24 molecules
    expect(reactedFor(8 / 24)).toBeCloseTo(4, 9);
    expect(reactedFor(1)).toBe(NITROGEN);
  });
  it('goes through the three factors one at a time', () => {
    const m = new AmmoniaModel();
    const run = (): void => {
      expect(m.run()).toBe(true);
      while (!m.update(0.1)) expect(m.running).toBe(true);
    };
    expect([m.canIron, m.canPressure, m.canHeat]).toEqual([false, false, false]);
    run();
    expect(m.canRun).toBe(false);
    m.setIron(true);
    run();
    expect([m.step, m.canIron, m.canPressure, m.canHeat]).toEqual(['pressure', false, true, false]);
    expect(m.heat(1)).toBe(false);
    m.press(1);
    run();
    expect([m.step, m.canPressure, m.canHeat]).toEqual(['temperature', false, true]);
    m.heat(-1);
    run();
    expect(m.solved).toBe(true);
    expect(m.kept.map((r) => r.celsius)).toEqual([450, 400]);
    const seen = new Set([m.factor]);
    for (let i = 0; i < 2; i++) {
      m.other();
      seen.add(m.factor);
    }
    expect(seen.size).toBe(3);
  });
});
