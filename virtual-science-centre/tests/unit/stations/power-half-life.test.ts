import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/power/power-half-life';
import { HL, HalfLifeModel, carbonAge, crossing, expected, halfLife, leftAt } from '../../../src/stations/sims/power/power-half-life.model';

/** One shake, and everything that decayed swept away. */
const turn = (m: HalfLifeModel): number => {
  const n = m.shake();
  for (let i = 0; i < HL.n0; i++) m.take(i);
  m.note();
  return n;
};
const guess = (m: HalfLifeModel) => {
  for (let i = 0; i < HL.guesses; i++) expect(m.mark(i * 30)).toBe(true);
};

describe('half-life: the sums on the page', () => {
  it('coins: one shake; dice: 3.8 shakes', () => {
    expect(halfLife(1 / 2)).toBeCloseTo(1, 10);
    expect(halfLife(1 / 6)).toBeCloseTo(3.8, 2);
    expect(Math.pow(5 / 6, halfLife(1 / 6))).toBeCloseTo(0.5, 10);
  });
  it('coins go 200, 100, 50, 25 on average', () => {
    expect([0, 1, 2, 3].map((n) => expected('coins', n))).toEqual([200, 100, 50, 25]);
  });
  it('116 dice are left after 3 shakes and 96 after 4', () => {
    expect(Math.round(expected('dice', 3))).toBe(116);
    expect(Math.round(expected('dice', 4))).toBe(96);
  });
  it('carbon dating: 25 % is 11 460 years and 12.5 % is 17 190 years', () => {
    expect(carbonAge(0.25)).toBeCloseTo(11460, 6);
    expect(carbonAge(0.125)).toBeCloseTo(17190, 6);
    const c = station.checks[1];
    expect(c.kind === 'number' && c.answer).toBe(17190);
  });
});

describe('half-life: the tray', () => {
  it('the same seed gives the same shakes, another seed gives others', () => {
    const run = (seed: number) => {
      const m = new HalfLifeModel(seed);
      guess(m);
      for (let i = 0; i < 5; i++) turn(m);
      return m.points.coins.join();
    };
    expect(run(323)).toBe(run(323));
    expect(run(323)).not.toBe(run(324));
  });
  it('about half of the coins go at each shake, seldom exactly half, and the average is half', () => {
    let first = 0;
    let exact = 0;
    const runs = 1000;
    for (let s = 0; s < runs; s++) {
      const m = new HalfLifeModel(s);
      guess(m);
      const n = turn(m);
      first += n;
      if (n === 100) exact++;
      // 200 tosses: a spread of 7.1, so five of those either way is as far as chance goes
      expect(Math.abs(n - 100)).toBeLessThan(36);
    }
    expect(first / runs).toBeGreaterThan(99);
    expect(first / runs).toBeLessThan(101);
    expect(exact / runs).toBeLessThan(0.1);
  });
  it('marked coins go no more often than the rest', () => {
    let right = 0;
    for (let s = 0; s < 1000; s++) {
      const m = new HalfLifeModel(s);
      guess(m);
      turn(m);
      right += m.verdict!.right;
    }
    expect(right / 5000).toBeGreaterThan(0.47);
    expect(right / 5000).toBeLessThan(0.53);
  });
  it('wants five marks before the first shake, and no more than five', () => {
    const m = new HalfLifeModel(1);
    expect(m.shake()).toBe(0);
    guess(m);
    expect(m.mark(199)).toBe(false);
    expect(m.mark(0)).toBe(true);
    expect(m.canShake).toBe(false);
    m.mark(0);
    expect(m.canShake).toBe(true);
  });
  it('the count goes on the graph only when the last decayed coin has been taken out', () => {
    const m = new HalfLifeModel(5);
    guess(m);
    const n = m.shake();
    const gone = m.decayed.flatMap((d, i) => (d ? [i] : []));
    expect(gone.length).toBe(n);
    for (const i of gone.slice(1)) m.take(i);
    expect(m.points.coins).toEqual([200]);
    expect(m.canShake).toBe(false);
    expect(m.take(m.present.findIndex((_, i) => !m.decayed[i]))).toBe(false);
    m.take(gone[0]);
    expect(m.points.coins).toEqual([200, 200 - n]);
  });
  it('can be finished with buttons alone whatever the seed', () => {
    let sum = 0;
    let worst = 0;
    const runs = 400;
    for (let s = 0; s < runs; s++) {
      const m = new HalfLifeModel(s * 7919);
      guess(m);
      while (!m.ready('coins')) turn(m);
      expect(m.coinsDone).toBe(true);
      m.fill('dice');
      while (!m.ready('dice')) turn(m);
      worst = Math.max(worst, m.shakes);
      expect(m.solved).toBe(false);
      const at = crossing(m.points.dice, 100)!;
      sum += at;
      expect(leftAt(m.points.dice, at)).toBeCloseTo(100, 6);
      // the pointer's button moves it a quarter of a shake at a time from 1.0
      m.cursor = 1;
      for (let i = 0; i < 44 && !m.tryRead(); i++) m.moveCursor(m.cursor + 0.25);
      expect(m.solved).toBe(true);
      expect(Math.abs(m.read! - at)).toBeLessThan(0.75);
    }
    expect(worst).toBeLessThanOrEqual(HL.axis);
    // straight lines between the points read a shade high: the average comes out between 3.7 and 4.0
    expect(sum / runs).toBeGreaterThan(3.7);
    expect(sum / runs).toBeLessThan(4);
  });
});
