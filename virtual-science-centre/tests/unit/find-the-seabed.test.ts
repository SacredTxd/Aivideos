import { describe, expect, it } from 'vitest';
import { SEABED, SeabedModel, depthFrom, echoTime, kindOf, outcomeText, placesOf, points, working } from '../../src/minigames/games/find-the-seabed.model';
import { MINIGAMES } from '../../src/game/data';

const run = (m: SeabedModel, seconds: number) => {
  for (let t = 0; t < seconds - 1e-9; t += 0.05) m.step(0.05);
};
/** play one sounding: ping, wait for the echo, think, set the cable and drop */
const sound = (m: SeabedModel, cable: (m: SeabedModel) => number, think: number) => {
  run(m, SEABED.sail + 0.1);
  expect(m.ping()).toBe(true);
  run(m, m.echo + 0.1);
  expect(m.phase).toBe('setting');
  m.nudge(cable(m) - m.cable);
  run(m, think);
  expect(m.drop()).toBe(true);
  run(m, SEABED.fall + 0.1);
  expect(m.phase).toBe('shown');
};

describe('the echo', () => {
  it('goes there and back at 1500 m/s', () => {
    expect(SEABED.speed).toBe(1500);
    // 2.4 s: the sound travels 3600 m, down and back, so the seabed is 1800 m down
    expect(1500 * 2.4).toBeCloseTo(3600);
    expect(depthFrom(2.4)).toBeCloseTo(1800);
    expect(echoTime(1800)).toBeCloseTo(2.4);
    expect(depthFrom(0.7)).toBeCloseTo(525);
    expect(depthFrom(3.6)).toBeCloseTo(2700);
    expect(working(2.4)).toBe('1500 m/s × 2.4 s ÷ 2 = 1800 m');
  });

  it('gives a time that is exact to 0.1 s, and a depth the winch can be set to, at every place of every game', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const list = placesOf(seed);
      expect(list).toHaveLength(5);
      expect(new Set(list).size).toBe(5);
      list.forEach((d, i) => {
        expect(d).toBeGreaterThanOrEqual(525);
        expect(d).toBeLessThanOrEqual(2700);
        expect(Math.abs(echoTime(d) * 10 - Math.round(echoTime(d) * 10))).toBeLessThan(1e-9);
        expect(Math.round(depthFrom(+echoTime(d).toFixed(1)))).toBe(d);
        expect(d % SEABED.click).toBe(0);
        // the wrong answer that forgets to halve can be set too, so that it can be explained
        expect(2 * d).toBeLessThanOrEqual(SEABED.dialMax);
        if (i) expect(Math.abs(d - list[i - 1])).toBeGreaterThanOrEqual(SEABED.apart);
      });
      expect(placesOf(seed)).toEqual(list);
    }
  });

  it('takes its true time to come back, and the pulse turns at the seabed', () => {
    const m = new SeabedModel(4);
    m.start();
    expect(m.watch).toBeNull();
    run(m, SEABED.sail + 0.1);
    m.ping();
    m.step(0.2);
    expect(m.pulse).toBeCloseTo(300);
    expect(m.watch).toBeCloseTo(0.2);
    m.step(m.echo - 0.4);
    // 0.2 s before the echo the pulse is 300 m below the boat, on its way up
    expect(m.pulse).toBeCloseTo(300);
    expect(m.phase).toBe('listening');
    m.step(0.2001);
    expect(m.phase).toBe('setting');
    expect(m.watch).toBeCloseTo(m.echo);
  });
});

describe('the winch', () => {
  it('sets the cable in clicks of 25 m, 1000 m to a turn', () => {
    const m = new SeabedModel(4);
    m.start();
    run(m, SEABED.sail + 0.1);
    // a quarter turn in many small pulls
    for (let i = 0; i < 50; i++) m.turn((SEABED.perTurn / 4) / 50);
    expect(m.cable).toBe(250);
    m.turn(-60);
    expect(m.cable).toBe(200);
    m.settle();
    m.nudge(-1e5);
    expect(m.cable).toBe(0);
    m.nudge(1e5);
    expect(m.cable).toBe(SEABED.dialMax);
  });

  it('cannot be let go before the echo, and stops the weight at the cable or at the seabed', () => {
    const m = new SeabedModel(9);
    m.start();
    run(m, SEABED.sail + 0.1);
    m.nudge(500);
    expect(m.drop()).toBe(false);
    m.ping();
    run(m, m.echo + 0.1);
    m.nudge(5500);
    expect(m.drop()).toBe(true);
    expect(m.nudge(25)).toBe(false);
    run(m, SEABED.fall + 0.1);
    expect(m.weight).toBe(m.depth);
  });
});

describe('the points', () => {
  it('are most for being close, then for being quick', () => {
    expect(points(0, 10)).toEqual({ close: 150, quick: 50, total: 200 });
    expect(points(0, 15).total).toBe(200);
    expect(points(0, 30).total).toBe(175);
    expect(points(0, 60).total).toBe(150);
    // 75 m out is one tenth of a second misread
    expect(points(75, 5)).toEqual({ close: 113, quick: 0, total: 113 });
    expect(points(-150, 5).total).toBe(75);
    expect(points(300, 5).total).toBe(0);
    expect(points(2000, 0).total).toBe(0);
    // an exact answer that took its time beats a quick one that is 75 m out
    expect(points(0, 100).total).toBeGreaterThan(points(75, 0).total);
  });

  it('give 1000 for five exact and quick soundings, 750 for five exact and slow ones', () => {
    for (const [think, total] of [[8, 1000], [60, 750]] as const) {
      const m = new SeabedModel(21);
      m.start();
      for (let i = 1; i <= 5; i++) {
        expect(m.round).toBe(i);
        sound(m, (x) => depthFrom(x.watch!), think);
        m.next();
      }
      expect(m.over).toBe(true);
      expect(m.score).toBe(total);
      expect(m.results).toHaveLength(5);
    }
  });

  it('give nothing worth having for forgetting to halve', () => {
    const m = new SeabedModel(21);
    m.start();
    for (let i = 0; i < 5; i++) {
      sound(m, (x) => 1500 * x.watch!, 5);
      expect(m.last!.kind).toBe('twice');
      expect(outcomeText(m.last!)).toContain('halve the distance');
      m.next();
    }
    expect(m.score).toBe(0);
  });

  it('match the rules of the game', () => {
    const g = MINIGAMES.find((x) => x.id === 'find-the-seabed')!;
    expect(g.maxScore).toBe(SEABED.rounds * (SEABED.close + SEABED.quick));
    expect(g.medals).toEqual({ bronze: 400, silver: 700, gold: 900 });
    expect(g.rounds).toBe(SEABED.rounds);
    expect(g.requires).toBe('ocean-sonar');
  });
});

describe('the words of a result', () => {
  it('say what the weight did', () => {
    expect([kindOf(1800, 1800), kindOf(1825, 1800), kindOf(1750, 1800), kindOf(3600, 1800), kindOf(900, 1800), kindOf(2200, 1800)]).toEqual(['exact', 'near', 'near', 'twice', 'short', 'long']);
    const o = (cable: number) => outcomeText({ cable, depth: 1800, echo: 2.4, took: 5, kind: kindOf(cable, 1800), ...points(cable - 1800, 5) });
    expect(o(1800)).toBe('1500 m/s × 2.4 s ÷ 2 = 1800 m. The weight stands right on the seabed. +200 points');
    expect(o(1700)).toBe('1500 m/s × 2.4 s ÷ 2 = 1800 m. The weight hangs 100 m above the seabed. +100 points');
    expect(o(1825)).toContain('with 25 m of slack cable');
    expect(o(3600)).toContain('You set 3600 m');
  });
});
