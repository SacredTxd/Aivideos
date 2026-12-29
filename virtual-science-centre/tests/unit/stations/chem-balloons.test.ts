import { describe, expect, it } from 'vitest';
import { BalloonModel, clock, directions, MOLECULES, PENALTY, ROUND } from '../../../src/stations/sims/chem/chem-balloons.model';

type V = [number, number, number];
const angle = (a: V, b: V): number => (Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 180) / Math.PI;
const angles = (list: V[]): number[] => list.flatMap((a, i) => list.slice(i + 1).map((b) => angle(a, b)));

describe('where the balloons go', () => {
  it('every direction has length 1, and no two are near each other', () => {
    for (let b = 0; b <= 6; b++)
      for (let l = 0; b + l <= 6; l++) {
        const d = directions(b, l);
        expect(d.length).toBe(b + l);
        for (const v of d) expect(Math.hypot(...v)).toBeCloseTo(1, 9);
        for (const a of angles(d)) expect(a).toBeGreaterThan(85);
      }
  });
  it('the bonds of every molecule stand at the angle that is written', () => {
    for (const m of MOLECULES) {
      const between = angles(directions(m.bonds, m.lone).slice(0, m.bonds));
      const written = m.angle.match(/[\d.]+/g)!.map(Number);
      expect(Math.min(...between), m.id).toBeCloseTo(Math.min(...written), 0);
      if (m.shape === 'tetrahedral' || m.shape === 'trigonal pyramidal') for (const a of between) expect(a).toBeCloseTo(written[0], 0);
    }
    // the lone pairs of XeF4 are opposite each other
    expect(angles(directions(4, 2).slice(4))[0]).toBeCloseTo(180, 6);
  });
  it('the lone pairs come from the outer electrons that are left', () => {
    for (const m of MOLECULES) {
      const outer = Number(/(\d) outer/.exec(m.card[0])![1]);
      expect(outer - m.bonds * (m.double ? 2 : 1), m.id).toBe(m.lone * 2);
      expect(m.others).not.toContain(m.shape);
    }
  });
});

describe('six against the clock', () => {
  it('goes through a round, and a wrong answer costs five seconds', () => {
    const m = new BalloonModel();
    expect(m.check()).toBe(false);
    expect(m.time).toBe(PENALTY);
    for (let i = 0; i < ROUND; i++) {
      const q = m.now;
      expect(new Set(m.choices).size).toBe(3);
      expect(m.choices).toContain(q.shape);
      for (let k = 0; k < q.bonds; k++) m.add('bonds', 1);
      for (let k = 0; k < q.lone; k++) m.add('lone', 1);
      m.step(1);
      expect(m.check()).toBe(true);
      if (!i) expect(m.name(q.others[0])).toBe(false);
      expect(m.name(q.shape)).toBe(true);
      m.step(100);
      m.next();
    }
    expect([m.phase, m.solved, m.slips]).toEqual(['end', true, 2]);
    expect(m.times[0]).toBeCloseTo(ROUND + 2 * PENALTY, 6);
    m.begin(1);
    expect(m.now.id).toBe('BeCl₂');
  });
  it('the right answer is not always at the same place', () => {
    const m = new BalloonModel();
    const places = MOLECULES.map((q, i) => {
      m.round = Math.floor(i / ROUND);
      m.at = i % ROUND;
      return m.choices.indexOf(q.shape);
    });
    expect(new Set(places).size).toBe(3);
    expect(clock(75.4)).toBe('1:15');
  });
  it('a double bond counted twice gets its own hint', () => {
    const m = new BalloonModel();
    m.at = 3;
    for (let i = 0; i < 4; i++) m.add('bonds', 1);
    m.check();
    expect(m.nudge).toContain('counts as one balloon');
  });
});
