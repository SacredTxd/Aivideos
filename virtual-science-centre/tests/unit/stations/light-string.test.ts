// The string bench: every note it can play, worked from f = (1 ÷ 2L) √(T ÷ μ), and what the strobe shows.
import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/light/light-string';
import { BENCH, STEEL, STRINGS, StringModel, atFlash, beats, frequency, lengthFor, noteOf, onlyDifference, tensionOf } from '../../../src/stations/sims/light/light-string.model';

const thin = STRINGS.thin.perMetre;
const thick = STRINGS.thick.perMetre;

describe('the string', () => {
  it('its mass per metre is that of steel wire of its diameter', () => {
    for (const s of Object.values(STRINGS)) expect((STEEL * Math.PI * (s.diameter / 1000) ** 2) / 4).toBeCloseTo(s.perMetre, 5);
    // twice the diameter: four times the mass for each metre
    expect(STRINGS.thick.diameter / STRINGS.thin.diameter).toBeCloseTo(2, 9);
    expect(thick / thin).toBeCloseTo(4, 9);
  });
  it('is pulled by 20 N for each disc of 2.0 kg', () => {
    expect([1, 2, 3, 4].map(tensionOf)).toEqual([20, 40, 60, 80]);
  });
  it('sounds 125 Hz at 0.80 m, 20 N and 0.50 g/m, and 250 Hz with four discs', () => {
    expect(frequency(0.8, 20, thin)).toBeCloseTo(125, 6);
    expect(frequency(0.8, 40, thin)).toBeCloseTo(176.8, 1);
    expect(frequency(0.8, 60, thin)).toBeCloseTo(216.5, 1);
    expect(frequency(0.8, 80, thin)).toBeCloseTo(250, 6);
  });
  it('half the length gives twice the frequency, four times the tension twice, four times the mass per metre half', () => {
    for (const l of [0.4, 0.6, 0.8]) for (const t of [20, 40, 80]) {
      const f = frequency(l, t, thin);
      expect(frequency(l / 2, t, thin)).toBeCloseTo(2 * f, 9);
      expect(frequency(l, 4 * t, thin)).toBeCloseTo(2 * f, 9);
      expect(frequency(l, t, thick)).toBeCloseTo(f / 2, 9);
    }
  });
  it('one loop: the wave speed is the frequency times twice the length', () => {
    // v = √(T ÷ μ) = 200 m/s at 20 N, and λ = 2L = 1.6 m
    expect(Math.sqrt(20 / thin)).toBeCloseTo(200, 6);
    expect(frequency(0.8, 20, thin) * 2 * 0.8).toBeCloseTo(200, 6);
  });
});

describe('the fork', () => {
  it('is matched by the thin string with four discs at 62.5 cm', () => {
    expect(BENCH.fork).toBe(320);
    expect(lengthFor(320, 80, thin)).toBeCloseTo(0.625, 9);
    expect(frequency(0.625, 80, thin)).toBeCloseTo(320, 6);
  });
  it('can be matched with every number of discs, by hand to the millimetre', () => {
    for (const d of [1, 2, 3, 4]) {
      const l = lengthFor(320, tensionOf(d), thin);
      expect(l).toBeGreaterThan(BENCH.shortest);
      expect(l).toBeLessThan(BENCH.longest);
      const m = new StringModel();
      m.hang(d);
      m.slideTo(l);
      expect(m.inTune, `${d} discs`).toBe(true);
    }
  });
  it('beats as many times each second as the notes differ', () => {
    expect(beats(323, 320)).toBe(3);
    expect(beats(316, 320)).toBe(4);
    // two sine waves of 317 Hz and 320 Hz: the swell comes three times in a second
    const env = (t: number): number => Math.abs(2 * Math.cos(Math.PI * (320 - 317) * t));
    let peaks = 0;
    for (let i = 1; i < 3000; i++) if (env(i / 3000) >= env((i - 1) / 3000) && env(i / 3000) > env((i + 1) / 3000)) peaks++;
    expect(peaks + 1).toBe(3);
  });
});

describe('finding out', () => {
  it('counts only a change of one thing', () => {
    expect(onlyDifference({ which: 'thin', discs: 1, length: 800 }, { which: 'thin', discs: 4, length: 800 })).toBe('tension');
    expect(onlyDifference({ which: 'thin', discs: 1, length: 800 }, { which: 'thick', discs: 4, length: 800 })).toBeNull();
    const m = new StringModel();
    expect(m.pluck()).toBeNull();
    m.hang(4);
    m.use('thick');
    expect(m.pluck()).toBeNull();
    m.use('thin');
    // now both a pluck with fewer discs and one with the thick string can be compared
    expect(m.pluck()).toBe('thickness');
    m.slideTo(0.4);
    expect(m.pluck()).toBe('length');
    m.slideTo(0.8);
    m.hang(2);
    expect(m.pluck()).toBe('tension');
    expect(m.found.get('length')).toEqual([noteOf({ which: 'thin', discs: 4, length: 800 }), noteOf({ which: 'thin', discs: 4, length: 400 })]);
    expect(m.solved).toBe(false);
  });
});

describe('the strobe', () => {
  it('one flash for each to and fro, and the string stands still', () => {
    for (const f of [125, 250, 320]) for (let i = 0; i < 40; i++) expect(atFlash(i * 0.0137, f, f)).toBeCloseTo(1, 9);
  });
  it('two flashes for each to and fro show it at both ends of its swing', () => {
    const seen = new Set(Array.from({ length: 40 }, (_, i) => Math.round(atFlash(i * 0.0137, 250, 125))));
    expect([...seen].sort()).toEqual([-1, 1]);
  });
  it('a flash rate 1 Hz too slow lets it creep through one swing each second', () => {
    // 124 flashes a second on a string of 125 Hz
    expect(atFlash(0, 124, 125)).toBeCloseTo(1, 6);
    expect(atFlash(0.5, 124, 125)).toBeCloseTo(-1, 2);
    expect(atFlash(1, 124, 125)).toBeCloseTo(1, 6);
  });
  it('the buttons catch on every note the bench can play', () => {
    for (const which of ['thin', 'thick'] as const) for (const d of [1, 2, 3, 4]) for (const l of [0.3, 0.4, 0.625, 0.8]) {
      const m = new StringModel();
      m.use(which);
      m.hang(d);
      m.slideTo(l);
      let rate: number = BENCH.slowest;
      let n = 0;
      do {
        m.flash(rate, 0.062);
        rate = (m.strobe || rate) * 2 ** BENCH.strobeStep;
      } while (!m.still && n++ < 40);
      expect(m.still, `${which} ${d} ${l}`).toBe(true);
      expect(m.strobe).toBeCloseTo(m.frequency, 9);
      expect(m.frequency).toBeGreaterThan(BENCH.slowest);
      expect(m.frequency).toBeLessThan(BENCH.fastest);
    }
  });
});

describe('the checks', () => {
  it('300 Hz at 0.60 m is 600 Hz at 0.30 m with the same pull', () => {
    const check = station.checks[1];
    if (check.kind !== 'number') throw new Error('the second check is a number');
    const f = 300;
    expect((f * 0.6) / 0.3).toBeCloseTo(check.answer, 6);
  });
});
