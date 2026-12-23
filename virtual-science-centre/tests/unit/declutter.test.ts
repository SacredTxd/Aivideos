import { describe, expect, it } from 'vitest';
import { declutter, type TagBox } from '../../src/ui/declutter';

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
