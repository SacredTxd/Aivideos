import { describe, expect, it } from 'vitest';
import { PUPIL, station } from '../../../src/stations/data/body/body-eye';
import { CORNEA_POWER, EYE, EyeModel, lensPower, NEAR, pupilFor, RANGE, ray, widest, type Point } from '../../../src/stations/sims/body/body-eye.model';

const run = (m: EyeModel, seconds: number): void => {
  for (let t = 0; t < seconds; t += 0.05) m.update(0.05);
};
const TREE: Point = [-51, 4.6];
const BOOK: Point = [-27.4, 3.6];
/** the angle a ray turns through at one of its middle points, in radians */
const bend = (r: Point[], i: number): number => {
  const a = Math.atan2(r[i][1] - r[i - 1][1], r[i][0] - r[i - 1][0]);
  const b = Math.atan2(r[i + 1][1] - r[i][1], r[i + 1][0] - r[i][0]);
  return Math.abs(b - a);
};

describe('the optics', () => {
  it('the lens needs 20.4 D for a far object and 26.2 D for one at 25 cm', () => {
    expect(lensPower(0)).toBeCloseTo(20.35, 1);
    expect(lensPower(NEAR)).toBeCloseTo(26.2, 1);
    expect(1 / NEAR).toBe(0.25);
  });
  it('the whole relaxed eye has about 60 D, more than two thirds of it from the cornea', () => {
    const [c, l] = [CORNEA_POWER, lensPower(0)];
    const all = c + l - ((EYE.lens - EYE.cornea) / 1000 / EYE.index) * c * l;
    expect(all).toBeCloseTo(59.6, 0);
    expect(c / all).toBeGreaterThan(2 / 3);
    expect(EYE.retina - EYE.cornea).toBeCloseTo(24, 6);
  });
});

describe('the rays that are drawn', () => {
  for (const [name, from, d] of [['tree', TREE, 0], ['book', BOOK, NEAR]] as const) {
    it(`${name}: a sharp bundle meets in one point of the retina, upside down and smaller`, () => {
      const ends = [-1, 0, 1].map((o) => ray(from, o, d, d)[3]);
      for (const e of ends) {
        expect(e[1]).toBeCloseTo(ends[1][1], 1);
        expect(Math.hypot(...e)).toBeCloseTo(EYE.retina, 6);
      }
      expect(ends[1][1]).toBeLessThan(0);
      expect(-ends[1][1]).toBeLessThan(from[1]);
      // the lower end of the object is imaged above the middle
      expect(ray([from[0], -from[1]], 0, d, d)[3][1]).toBeGreaterThan(0);
    });
    it(`${name}: a ray is bent most at the cornea`, () => {
      const r = ray([from[0], 0], 1, d, d);
      expect(bend(r, 1)).toBeGreaterThan(1.5 * bend(r, 2));
    });
  }
  it('with the wrong lens a bundle lands on a patch, not in a point', () => {
    const wide = (d: number, set: number, from: Point): number => Math.abs(ray(from, 1, d, set)[3][1] - ray(from, -1, d, set)[3][1]);
    expect(wide(NEAR, 0, BOOK)).toBeGreaterThan(0.4);
    expect(wide(0, 3, TREE)).toBeGreaterThan(0.3);
    expect(wide(NEAR, NEAR, BOOK)).toBeLessThan(0.02);
    // relaxed lens, near object: the rays have not met yet. Contracted, far object: they have crossed over
    expect(ray(BOOK, 1, NEAR, 0)[3][1]).toBeGreaterThan(ray(BOOK, -1, NEAR, 0)[3][1]);
    expect(ray(TREE, 1, 0, 3)[3][1]).toBeLessThan(ray(TREE, -1, 0, 3)[3][1]);
  });
  it('fit through the pupil', () => {
    for (const p of [2, 5, 8]) {
      for (const [from, d] of [[TREE, 0], [BOOK, NEAR]] as const) {
        const o = widest(from, p);
        const [, c, l] = ray(from, o, d, d);
        const k = (EYE.iris - c[0]) / (l[0] - c[0]);
        expect(Math.abs(c[1] + (l[1] - c[1]) * k)).toBeLessThan(p / 2 + 0.05);
      }
    }
  });
});

describe('the pupil reflex', () => {
  it('goes from 8 mm in dim light to 2 mm in bright light, 16 times the area', () => {
    expect(pupilFor(0)).toBe(PUPIL.dim);
    expect(pupilFor(1)).toBe(PUPIL.bright);
    const c = station.checks[1];
    expect(c.kind === 'number' && c.answer).toBe((PUPIL.dim / PUPIL.bright) ** 2);
    for (const n of Object.values(PUPIL)) expect(c.prompt).toContain(`${n} mm`);
  });
  it('closes faster than it opens', () => {
    const m = new EyeModel();
    m.light = 1;
    run(m, 0.5);
    const closed = (5 - m.pupil) / 3;
    run(m, 5);
    m.light = 0.5;
    run(m, 0.5);
    expect(closed).toBeGreaterThan((m.pupil - 2) / 3);
  });
  it('brings the light on the retina back towards what it was', () => {
    const m = new EyeModel();
    expect(m.brightness).toBeCloseTo(1, 6);
    m.light = 1;
    const dazzled = m.brightness;
    run(m, 3);
    expect(m.brightness).toBeLessThan(dazzled / 4);
    expect(m.brightness).toBeGreaterThan(1);
  });
});

describe('the tasks', () => {
  it('relax for the tree, squeeze for the book, then the lamp up and down', () => {
    const m = new EyeModel();
    m.update(0.05);
    expect(m.task).toBe('far');
    expect(m.sharp).toBe(false);
    for (let i = 0; i < 3; i++) m.squeeze -= 0.2;
    m.update(0.05);
    expect(m.task).toBe('near');
    m.book = NEAR;
    m.update(0.05);
    expect(m.task).toBe('squeeze');
    expect(m.sharp).toBe(false);
    m.squeeze = 0;
    for (let i = 0; i < 4; i++) m.squeeze += 0.2;
    expect(m.squeeze * RANGE).toBeCloseTo(NEAR, 6);
    m.update(0.05);
    expect(m.task).toBe('bright');
    m.light = 1;
    run(m, 2);
    expect(m.task).toBe('dim');
    m.light = 0;
    run(m, 3);
    expect(m.solved).toBe(true);
  });
  it('the tree is blurred with the lens set for the book', () => {
    const m = new EyeModel();
    m.squeeze = 0.8;
    expect(m.defocus).toBeCloseTo(-4, 6);
    expect(m.blur).toBeGreaterThan(3);
  });
  it('the right answer: relaxed, taut, thinner', () => {
    const c = station.checks[0];
    expect(c.kind === 'mcq' && c.options[c.answer]).toMatch(/relax.*taut.*thinner/);
  });
});
