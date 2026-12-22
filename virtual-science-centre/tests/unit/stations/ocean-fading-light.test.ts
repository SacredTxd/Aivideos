import { describe, expect, it } from 'vitest';
import { LIGHT, station } from '../../../src/stations/data/ocean/ocean-fading-light';
import { FadingLightModel, gone, goneBy, left, lightRGB, percent, sunlightLeft } from '../../../src/stations/sims/ocean/ocean-fading-light.model';
import { StationSchema } from '../../../src/stations/types';

describe('fading light', () => {
  it('keeps to the station schema', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.enrichment).toBe(true);
  });
  it('halves a colour with every half depth of water', () => {
    expect(left('red', 0)).toBe(1);
    expect(left('red', 1.5)).toBeCloseTo(0.5, 10);
    expect(left('red', 3)).toBeCloseTo(0.25, 10);
    expect(left('blue', 30)).toBeCloseTo(0.5, 10);
    expect(left('blue', 60)).toBeCloseTo(0.25, 10);
    // above the surface nothing has been absorbed yet
    expect(left('green', -2)).toBe(1);
  });
  it('absorbs red first and blue last, as the first check says', () => {
    const order = [...LIGHT.bands].sort((a, b) => goneBy(a.id) - goneBy(b.id)).map((b) => b.id);
    expect(order[0]).toBe('red');
    expect(order[order.length - 1]).toBe('blue');
    for (const d of [1, 5, 20, 100, 300]) for (const b of LIGHT.bands) expect(left('blue', d)).toBeGreaterThanOrEqual(left(b.id, d));
    const check = station.checks[0];
    expect(check.kind === 'mcq' && check.options[check.answer]).toBe('Blue');
  });
  it('red light has gone (less than 1% left) by about 10 m: within the first few metres', () => {
    expect(goneBy('red')).toBeCloseTo(9.97, 2);
    expect(left('red', 5)).toBeCloseTo(0.0992, 4);
    expect(left('red', 10)).toBeCloseTo(0.00984, 5);
    expect(gone('red', 9.9)).toBe(false);
    expect(gone('red', 10)).toBe(true);
    // the figures the screen shows at 5 m and 10 m
    expect(percent(left('red', 5))).toBe('9.9%');
    expect(percent(left('red', 10))).toBe('1.0%');
    expect(percent(left('blue', 10))).toBe('79%');
    expect(percent(sunlightLeft(10))).toBe('44%');
  });
  it('a red toy at 30 m has no red light to reflect, as the second check says', () => {
    expect(left('red', 30)).toBeLessThan(1e-6);
    expect(left('blue', 30)).toBeCloseTo(0.5, 10);
    const check = station.checks[1];
    expect(check.kind === 'mcq' && check.options[check.answer]).toMatch(/^Grey or black/);
  });
  it('little sunlight is left below about 200 m and almost none by 1000 m', () => {
    expect(goneBy('blue')).toBeCloseTo(199.3, 1);
    expect(left('blue', 200)).toBeCloseTo(0.00984, 5);
    expect(sunlightLeft(200)).toBeCloseTo(0.0018, 4);
    expect(percent(sunlightLeft(200))).toBe('0.2%');
    expect(sunlightLeft(1000)).toBeLessThan(1e-10);
    expect(percent(sunlightLeft(1000))).toBe('under 0.1%');
    // every other colour has gone before blue does
    for (const b of LIGHT.bands) expect(goneBy(b.id)).toBeLessThanOrEqual(goneBy('blue'));
  });
  it('the depths the diagram names are the depths the model gives', () => {
    expect(Math.round(goneBy('red') / 10) * 10).toBe(10);
    expect(Math.round(goneBy('blue') / 10) * 10).toBe(200);
  });
  it('the light that colours the sea turns from white to blue to black', () => {
    expect(lightRGB(0)).toEqual([1, 1, 1]);
    const [r15, g15, b15] = lightRGB(15);
    expect(b15).toBeGreaterThan(g15);
    expect(g15).toBeGreaterThan(r15);
    expect(r15).toBeLessThan(0.02);
    const [r, g, b] = lightRGB(1000);
    expect(Math.max(r, g, b)).toBeLessThan(1e-9);
  });
  it('accepts the depth where red has just gone, then the lamp, then the depth where the sunlight ends', () => {
    const m = new FadingLightModel();
    expect(m.log(5)).toBe('shallow');
    expect(m.message).toMatch(/At 5\.0 m, 9\.9% of the red light is left/);
    expect(m.log(60)).toBe('deep');
    expect(m.step).toBe(0);
    expect(m.log(10)).toBe('ok');
    expect(m.redDepth).toBe(10);
    expect(m.step).toBe(1);
    // the lamp must be tried where the tile looks grey, and before going on
    expect(m.log(200)).toBe('lamp');
    m.lamp(true, 4);
    expect(m.step).toBe(1);
    m.lamp(false, 10);
    expect(m.step).toBe(1);
    m.lamp(true, 10);
    expect(m.step).toBe(2);
    expect(m.log(100)).toBe('shallow');
    expect(m.message).toMatch(/At 100 m, 9\.9% of the blue light is left/);
    expect(m.log(600)).toBe('deep');
    expect(m.solved).toBe(false);
    expect(m.log(200)).toBe('ok');
    expect(m.darkDepth).toBe(200);
    expect(m.solved).toBe(true);
    expect(m.log(200)).toBe('done');
  });
  it('the accepted depths bracket the depths where red and blue fall to 1%', () => {
    expect(LIGHT.redFrom).toBeLessThan(goneBy('red'));
    expect(LIGHT.redTo).toBeGreaterThan(goneBy('red'));
    expect(LIGHT.darkFrom).toBeLessThan(goneBy('blue'));
    expect(LIGHT.darkTo).toBeGreaterThan(goneBy('blue'));
    // the buttons can reach both: steps of 5 m to 10 m, steps of 50 m to 200 m
    expect(10 % LIGHT.step).toBe(0);
    expect(200 % LIGHT.bigStep).toBe(0);
  });
});
