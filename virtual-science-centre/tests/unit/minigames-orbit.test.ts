import { describe, expect, it } from 'vitest';
import { MINIGAMES } from '../../src/game/data';
import { AIR, BURN_1, BURN_2, circular, CLIMB, climbPoints, DAY, DIALS, GEO, GM, LEAD, LOW, OrbitModel, pathOf, period, R, singaporePoints, TRIES, turn, TURNS } from '../../src/minigames/games/orbit.model';

const until = (m: OrbitModel, done: () => boolean, dt = 1 / 30): number => {
  let t = 0;
  while (!done() && t < 120) {
    m.step(dt);
    t += dt;
  }
  expect(t).toBeLessThan(120);
  return t;
};
const thrown = (v: number): { m: OrbitModel; seconds: number } => {
  const m = new OrbitModel(() => 0.5);
  m.set(v);
  m.go();
  return { m, seconds: until(m, () => m.phase !== 'flight') };
};

describe('put it in orbit: the numbers', () => {
  it('the ring takes one turn of the Earth, at 42 160 km and 3.07 km/s', () => {
    expect(GEO).toBeCloseTo(42164, 0);
    expect(period(GEO)).toBeCloseTo(DAY, 3);
    expect(circular(GEO)).toBeCloseTo(3.07, 2);
  });

  it('a circle at 1000 km needs 7.35 km/s, which is also √(g × r)', () => {
    expect(LOW).toBe(7371);
    expect(circular(LOW)).toBeCloseTo(7.35, 2);
    const g = (GM / LOW ** 2) * 1000;
    expect(g).toBeCloseTo(7.34, 2);
    expect(Math.sqrt(g * LOW * 1000) / 1000).toBeCloseTo(circular(LOW), 6);
  });

  it('the cheapest climb takes 2.24 and 1.40 km/s and 5.4 hours, in which the Earth turns 81°', () => {
    expect(BURN_1).toBeCloseTo(2.24, 2);
    expect(BURN_2).toBeCloseTo(1.4, 2);
    expect(BURN_1 + BURN_2).toBeCloseTo(3.64, 2);
    expect(CLIMB / 3600).toBeCloseTo(5.39, 2);
    expect(TURNS).toBeCloseTo(81, 0);
    expect(LEAD).toBeCloseTo(99, 0);
  });
});

describe('put it in orbit: the game', () => {
  it('tells a circle from an oval, a fall and an escape', () => {
    expect(thrown(7.35).m.fate).toBe('circle');
    expect(thrown(7.3).m.fate).toBe('circle');
    expect(thrown(7.4).m.fate).toBe('circle');
    expect(thrown(7.25).m.fate).toBe('slow');
    expect(thrown(7.45).m.fate).toBe('fast');
    expect(thrown(10).m.fate).toBe('fast');
    expect(thrown(5).m.fate).toBe('fell');
    expect(pathOf(LOW, 7).near).toBeLessThan(R + AIR);
    expect(thrown(7).m.fate).toBe('fell');
    expect(thrown(10.45).m.fate).toBe('gone');
    expect(thrown(12).m.fate).toBe('gone');
    expect(circular(LOW) * Math.SQRT2).toBeCloseTo(10.4, 1);
  });

  it('shows every throw for a time that can be followed', () => {
    for (let v = 1; v <= DIALS.throw.most; v += 0.5) {
      const s = thrown(v).seconds;
      expect(s, `${v}`).toBeGreaterThan(0.9);
      expect(s, `${v}`).toBeLessThan(11);
    }
  });

  it('comes back to where it was let go on the circle: the steps keep the energy', () => {
    const { m } = thrown(7.35);
    expect(m.r).toBeCloseTo(LOW, -1.5);
    expect(m.v).toBeCloseTo(7.35, 2);
  });

  it('gives fewer points for each try, and goes on after the fourth', () => {
    const m = new OrbitModel(() => 0.5);
    for (let i = 0; i < 4; i++) {
      expect(m.phase).toBe('throw');
      m.set(9);
      m.go();
      until(m, () => m.phase === 'throw' || m.round === 1);
    }
    expect(m.round).toBe(1);
    expect(m.points[0]).toBe(0);
    const n = new OrbitModel(() => 0.5);
    n.set(6);
    n.go();
    until(n, () => n.phase === 'throw');
    n.set(7.35);
    n.go();
    until(n, () => n.round === 1);
    expect(n.points[0]).toBe(TRIES[1]);
  });

  it('can be won with every point by the settings the lever has', () => {
    const m = new OrbitModel(() => 0.5);
    m.set(7.35);
    m.go();
    until(m, () => m.phase === 'burn1');
    m.set(2.24);
    m.go();
    until(m, () => m.phase === 'burn2');
    expect(m.r).toBeGreaterThan(42000);
    m.set(1.4);
    m.go();
    until(m, () => m.phase === 'wait');
    let last = m.ahead;
    until(m, () => {
      const now = last > LEAD && m.ahead <= LEAD;
      last = m.ahead;
      return now;
    });
    m.go();
    until(m, () => m.over);
    expect(Math.abs(m.off)).toBeLessThan(2);
    expect(m.points).toEqual([300, 300, 400]);
    expect(m.score).toBe(MINIGAMES.find((g) => g.id === 'orbit')!.maxScore);
  });

  it('leaving at the wrong moment arrives beside Singapore by as much', () => {
    const m = new OrbitModel(() => 0.5);
    m.set(7.35);
    m.go();
    until(m, () => m.phase === 'burn1');
    m.set(2.24);
    m.go();
    until(m, () => m.phase === 'burn2');
    m.set(1.4);
    m.go();
    until(m, () => m.phase === 'wait');
    until(m, () => m.ahead > 118 && m.ahead < 121, 1 / 60);
    const ahead = m.ahead;
    m.go();
    until(m, () => m.over);
    expect(turn(m.off - (LEAD - ahead))).toBeCloseTo(0, 0);
    expect(m.points[2]).toBe(singaporePoints(m.off));
  });

  it('scores the climb by how near the last orbit is to the ring', () => {
    expect(climbPoints(pathOf(GEO, circular(GEO)))).toBe(300);
    expect(climbPoints(pathOf(LOW, circular(LOW)))).toBe(0);
    expect(climbPoints(pathOf(GEO, 20))).toBe(0);
    const near = climbPoints(pathOf(40000, circular(40000)));
    expect(near).toBeGreaterThan(200);
    expect(near).toBeLessThan(300);
    expect(singaporePoints(0)).toBe(400);
    expect(singaporePoints(-33)).toBe(200);
    expect(singaporePoints(90)).toBe(0);
  });

  it('keeps angles between -180 and 180 degrees', () => {
    expect(turn(350)).toBeCloseTo(-10);
    expect(turn(-190)).toBeCloseTo(170);
  });
});
