import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/beach/beach-glass';
import { FREQ, GlassModel, LIMIT, LOUD, naturalOf, pressure, response, shake, SHARP } from '../../../src/stations/sims/beach/beach-glass.model';

const run = (m: GlassModel, seconds: number): boolean => {
  let broke = false;
  for (let i = 0; i < seconds * 60; i++) broke = m.step(1 / 60) || broke;
  return broke;
};
const at = (f: number, loud: number, cloth = false, water = false): number => shake({ f, loud, cloth, water });

describe('resonance', () => {
  it('is largest at the natural frequency, and 1 there', () => {
    expect(response(520, 520, 25)).toBeCloseTo(1, 9);
    for (let f: number = FREQ.min; f <= FREQ.max; f += 5) if (f !== 520) expect(at(f, 90)).toBeLessThan(at(520, 90));
    for (let f: number = FREQ.min; f <= FREQ.max; f += 5) if (f !== 455) expect(at(f, 90, false, true)).toBeLessThan(at(455, 90, false, true));
    expect(naturalOf({ water: true })).toBe(455);
  });
  it('every 20 dB is ten times the pressure', () => expect(pressure(110)).toBeCloseTo(10, 9));
  it('the peak is 21 Hz wide, and a real glass that rings for half a second has one 0.6 Hz wide', () => {
    expect(520 / SHARP.free).toBeCloseTo(20.8, 9);
    expect(response(520 - 10.4, 520, 25)).toBeCloseTo(Math.SQRT1_2, 1);
    expect(1 / (Math.PI * 0.5)).toBeCloseTo(0.64, 2);
  });
  it('a cloth leaves a third of the height, makes the peak broader and moves it a little lower', () => {
    expect(at(520, 90, true) / at(520, 90)).toBeCloseTo(0.32, 2);
    expect(at(480, 90, true) / at(520, 90, true)).toBeGreaterThan(2 * (at(480, 90) / at(520, 90)));
    const top = (sharp: number): number => {
      let best = 0;
      for (let f = 480; f < 560; f += 0.01) if (response(f, 520, sharp) > response(best || 480, 520, sharp)) best = f;
      return best;
    };
    expect(top(SHARP.cloth)).toBeLessThan(top(SHARP.free));
    expect(top(SHARP.cloth)).toBeGreaterThan(515);
  });
});

describe('what the explanation says', () => {
  it('100 dB breaks the glass at 520 Hz, and 105 dB does not at 480 Hz or with the cloth', () => {
    expect(at(520, 100)).toBeGreaterThan(LIMIT);
    expect(at(520, 99)).toBeLessThan(LIMIT);
    expect(at(480, LOUD.max)).toBeLessThan(LIMIT);
    for (let f: number = FREQ.min; f <= FREQ.max; f += 5) expect(at(f, LOUD.max, true)).toBeLessThan(LIMIT);
  });
  it('the number check is right', () => {
    const c = station.checks[1];
    expect(c.kind === 'number' && c.answer).toBeCloseTo(45 / 0.1, 9);
  });
});

describe('the experiment', () => {
  it('is done when the peak was found, damped, and the glass broken', () => {
    const m = new GlassModel();
    m.tap();
    m.setF(520);
    run(m, 2);
    expect([m.found, m.damped, m.solved]).toEqual([true, false, false]);
    m.s.cloth = true;
    run(m, 2);
    expect(m.damped).toBe(true);
    m.setLoud(105);
    expect(run(m, 5)).toBe(false);
    m.s.cloth = false;
    expect(run(m, 3)).toBe(true);
    expect([m.broken, m.solved]).toEqual([true, true]);
    m.renew();
    expect([m.broken, m.on, m.s.loud]).toEqual([false, false, 90]);
    expect(m.marks.free[24]).toBeCloseTo(0.35, 9);
  });
});
