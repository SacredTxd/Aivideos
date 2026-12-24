// How finely the picture is drawn: what a phone starts with, and how the number follows the frame rate.
import { describe, expect, it } from 'vitest';
import { Sharpness, rangeOf } from '../../src/core/sharpness';

const PHONE = { dpr: 2.625, area: 411 * 736 };

/** A device: a frame takes `fixed` ms and `each` ms for a million pixels, and is shown at the next beat of its screen. */
function run(s: Sharpness, o: { fixed: number; each: number; beat?: number; still?: boolean; seconds: number; q?: 'low' | 'medium' }): { ratio: number; changes: number; slow: number } {
  const beat = o.beat ?? 1000 / 60;
  let ratio = 0;
  let changes = 0;
  let slow = 0;
  for (let t = 0; t < o.seconds; ) {
    const r = s.ratio(o.q ?? 'low', PHONE.dpr, PHONE.area, !!o.still);
    if (ratio && r !== ratio) changes++;
    ratio = r;
    const need = o.fixed + (o.each * PHONE.area * r * r) / 1e6;
    const took = (Math.max(1, Math.ceil(need / beat - 1e-9)) * beat) / 1000;
    if (took > 1 / 30 + 1e-6) slow += took;
    s.sample(took);
    t += took;
  }
  return { ratio, changes, slow };
}

describe('how finely the picture is drawn', () => {
  it('a phone begins with at least one and a half pixels for each CSS pixel, and two or more at a station', () => {
    expect(rangeOf('low', PHONE.dpr, PHONE.area, false)).toEqual({ least: 1, start: 1.5, most: 2 });
    const station = rangeOf('low', PHONE.dpr, PHONE.area, true);
    expect(station.start).toBeGreaterThanOrEqual(2);
    expect(station.most).toBe(2.625);
    // an iPhone, which begins at medium
    expect(rangeOf('medium', 3, 393 * 852, true).start).toBeGreaterThanOrEqual(2);
  });
  it('an ordinary screen has no more pixels than its own, and low quality begins with fewer', () => {
    expect(rangeOf('low', 1, 1366 * 768, false)).toEqual({ least: 0.75, start: 0.75, most: 1 });
    expect(rangeOf('medium', 1, 1920 * 1080, false).start).toBe(1);
    expect(rangeOf('high', 1, 1920 * 1080, false).most).toBe(1);
  });
  it('a big, fine screen begins with fewer for each CSS pixel than a phone', () => {
    const big = rangeOf('medium', 2, 1440 * 900, false);
    expect(big.start).toBeLessThan(1.2);
    expect(big.start).toBeGreaterThanOrEqual(1);
    expect(big.most).toBeGreaterThan(1.5);
  });
  it('a fast phone goes up to the finest, and stays there', () => {
    const s = new Sharpness();
    const a = run(s, { fixed: 4, each: 3, seconds: 20 });
    expect(a.ratio).toBeCloseTo(2, 6);
    expect(run(s, { fixed: 4, each: 3, seconds: 20 }).changes).toBe(0);
    expect(run(s, { fixed: 4, each: 3, seconds: 12, still: true }).ratio).toBeCloseTo(2.625, 6);
  });
  it('a slow phone goes down until it runs, and does not go up and down all the time', () => {
    const s = new Sharpness();
    const a = run(s, { fixed: 6, each: 30, seconds: 30 });
    expect(a.slow).toBeLessThan(6);
    expect(a.ratio).toBeLessThan(1.5);
    expect(run(s, { fixed: 6, each: 30, seconds: 120 }).changes).toBeLessThan(12);
  });
  it('where fewer pixels do not help, the picture keeps them', () => {
    // a phone that saves its battery shows thirty pictures a second, whatever they cost
    const saver = run(new Sharpness(), { fixed: 4, each: 2, beat: 1000 / 30, seconds: 60 });
    expect(saver.ratio).toBeCloseTo(1.5, 6);
    expect(saver.changes).toBeLessThan(10);
    // the work is elsewhere: forty milliseconds a frame without a single pixel
    expect(run(new Sharpness(), { fixed: 40, each: 1, seconds: 30 }).ratio).toBeCloseTo(1.5, 6);
  });
  it('walking and standing at a station each keep their own', () => {
    const s = new Sharpness();
    const walking = run(s, { fixed: 5, each: 14, seconds: 40 }).ratio;
    run(s, { fixed: 5, each: 14, seconds: 20, still: true });
    expect(s.ratio('low', PHONE.dpr, PHONE.area, false)).toBeCloseTo(walking, 6);
  });
  it('is steady in tests, and forgets nothing when a page is hidden', () => {
    const fixed = new Sharpness(true);
    expect(run(fixed, { fixed: 40, each: 60, seconds: 20 }).changes).toBe(0);
    const s = new Sharpness();
    for (let i = 0; i < 50; i++) {
      s.ratio('low', PHONE.dpr, PHONE.area, false);
      s.sample(0.9);
    }
    expect(s.ratio('low', PHONE.dpr, PHONE.area, false)).toBe(1.5);
  });
});
