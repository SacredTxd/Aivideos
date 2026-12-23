// The ripple tank: wavelengths and speeds in deep and shallow water, the turn at the edge of the plate and at the
// bar, and that the picture shows what the numbers say.
import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/light/light-ripple';
import { KEEP, RAD, RATE, RippleModel, TANK, overPlate, passes, plateNormal, reflected, barNormal, refracted, wavelength, waterSpeed, type V2 } from '../../../src/stations/sims/light/light-ripple.model';

const run = (m: RippleModel, seconds: number): void => {
  for (let i = 0; i < Math.round(seconds * 20); i++) m.step(0.05);
};
const dot = (a: V2, b: V2): number => a.x * b.x + a.y * b.y;
/** the crests along a line from a point, found by looking at the height of the water only */
function crests(m: RippleModel, from: V2, way: V2, length: number): number[] {
  const out: number[] = [];
  const h = (s: number): number => m.height({ x: from.x + way.x * s, y: from.y + way.y * s });
  const d = 0.05;
  for (let s = d; s < length - d; s += d) if (h(s) > 0.5 && h(s) >= h(s - d) && h(s) > h(s + d)) out.push(s);
  return out;
}

describe('the waves', () => {
  it('at 5.0 Hz are 6.0 cm long at 30 cm/s and 3.6 cm long at 18 cm/s', () => {
    expect(wavelength(TANK.deep, 5)).toBeCloseTo(6, 9);
    expect(wavelength(TANK.shallow, 5)).toBeCloseTo(3.6, 9);
    expect(5 * 6).toBe(TANK.deep);
    expect(5 * 3.6).toBeCloseTo(TANK.shallow, 9);
  });
  it('the two speeds are close to those of real ripples on 13 mm and 3 mm of water', () => {
    expect(waterSpeed(0.013, 0.06) * 100).toBeGreaterThan(28);
    expect(waterSpeed(0.013, 0.06) * 100).toBeLessThan(32);
    expect(waterSpeed(0.003, 0.036) * 100).toBeGreaterThan(17);
    expect(waterSpeed(0.003, 0.036) * 100).toBeLessThan(19);
    // and at the other frequencies of the crank within an eighth
    for (const f of [3, 4, 6]) {
      expect(Math.abs((waterSpeed(0.013, 0.3 / f) * 100) / 30 - 1)).toBeLessThan(0.125);
      expect(Math.abs((waterSpeed(0.003, 0.18 / f) * 100) / 18 - 1)).toBeLessThan(0.125);
    }
  });
  it('the picture has that wavelength in both parts, at every setting of the crank', () => {
    for (const f of [3, 4, 5, 6]) {
      const m = new RippleModel();
      m.crank(f);
      m.lay('straight');
      run(m, 6);
      m.strobe = true;
      const deep = crests(m, { x: -45, y: 0 }, { x: 1, y: 0 }, 44);
      const shallow = crests(m, { x: 1, y: 0 }, { x: 1, y: 0 }, 46);
      const mean = (x: number[]): number => (x[x.length - 1] - x[0]) / (x.length - 1);
      expect(mean(deep)).toBeCloseTo(30 / f, 1);
      expect(mean(shallow)).toBeCloseTo(18 / f, 1);
    }
  });
  it('the past that is kept is long enough for the slowest way through the tank', () => {
    let most = 0;
    for (const plate of ['none', 'straight', 'slanted'] as const) for (const x of [-46, 0, 47]) for (const y of [-20, 0, 20]) for (const w of passes({ x, y }, { plate, bar: null }, 3)) most = Math.max(most, w.after);
    for (const bar of [0, 20, 45, 70]) for (const x of [-46, 0, 47]) for (const y of [-20, 0, 20]) for (const w of passes({ x, y }, { plate: 'none', bar }, 3)) if (w.strength > 0.01) most = Math.max(most, w.after);
    expect(most * RATE + RATE / TANK.slowest).toBeLessThan(KEEP - 2);
  });
});

describe('the slanted plate', () => {
  it('turns the waves from 40° to 22.7°, towards the normal', () => {
    expect(refracted(40)).toBeCloseTo(22.7, 1);
    expect(Math.sin(40 * RAD) / Math.sin(refracted(40) * RAD)).toBeCloseTo(30 / 18, 9);
    const m = plateNormal('slanted');
    expect(Math.acos(dot({ x: 1, y: 0 }, m)) / RAD).toBeCloseTo(40, 6);
    expect(Math.acos(dot(overPlate('slanted'), m)) / RAD).toBeCloseTo(22.7, 1);
  });
  it('the waves do not break at the edge: both sides are in step all along it', () => {
    const setup = { plate: 'slanted', bar: null } as const;
    const m = plateNormal('slanted');
    for (let u = -20; u <= 20; u += 4) {
      const p = { x: -m.y * u, y: m.x * u };
      const before = passes({ x: p.x - m.x * 1e-6, y: p.y - m.y * 1e-6 }, setup, 5)[0].after;
      const after = passes({ x: p.x + m.x * 1e-6, y: p.y + m.y * 1e-6 }, setup, 5)[0].after;
      expect(after).toBeCloseTo(before, 5);
    }
  });
  it('the straight plate does not turn them', () => {
    expect(overPlate('straight').x).toBeCloseTo(1, 12);
  });
});

describe('the bar', () => {
  it('sends waves back at the angle at which they came', () => {
    for (const i of [0, 20, 45, 70]) {
      const n = barNormal(i);
      expect(Math.acos(dot({ x: -1, y: 0 }, n)) / RAD).toBeCloseTo(i, 4);
      expect(Math.acos(Math.min(1, dot(reflected(i), n))) / RAD).toBeCloseTo(i, 4);
    }
    // at 45° they go off square to the ones that come in
    expect(dot(reflected(45), { x: 1, y: 0 })).toBeCloseTo(0, 9);
    expect(reflected(45).y).toBeCloseTo(1, 9);
  });
  it('the reflected waves start in step with the ones that arrive, all along the bar', () => {
    for (const bar of [10, 45, 60]) for (let u = -11; u <= 11; u += 2) {
      const n = barNormal(bar);
      const p = { x: Math.sin(bar * RAD) * u + n.x * 1e-6, y: Math.cos(bar * RAD) * u + n.y * 1e-6 };
      const [a, b] = passes(p, { plate: 'none', bar }, 5);
      expect(b.after).toBeCloseTo(a.after, 5);
      expect(b.strength).toBeGreaterThan(0.9);
    }
  });
  it('leaves quiet water behind it', () => {
    expect(passes({ x: 4, y: 0 }, { plate: 'none', bar: 0 }, 5)[0].strength).toBeLessThan(0.05);
    expect(passes({ x: 4, y: 19 }, { plate: 'none', bar: 0 }, 5)[0].strength).toBeGreaterThan(0.95);
  });
});

describe('the strobe and the ruler', () => {
  it('the picture stands still in the flashes and moves without them', () => {
    const m = new RippleModel();
    m.crank(5);
    run(m, 5);
    const p = { x: -20, y: 3 };
    m.strobe = true;
    const still = Array.from({ length: 12 }, () => (m.step(1 / 60), m.height(p)));
    expect(Math.max(...still) - Math.min(...still)).toBeLessThan(0.02);
    m.strobe = false;
    const free = Array.from({ length: 12 }, () => (m.step(1 / 60), m.height(p)));
    expect(Math.max(...free) - Math.min(...free)).toBeGreaterThan(1.5);
  });
  it('reads 3 waves in 18.0 cm in deep water and 5 in 18.0 cm over the plate at 5.0 Hz', () => {
    const m = new RippleModel();
    m.crank(5);
    m.lay('straight');
    run(m, 6);
    m.strobe = true;
    m.rulerIn = true;
    m.putRuler(-30, -7);
    m.snapRuler();
    expect(m.height(m.ruler)).toBeCloseTo(1, 3);
    expect(m.reading).toMatchObject({ part: 'deep', waves: 3 });
    expect(m.reading!.distance).toBeCloseTo(18, 6);
    expect(m.reading!.speed).toBeCloseTo(30, 6);
    expect(m.note()).toBe(true);
    expect(m.slower).toBe(false);
    m.putRuler(10, -7);
    m.snapRuler();
    expect(m.height(m.ruler)).toBeCloseTo(1, 3);
    expect(m.reading).toMatchObject({ part: 'shallow', waves: 5 });
    expect(m.reading!.distance).toBeCloseTo(18, 6);
    expect(m.reading!.speed).toBeCloseTo(18, 6);
    m.note();
    expect(m.slower).toBe(true);
    // across the edge it shows nothing
    m.putRuler(-10, -7);
    expect(m.reading).toBeNull();
  });
  it('shows nothing before the waves have come, or while they move', () => {
    const m = new RippleModel();
    m.rulerIn = true;
    m.strobe = true;
    expect(m.reading).toBeNull();
    m.crank(4);
    run(m, 0.4);
    expect(m.reading).toBeNull();
    run(m, 5);
    expect(m.reading!.wavelength).toBeCloseTo(7.5, 6);
    m.strobe = false;
    expect(m.reading).toBeNull();
  });
  it('lies along the waves over the slanted plate too', () => {
    const m = new RippleModel();
    m.crank(5);
    m.lay('slanted');
    run(m, 6);
    m.strobe = true;
    m.rulerIn = true;
    m.putRuler(14, -4);
    m.snapRuler();
    expect(m.reading!.part).toBe('shallow');
    expect(m.reading!.wavelength).toBeCloseTo(3.6, 6);
    expect(m.turned).toBe(true);
  });
});

describe('the goal and the checks', () => {
  it('needs the measuring, the turn and the bar at 45°', () => {
    const m = new RippleModel();
    m.crank(5);
    m.stand(true);
    run(m, 6);
    expect(m.thrown).toBe(false);
    for (let i = 0; i < 5; i++) m.turnBar(m.barAngle + TANK.barStep);
    run(m, 2);
    expect(m.barAngle).toBe(45);
    expect(m.thrown).toBe(true);
    expect(m.solved).toBe(false);
  });
  it('4.0 Hz at 18 cm/s is 4.5 cm', () => {
    const check = station.checks[1];
    if (check.kind !== 'number') throw new Error('the second check is a number');
    expect(4 * 7.5).toBe(30);
    expect(wavelength(18, 4)).toBeCloseTo(check.answer, 9);
  });
});
