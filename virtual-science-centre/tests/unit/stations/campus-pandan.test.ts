import { describe, expect, it } from 'vitest';
import { SCENT, station } from '../../../src/stations/data/campus/campus-pandan';
import { STEP, ScentModel, Tube, Walkers, diffusionAt, kelvin, pathAt, speedAt } from '../../../src/stations/sims/campus/campus-pandan.model';

const arrival = (celsius: number, seed: number): number => {
  const t = new Tube(celsius, seed);
  t.load();
  for (let i = 0; i < 60 * 120 && t.arrival === null; i++) t.step();
  return t.arrival ?? NaN;
};
const mean = (a: number[]) => a.reduce((p, q) => p + q, 0) / a.length;

/** Take the model to the point where both pieces of leaf are in the tubes. */
function loaded(): ScentModel {
  const m = new ScentModel();
  m.pick();
  for (let i = 0; i < SCENT.rubNeeded / SCENT.stroke; i++) m.rub(SCENT.stroke);
  m.load('warm');
  m.load('cool');
  return m;
}

describe('pandan scent tubes', () => {
  it('works in kelvin: 60 °C is 333 K and 5 °C is 278 K', () => {
    expect(kelvin(SCENT.warm)).toBe(333);
    expect(kelvin(SCENT.cool)).toBe(278);
  });
  it('particles move faster at the higher temperature: speed goes as the square root of the kelvin temperature', () => {
    expect(speedAt(27)).toBeCloseTo(SCENT.speedAt300, 9);
    expect(speedAt(SCENT.warm) / speedAt(SCENT.cool)).toBeCloseTo(Math.sqrt(333 / 278), 9);
    expect(speedAt(SCENT.warm) / speedAt(SCENT.cool)).toBeCloseTo(1.094, 3);
    expect(pathAt(SCENT.warm) / pathAt(SCENT.cool)).toBeCloseTo(333 / 278, 9);
  });
  it('diffusion is faster at the higher temperature, by about 1.3 times between 5 °C and 60 °C', () => {
    // half of speed x distance between collisions: 1.8 x 0.08 / 2 = 0.072 m2/s at 300 K in the model
    expect(diffusionAt(27)).toBeCloseTo(0.072, 9);
    expect(diffusionAt(SCENT.warm) / diffusionAt(SCENT.cool)).toBeCloseTo((333 / 278) ** 1.5, 9);
    expect(diffusionAt(SCENT.warm) / diffusionAt(SCENT.cool)).toBeCloseTo(1.311, 3);
  });
  it('with the seeds the station uses, the scent reaches the warm nose after 9.5 s and the cool nose after 11.6 s', () => {
    const warm = arrival(SCENT.warm, SCENT.seeds.warm);
    const cool = arrival(SCENT.cool, SCENT.seeds.cool);
    expect(warm).toBeCloseTo(9.5, 1);
    expect(cool).toBeCloseTo(11.6, 1);
    expect(warm).toBeLessThan(cool);
  });
  it('those two runs are typical: over many runs the warm tube is sooner on average by about the same margin', () => {
    const warm: number[] = [];
    const cool: number[] = [];
    for (let s = 1; s <= 24; s++) {
      warm.push(arrival(SCENT.warm, s));
      cool.push(arrival(SCENT.cool, s));
    }
    expect(mean(cool) / mean(warm)).toBeGreaterThan(1.1);
    expect(mean(cool) / mean(warm)).toBeLessThan(1.4);
    expect(Math.abs(arrival(SCENT.warm, SCENT.seeds.warm) - mean(warm))).toBeLessThan(0.5);
    expect(Math.abs(arrival(SCENT.cool, SCENT.seeds.cool) - mean(cool))).toBeLessThan(0.5);
  });
  it('the motion is random: air that starts evenly spread stays evenly spread, with no drift towards the nose', () => {
    const air = new Walkers(SCENT.warm, 5, 400).spread();
    for (let i = 0; i < 600; i++) air.step();
    expect(mean(Array.from(air.x))).toBeGreaterThan(SCENT.tubeLength / 2 - 0.1);
    expect(mean(Array.from(air.x))).toBeLessThan(SCENT.tubeLength / 2 + 0.1);
    for (let i = 0; i < air.count; i++) {
      expect(air.x[i]).toBeGreaterThanOrEqual(0);
      expect(air.x[i]).toBeLessThanOrEqual(SCENT.tubeLength);
      expect(air.y[i]).toBeGreaterThanOrEqual(0);
      expect(air.y[i]).toBeLessThanOrEqual(SCENT.tubeHeight);
    }
  });
  it('the scent spreads from the crowded end until it is even, and no further', () => {
    const t = new Tube(SCENT.warm, 3);
    t.load();
    const spread: number[] = [];
    for (let s = 0; s < 60; s++) {
      for (let i = 0; i < 60; i++) t.step();
      spread.push(t.meanDistance());
    }
    // moves away from the leaf at first
    expect(spread[1]).toBeGreaterThan(0.1);
    expect(spread[5]).toBeGreaterThan(spread[1]);
    expect(spread[12]).toBeGreaterThan(spread[5]);
    // and ends evenly spread along the tube (mean distance half the length), not piled up at the nose
    expect(spread[59]).toBeGreaterThan(0.8);
    expect(spread[59]).toBeLessThan(1.2);
    expect(t.count).toBe(SCENT.particles);
  });
  it('the same number of scent particles leaves each piece of leaf: all 200 are out after 4 seconds', () => {
    const m = loaded();
    m.step(0.1);
    for (let i = 0; i < 20; i++) m.step(0.1);
    expect(Math.abs(m.tubes.warm.count - m.tubes.cool.count)).toBe(0);
    for (let i = 0; i < 25; i++) m.step(0.1);
    expect(m.tubes.warm.count).toBe(SCENT.particles);
    expect(SCENT.particles / SCENT.releaseRate).toBe(4);
  });
  it('the leaf must be picked, then crushed with five strokes, before a piece can go in a tube', () => {
    const m = new ScentModel();
    expect(m.rub(0.3)).toBe(false);
    expect(m.load('warm')).toBe(false);
    m.pick();
    for (let i = 0; i < 4; i++) m.rub(SCENT.stroke);
    expect(m.crushed).toBeCloseTo(0.8, 9);
    expect(m.load('warm')).toBe(false);
    m.rub(-SCENT.stroke); // a stroke back the other way counts too
    expect(m.crushed).toBe(1);
    expect(m.load('warm')).toBe(true);
    expect(m.load('warm')).toBe(false);
  });
  it('is solved once the scent has reached both noses, and gives the same times however long each frame is', () => {
    const a = loaded();
    for (let i = 0; i < 8 * 60; i++) a.step(STEP);
    expect(a.solved).toBe(false);
    expect(a.first()).toBe(null);
    for (let i = 0; i < 6 * 60; i++) a.step(STEP);
    expect(a.solved).toBe(true);
    expect(a.first()).toBe('warm');
    const b = loaded();
    for (let i = 0; i < 14 * 20; i++) b.step(0.05);
    expect(b.tubes.warm.arrival).toBeCloseTo(a.tubes.warm.arrival as number, 6);
    expect(b.tubes.cool.arrival).toBeCloseTo(a.tubes.cool.arrival as number, 6);
    // a fresh start keeps the stamp and repeats the run exactly
    b.reset();
    expect(b.solved).toBe(true);
    expect(b.tubes.warm.count).toBe(0);
    b.pick();
    b.rub(SCENT.rubNeeded);
    b.load('warm');
    for (let i = 0; i < 12 * 60; i++) b.step(STEP);
    expect(b.tubes.warm.arrival).toBeCloseTo(a.tubes.warm.arrival as number, 6);
  });
  it('the checks say what the model shows', () => {
    const [first, second] = station.checks;
    expect(first.kind === 'mcq' && first.options[first.answer]).toMatch(/move faster at the higher temperature/);
    expect(second.kind === 'mcq' && second.options[second.answer]).toMatch(/moves randomly/);
    expect(station.explain.join(' ')).toMatch(/net movement of scent particles from the region of higher concentration near the leaf to the region of lower concentration/);
  });
});
