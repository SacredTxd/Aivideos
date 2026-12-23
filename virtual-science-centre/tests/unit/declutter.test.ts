import { describe, expect, it } from 'vitest';
import { declutter, spread, type Place, type TagBox } from '../../src/ui/declutter';

const tag = (x: number, y: number, far: number, hidden = false): TagBox => ({ x, y, w: 200, h: 60, far, hidden });

describe('name tags that overlap', () => {
  it('keeps the nearest of a pile and leaves out the ones behind it', () => {
    const far = tag(410, 290, 9);
    const near = tag(400, 300, 3);
    const middle = tag(390, 280, 6);
    declutter([far, near, middle]);
    expect([near.hidden, middle.hidden, far.hidden]).toEqual([false, true, true]);
  });

  it('leaves tags that are clear of one another alone, side by side or one above the other', () => {
    const all = [tag(100, 300, 3), tag(320, 300, 5), tag(100, 230, 8)];
    declutter(all);
    expect(all.some((t) => t.hidden)).toBe(false);
  });

  it('a tag that is itself left out hides nothing', () => {
    const a = tag(100, 300, 1);
    const b = tag(220, 300, 2);
    const c = tag(340, 300, 3);
    declutter([a, b, c]);
    expect([a.hidden, b.hidden, c.hidden]).toEqual([false, true, false]);
  });

  it('does not flicker: a tag left out comes back only when nearly clear', () => {
    // 16 px of 200 covered is 8 per cent: not enough to leave a tag out, too much to bring one back
    const near = tag(100, 300, 1);
    const seen = tag(284, 300, 2);
    declutter([near, seen]);
    expect(seen.hidden).toBe(false);
    const back = tag(284, 300, 2, true);
    declutter([near, back]);
    expect(back.hidden).toBe(true);
    const clear = tag(298, 300, 2, true);
    declutter([near, clear]);
    expect(clear.hidden).toBe(false);
  });
});

describe('tags over an exhibit', () => {
  const at = (x: number, y: number, w = 100, h = 40): Place => ({ x, y, w, h });
  const apart = (a: Place, b: Place): boolean => Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - 0.01 || a.y <= b.y - b.h + 0.01 || b.y <= a.y - a.h + 0.01;

  it('moves two that meet at their sides apart sideways, half each', () => {
    const [a, b] = [at(200, 100), at(290, 100)];
    spread([a, b], 1000);
    expect([a.x, b.x]).toEqual([193, 297]);
    expect([a.y, b.y]).toEqual([100, 100]);
  });

  it('lifts the higher one where two lie over one another', () => {
    const [low, high] = [at(200, 100), at(205, 85)];
    spread([low, high], 1000);
    expect(low.y).toBe(100);
    expect(high.y).toBe(56);
    expect(apart(low, high)).toBe(true);
  });

  it('leaves tags alone that do not meet, and keeps every tag between the sides of the screen', () => {
    const list = [at(100, 100), at(300, 100), at(300, 200)];
    spread(list, 1000);
    expect(list.map((t) => [t.x, t.y])).toEqual([[100, 100], [300, 100], [300, 200]]);
    const edge = [at(20, 100), at(390, 100)];
    spread(edge, 400);
    expect(edge.map((t) => t.x)).toEqual([54, 346]);
  });

  it('sorts out a cluster of four', () => {
    const list = [at(200, 100), at(230, 95), at(180, 120), at(260, 130)];
    spread(list, 1000);
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) expect(apart(list[i], list[j])).toBe(true);
  });
});
