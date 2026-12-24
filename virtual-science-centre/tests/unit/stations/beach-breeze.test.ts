import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/beach/beach-breeze';
import { AIR_BOX, airAt, ARROWS, breeze, BreezeModel, fits, HOOKS, MINUTES, SAND, sandTemp, SEA, seaTemp, SLACK, SUNRISE, SUNSET, sunshine, WATCH, windAt } from '../../../src/stations/sims/beach/beach-breeze.model';

const every = (step: number): number[] => Array.from({ length: MINUTES / step }, (_, i) => i * step);
const at = (h: number, m = 0): number => h * 60 + m;

describe('the temperatures of the sand and the sea', () => {
  it('uses the specific heat capacities given to the student', () => {
    expect(SAND.c).toBe(800);
    expect(SEA.c).toBe(4200);
    const text = station.explain.join(' ');
    expect(text).toContain('800 J/(kg °C)');
    expect(text).toContain('4200 J/(kg °C)');
    // “more than five times as much”
    expect(SEA.c / SAND.c).toBeGreaterThan(5);
  });

  it('gives the same reading for the same hour, however often the lamp has gone round and whichever way', () => {
    for (const m of [0, 372.5, 840, 1439.5]) {
      for (const turns of [-3, -1, 1, 2]) {
        expect(sandTemp(m + turns * MINUTES)).toBeCloseTo(sandTemp(m), 9);
        expect(seaTemp(m + turns * MINUTES)).toBeCloseTo(seaTemp(m), 9);
      }
    }
    // no jump at midnight
    expect(Math.abs(sandTemp(MINUTES - 0.01) - sandTemp(0))).toBeLessThan(0.01);
    expect(Math.abs(seaTemp(MINUTES - 0.01) - seaTemp(0))).toBeLessThan(0.01);
  });

  it('solves C dT/dt = S - U (T - Tenv), checked against a sum worked step by step for three days', () => {
    for (const [l, read] of [[SAND, sandTemp], [SEA, seaTemp]] as const) {
      const C = l.density * l.c * l.depth;
      // the sea is slow, so start it from the reading for midnight and see that it comes back
      let t = read(0);
      const dt = 10;
      for (let s = 0; s < 3 * 86400; s += dt) t += (dt * (sunshine((s + dt / 2) / 60) - l.loss * (t - l.settles))) / C;
      expect(t).toBeCloseTo(read(0), 2);
    }
  });

  it('stays believable for a tropical beach, and matches the numbers in the text', () => {
    const sand = every(5).map(sandTemp);
    const sea = every(5).map(seaTemp);
    expect(Math.round(Math.max(...sand))).toBe(50);
    expect(Math.round(sandTemp(at(14)))).toBe(50);
    expect(Math.round(sandTemp(at(6, 55)))).toBe(26);
    expect(Math.round(Math.min(...sand))).toBe(26);
    expect(new Set(sea.map(Math.round))).toEqual(new Set([29, 30]));
    expect(station.explain[0]).toContain('from 26 °C just before sunrise to 50 °C at 2 pm, and the sea only from 29 °C to 30 °C');
    // the sand is hottest in the early afternoon, an hour or so after the Sun was highest
    const hottest = every(1).reduce((a, m) => (sandTemp(m) > sandTemp(a) ? m : a), 0);
    expect(hottest).toBeGreaterThan((SUNRISE + SUNSET) / 2);
    expect(hottest).toBeLessThan(at(15));
    // before dawn it is a few degrees cooler than the sea
    expect(seaTemp(at(6)) - sandTemp(at(6))).toBeGreaterThan(2);
    expect(seaTemp(at(6)) - sandTemp(at(6))).toBeLessThan(6);
  });
});

describe('the breeze', () => {
  it('blows from the sea by day and from the land at night, more weakly, and hangs slack in between', () => {
    for (let h = 11; h <= 18; h++) expect(windAt(at(h)), `${h} h`).toBe('sea');
    for (const h of [22, 23, 0, 1, 2, 3, 4, 5, 6, 7]) expect(windAt(at(h)), `${h} h`).toBe('land');
    const w = every(5).map(breeze);
    expect(Math.max(...w)).toBeGreaterThan(0.9);
    expect(Math.min(...w)).toBeLessThan(-0.3);
    expect(-Math.min(...w)).toBeLessThan(Math.max(...w) * 0.6);
    // it turns round twice a day, and each time the flags hang for a while
    const turns = every(5).filter((m) => breeze(m) * breeze(m + 5) < 0);
    expect(turns).toHaveLength(2);
    for (const m of turns) {
      expect(Math.abs(breeze(m))).toBeLessThan(SLACK);
      expect(windAt(m)).toBe('slack');
    }
    expect(turns[0]).toBeGreaterThan(at(8));
    expect(turns[0]).toBeLessThan(at(10));
    expect(turns[1]).toBeGreaterThan(at(19));
    expect(turns[1]).toBeLessThan(at(21));
    // “look at them again after 9 pm”
    expect(windAt(at(21))).toBe('land');
  });
});

describe('the air in the tank', () => {
  const N = 20;
  const points = Array.from({ length: (N + 1) ** 2 }, (_, i): [number, number] => [-1 + ((i % (N + 1)) / N) * 2, Math.floor(i / (N + 1)) / N]);

  it('stays in the tank: nothing passes the walls, the ground or the lid', () => {
    for (const k of [-1, -0.4, 0.2, 0.75, 1]) {
      expect(airAt(1, (k + 1) / 2, 1)[0]).toBeCloseTo(0, 9);
      expect(airAt(-1, (k + 1) / 2, 1)[0]).toBeCloseTo(0, 9);
      expect(airAt(k, 0, 1)[1]).toBeCloseTo(0, 9);
      expect(airAt(k, 1, 1)[1]).toBeCloseTo(0, 9);
    }
  });

  it('is neither made nor lost anywhere (the flow has no divergence)', () => {
    const { half, height } = AIR_BOX;
    const d = 1e-4;
    for (const [x, y] of points) {
      const du = (airAt(x + d, y, 0.7)[0] - airAt(x - d, y, 0.7)[0]) / (2 * d * half);
      const dv = (airAt(x, y + d, 0.7)[1] - airAt(x, y - d, 0.7)[1]) / (2 * d * height);
      expect(du + dv).toBeCloseTo(0, 5);
    }
  });

  it('by day flows to the land near the ground, rises over it, and goes back out higher up; at night the other way round', () => {
    for (const [w, sign] of [[0.9, 1], [-0.4, -1]] as const) {
      expect(airAt(0, 0.08, w)[0] * sign).toBeGreaterThan(0);
      expect(airAt(0, 0.92, w)[0] * sign).toBeLessThan(0);
      expect(airAt(0.6, 0.5, w)[1] * sign).toBeGreaterThan(0);
      expect(airAt(-0.6, 0.5, w)[1] * sign).toBeLessThan(0);
    }
    // the stronger the breeze, the faster
    expect(airAt(0, 0, 1)[0]).toBeCloseTo(AIR_BOX.speed, 9);
  });
});

describe('what the student has to find out', () => {
  const watch = (m: BreezeModel, minutes: number, seconds: number, smoking = true): void => {
    m.turn(minutes);
    for (let i = 0; i < seconds * 20; i++) m.step(0.05, smoking);
  };

  it('counts only smoke that was watched in a steady breeze, by day and by night', () => {
    const m = new BreezeModel();
    watch(m, at(14), WATCH + 3, false);
    expect(m.seen('day')).toBe(false);
    watch(m, at(9), WATCH + 3);
    expect(m.seen('day')).toBe(false);
    watch(m, at(14), WATCH + 3);
    expect(m.seen('day')).toBe(true);
    expect(m.warmed).toBe(true);
    expect(m.cooled).toBe(false);
    expect(m.allSeen).toBe(false);
    watch(m, at(23), WATCH + 4);
    expect(m.cooled).toBe(true);
    expect(m.allSeen).toBe(true);
  });

  it('takes a moment to turn the air round when the lamp is swung', () => {
    const m = new BreezeModel();
    watch(m, at(14), 6);
    expect(m.flow).toBeCloseTo(breeze(at(14)), 2);
    m.turn(at(23));
    m.step(0.05, true);
    expect(m.flow).toBeGreaterThan(0.5);
  });

  it('lets an arrow hang only where it is true', () => {
    const ok = ARROWS.map((a) => HOOKS.filter((h) => fits(a, h)));
    expect(ok).toEqual([['day-wind'], ['night-wind'], ['day-land', 'night-sea'], ['day-land', 'night-sea']]);
    const m = new BreezeModel();
    expect(m.hang('sea', 'night-wind')).toBe('wrong');
    expect(m.hang('rise1', 'day-sea')).toBe('wrong');
    expect(m.hung.sea).toBeNull();
    expect(m.hang('rise2', 'night-sea')).toBe('right');
    expect(m.hang('rise1', 'night-sea')).toBe('taken');
    expect(m.hang('rise1', 'day-land')).toBe('right');
    expect(m.hang('sea', 'day-wind')).toBe('right');
    expect(m.next).toBe('land');
    expect(m.hang('land', 'night-wind')).toBe('right');
    // the pictures alone are not enough: the smoke has to have been watched
    expect(m.solved).toBe(false);
    watch(m, at(14), WATCH + 3);
    watch(m, at(23), WATCH + 4);
    expect(m.solved).toBe(true);
  });
});

describe('the checks', () => {
  it('works out the tray of sand', () => {
    const q = station.checks[1];
    if (q.kind !== 'number') throw new Error('expected a number question');
    expect(q.answer).toBeCloseTo(16000 / (2.0 * SAND.c), 9);
    expect(q.prompt).toContain('2.0 kg');
    expect(q.prompt).toContain('16 kJ');
    // the same energy given to water
    expect(q.feedback).toContain('1.9 °C');
    expect(16000 / (2.0 * SEA.c)).toBeCloseTo(1.9, 1);
  });
  it('sends the boats out with the land breeze and brings them home with the sea breeze', () => {
    expect(windAt(at(5))).toBe('land');
    expect(windAt(at(15))).toBe('sea');
    const q = station.checks[0];
    if (q.kind !== 'mcq') throw new Error('expected a choice');
    expect(q.options[q.answer]).toContain('land breeze carried them out before dawn');
  });
  it('is open by day and by night', () => {
    expect(station.hours).toBeUndefined();
  });
});
