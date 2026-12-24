// Looking closer at an exhibit: the sums behind the pinch, the wheel and the magnifier button.
import { describe, expect, it } from 'vitest';
import { Closer, MOST, PRESS, type Lie } from '../../src/ui/closer';

const W = 411;
const H = 736;
/** an upright phone: the question above, the panel below */
const ROOM = { x: W / 2, y: 270, w: W / 2, h: 190 };
const REST: Lie = { x: 0, y: 98, zoom: 0.72 };

/** where a point of the scene falls on the screen: it lies x, y pixels from the middle when nothing is slid or zoomed */
const on = (l: Lie, x: number, y: number): [number, number] => [W / 2 + l.zoom * x - l.x, H / 2 + l.zoom * y - l.y];
/** which point of the scene is seen at a place on the screen */
const under = (l: Lie, sx: number, sy: number): [number, number] => [(sx - W / 2 + l.x) / l.zoom, (sy - H / 2 + l.y) / l.zoom];

describe('looking closer', () => {
  it('leaves the picture alone until it is asked to', () => {
    const c = new Closer();
    c.fit(ROOM);
    expect(c.on).toBe(false);
    expect(c.lie(REST, W, H)).toEqual(REST);
    c.slide(200, -90); // nothing is enlarged, so there is nothing to look about in
    expect(c.lie(REST, W, H)).toEqual(REST);
  });

  it('grows about the fingers: what is under them stays under them', () => {
    const c = new Closer();
    c.fit(ROOM);
    for (const [x, y, by] of [[120, 200, 1.4], [260, 330, 1.3], [230, 300, 0.8]] as const) {
      const before = under(c.lie(REST, W, H), x, y);
      c.grow(by, x, y);
      const after = on(c.lie(REST, W, H), ...before);
      expect(after[0]).toBeCloseTo(x, 6);
      expect(after[1]).toBeCloseTo(y, 6);
    }
    expect(c.k).toBeCloseTo(1.4 * 1.3 * 0.8, 9);
  });

  it('the button enlarges what is in the middle of the free part of the screen', () => {
    const c = new Closer();
    c.fit(ROOM);
    const middle = under(REST, ROOM.x, ROOM.y);
    c.grow(PRESS, ROOM.x, ROOM.y);
    const now = c.lie(REST, W, H);
    expect(on(now, ...middle)[0]).toBeCloseTo(ROOM.x, 6);
    expect(on(now, ...middle)[1]).toBeCloseTo(ROOM.y, 6);
    expect(now.zoom).toBeCloseTo(PRESS * REST.zoom, 9);
  });

  it('a drag takes the picture along, as far as its edges and a little beyond', () => {
    const c = new Closer();
    c.fit(ROOM);
    c.grow(2, ROOM.x, ROOM.y);
    const point = under(c.lie(REST, W, H), 100, 250);
    c.slide(35, -20);
    expect(on(c.lie(REST, W, H), ...point)[0]).toBeCloseTo(135, 6);
    expect(on(c.lie(REST, W, H), ...point)[1]).toBeCloseTo(230, 6);
    // what was at the left edge of the screen can be brought in, but the picture is never slid away
    const edge = under(REST, 0, ROOM.y);
    c.slide(5000, 0);
    const x = on(c.lie(REST, W, H), ...edge)[0];
    expect(x).toBeGreaterThan(20);
    expect(x).toBeLessThan(ROOM.x);
  });

  it('goes no closer than it should, and comes back to the whole exhibit in its old place', () => {
    const c = new Closer();
    c.fit(ROOM);
    c.grow(50, 40, 100);
    expect(c.k).toBe(MOST);
    c.slide(-120, 80);
    c.grow(1 / 50, 300, 300);
    expect(c.k).toBe(1);
    expect(c.lie(REST, W, H)).toEqual(REST);
    c.grow(3, 100, 100);
    c.back();
    expect(c.on).toBe(false);
    expect(c.lie(REST, W, H)).toEqual(REST);
  });

  it('stays within its bounds when the panels change while it is enlarged', () => {
    const c = new Closer();
    c.fit(ROOM);
    c.grow(3, ROOM.x, ROOM.y);
    c.slide(0, 5000);
    const before = c.y;
    c.fit({ ...ROOM, y: 220, h: 120 });
    expect(c.y).toBeLessThan(before);
    expect(c.y).toBeCloseTo((before * 120) / 190, 6);
  });
});
