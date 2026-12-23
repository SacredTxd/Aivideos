import { describe, expect, it } from 'vitest';
import { MINIGAMES } from '../../src/game/data';
import { COURSE, DASH, DashModel, GATES, START, crossing } from '../../src/minigames/games/island-dash.model';
import { LAYOUT } from '../../src/world/campus/layout';

const game = MINIGAMES.find((g) => g.id === 'island-dash')!;
const RUN = 5.6;

/** Run from gate to gate in straight lines at one speed; jump the hurdles or not; `slack` seconds are lost at every gate. */
function race(speed: number, jump: boolean, slack = 0): DashModel {
  const m = new DashModel();
  let x: number = START.x;
  let z: number = START.z;
  const dt = 1 / 60;
  m.step(0, x, 0, z);
  for (const g of GATES) {
    for (let t = 0; t < slack; t += dt) m.step(dt, x, 0, z);
    // to a point just past the gate
    const tx = g.x + Math.sin(g.yaw) * 0.3;
    const tz = g.z + Math.cos(g.yaw) * 0.3;
    for (let guard = 0; guard < 5000 && !m.over; guard++) {
      const d = Math.hypot(tx - x, tz - z);
      if (d < speed * dt) break;
      x += ((tx - x) / d) * speed * dt;
      z += ((tz - z) / d) * speed * dt;
      m.step(dt, x, jump && d < 1.6 ? 0.5 : 0, z);
    }
  }
  return m;
}

describe('museum dash: the course', () => {
  it('has as many gates as the rules say, all on the campus', () => {
    expect(GATES.length).toBe(18);
    expect(game.rules.join(' ')).toContain('18 gates');
    const b = LAYOUT.bounds;
    for (const g of GATES) {
      expect(g.x).toBeGreaterThan(b.minX);
      expect(g.x).toBeLessThan(b.maxX);
      expect(g.z).toBeGreaterThan(b.minZ);
      expect(g.z).toBeLessThan(b.maxZ);
    }
  });
  it('is about 190 m long and ends beside its start', () => {
    expect(COURSE).toBeGreaterThan(185);
    expect(COURSE).toBeLessThan(230);
    const end = GATES[GATES.length - 1];
    expect(Math.hypot(end.x - START.x, end.z - START.z)).toBeLessThan(4);
  });
  it('a gate counts only when it is crossed between its posts', () => {
    const g = GATES[0];
    expect(crossing(g, g.x + 1, g.z, g.x - 1, g.z)).toBeCloseTo(0.5, 9);
    expect(crossing(g, g.x + 1, g.z + 2.5, g.x - 1, g.z + 2.5)).toBeNull();
    expect(crossing(g, g.x + 2, g.z, g.x + 1, g.z)).toBeNull();
  });
});

describe('museum dash: the score', () => {
  it('a hurdle takes 2 seconds off the clock when it is touched', () => {
    const clean = race(RUN, true);
    const rough = race(RUN, false);
    const hurdles = GATES.filter((g) => g.kind === 'hurdle').length;
    expect(clean.touched.length).toBe(0);
    expect(rough.touched.length).toBe(hurdles);
    expect(rough.timeLeft).toBeCloseTo(clean.timeLeft - hurdles * DASH.penalty, 6);
    // the penalties are not time spent running, so the average speed is the same
    expect(rough.time).toBeCloseTo(rough.taken + hurdles * DASH.penalty, 6);
    expect(rough.run / rough.taken).toBeCloseTo(clean.run / clean.taken, 1);
  });
  it('adds 20 for a gate and 5 for every second left', () => {
    const m = race(RUN, true, 1);
    expect(m.finished).toBe(true);
    expect(m.score).toBe(18 * 20 + Math.floor(m.timeLeft) * 5);
    expect(m.time + m.timeLeft).toBeCloseTo(DASH.limit, 6);
  });
  it('without a finish only the gates count', () => {
    const m = race(1, true);
    expect(m.over).toBe(true);
    expect(m.finished).toBe(false);
    expect(m.score).toBe(m.next * DASH.gate);
  });
  it('even a perfect run in straight lines at full speed stays under the most that the sign-in service accepts', () => {
    const best = 18 * 20 + (DASH.limit - (COURSE - 1.7 * 18) / RUN) * 5;
    expect(best).toBeLessThan(DASH.most);
    expect(game.maxScore).toBe(DASH.most);
  });
  it('the medals stand for about 2 minutes, 1 minute 20 and 1 minute', () => {
    const at = (seconds: number) => 18 * 20 + (DASH.limit - seconds) * 5;
    expect(at(120)).toBe(game.medals.bronze);
    expect(at(80)).toBe(game.medals.silver);
    expect(at(60)).toBe(game.medals.gold);
  });
});
