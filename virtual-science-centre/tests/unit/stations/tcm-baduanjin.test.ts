import { readFileSync } from 'node:fs';
import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { STANCE, station } from '../../../src/stations/data/tcm/tcm-baduanjin';
import { fallsAt } from '../../../src/stations/sims/tcm/tcm-baduanjin';
import { BoardModel, degrees, toppleAngle, working } from '../../../src/stations/sims/tcm/tcm-baduanjin.model';
import { parts } from '../../../src/world/exhibits/tcm/tcm-baduanjin';

const deg = (ratio: number) => (Math.atan(ratio) * 180) / Math.PI;
/** Lift the board a little at a time until the figure goes over, and stand it up again. */
const tip = (m: BoardModel, by = 0.1): number => {
  for (let a = 0; a < 60; a += by) if (m.tilt(a) === 'topple') break;
  const at = m.angle;
  expect(m.down).toBe(true);
  m.right();
  return at;
};

describe('baduanjin: the figures', () => {
  it('feet together: 0.10 m ÷ 1.00 m = 0.10, so 5.7°', () => {
    expect(STANCE.together.half / STANCE.together.height).toBeCloseTo(0.1, 12);
    expect(deg(0.1)).toBeCloseTo(5.71, 2);
    expect(fallsAt('together')).toBe('5.7°');
    expect(working(0.1, 1)).toBe('0.10 m ÷ 1.00 m = 0.10');
    expect(station.explain[1]).toContain('0.10 m ÷ 1.00 m = 0.10, so 5.7°');
  });
  it('horse stance: 0.45 m ÷ 0.75 m = 0.60, so 31°', () => {
    expect(STANCE.horse.half / STANCE.horse.height).toBeCloseTo(0.6, 12);
    expect(deg(0.6)).toBeCloseTo(30.96, 2);
    expect(fallsAt('horse')).toBe('31°');
    expect(working(0.45, 0.75)).toBe('0.45 m ÷ 0.75 m = 0.60');
    expect(station.explain[1]).toContain('0.45 m ÷ 0.75 m = 0.60, so 31°');
  });
  it('side on: 0.13 m ÷ 1.00 m = 0.13, so 7.4°; on its toes 0.04 m ÷ 1.08 m = 0.037, so 2.1°', () => {
    expect(deg(0.13)).toBeCloseTo(7.41, 2);
    expect(fallsAt('flat')).toBe('7.4°');
    expect(working(0.13, 1)).toBe('0.13 m ÷ 1.00 m = 0.13');
    expect(deg(0.04 / 1.08)).toBeCloseTo(2.12, 2);
    expect(fallsAt('toes')).toBe('2.1°');
    expect(working(0.04, 1.08)).toBe('0.04 m ÷ 1.08 m = 0.037');
    expect(station.explain[2]).toContain('0.13 m ÷ 1.00 m = 0.13, so 7.4°');
    expect(station.explain[2]).toContain('0.04 m ÷ 1.08 m = 0.037, so only 2.1°');
  });
  it('forwards, the horse stance is far less steady than sideways, as the explanation says', () => {
    expect(deg(0.13 / 0.75)).toBeLessThan(deg(0.45 / 0.75) / 3);
    expect(station.explain[2]).toContain('mainly against tipping sideways');
  });
  it('the diagram gives the same angles, and draws the same weight with arrows of one length', () => {
    const svg = readFileSync('src/stations/diagrams/tcm-baduanjin.svg', 'utf8');
    for (const s of ['0.10 m ÷ 1.00 m = 0.10', '0.45 m ÷ 0.75 m = 0.60', 'topples at 5.7°', 'topples at 31°']) expect(svg).toContain(s);
    const arrows = [...svg.matchAll(/M(?:100|290) ([\d.]+)V([\d.]+)" marker-end/g)].map((m) => Number(m[2]) - Number(m[1]));
    expect(arrows).toHaveLength(2);
    expect(arrows[0]).toBeCloseTo(arrows[1], 6);
  });
  it('half the size topples at the same angle', () => {
    expect(STANCE.scale).toBe(0.5);
    for (const s of [STANCE.together, STANCE.horse, STANCE.flat, STANCE.toes]) {
      expect(toppleAngle(s.half * STANCE.scale, s.height * STANCE.scale)).toBeCloseTo(toppleAngle(s.half, s.height), 12);
    }
  });
  it('the board can tilt far enough for every stance', () => {
    expect(STANCE.most).toBeGreaterThan(toppleAngle(STANCE.horse.half, STANCE.horse.height) + 5);
  });
  it('the moments: 600 N × 0.10 m = 60 N m and 600 N × 0.45 m = 270 N m, 4.5 times as great', () => {
    const check = station.checks[0];
    expect(600 * STANCE.together.half).toBeCloseTo(60, 9);
    expect(check.kind === 'number' && check.answer).toBe(60);
    expect(600 * STANCE.horse.half).toBeCloseTo(270, 9);
    expect(270 / 60).toBe(4.5);
    expect(station.explain[1]).toContain('600 N × 0.45 m = 270 N m');
  });
  it('the second check names the wider base and the lower weight', () => {
    const check = station.checks[1];
    expect(check.kind === 'mcq' && check.options[check.answer]).toMatch(/wider base, with a heavy weight low down/);
  });
  it('angles are written to two significant figures', () => {
    expect(degrees(2.12)).toBe('2.1°');
    expect(degrees(9.94)).toBe('9.9°');
    expect(degrees(9.96)).toBe('10°');
    expect(degrees(30.96)).toBe('31°');
  });
});

describe('baduanjin: the board', () => {
  it('the figure stands while the line of action is inside the base and goes over when it reaches the edge', () => {
    const m = new BoardModel();
    m.tilt(5.6);
    expect(m.reach).toBeLessThan(1);
    expect(m.down).toBe(false);
    expect(m.tilt(5.8)).toBe('topple');
    expect(m.reach).toBeCloseTo(1, 9);
    expect(degrees(m.angle)).toBe('5.7°');
    // it lies there until it is stood up again
    expect(m.tilt(0)).toBe(null);
    expect(m.angle).toBeGreaterThan(5);
  });
  it('a jerk of the handle still topples it at the same angle', () => {
    const m = new BoardModel();
    expect(m.tilt(25)).toBe('topple');
    expect(degrees(m.angle)).toBe('5.7°');
  });
  it('the edge is announced once on the way up', () => {
    const m = new BoardModel();
    const seen: string[] = [];
    for (let a = 0; a < 5.6; a += 0.1) {
      const e = m.tilt(a);
      if (e) seen.push(e);
    }
    expect(seen).toEqual(['edge']);
  });
  it('the three stages in order finish the station', () => {
    const m = new BoardModel();
    expect(m.stage).toBe('together');
    expect(degrees(tip(m))).toBe('5.7°');
    expect(m.stage).toBe('horse');
    m.spread(1);
    expect(m.stand).toBe('horse');
    expect(degrees(tip(m))).toBe('31°');
    expect(m.stage).toBe('toes');
    m.turn('side');
    expect(degrees(tip(m))).toBe('7.4°');
    expect(m.solved).toBe(false);
    m.lift(true);
    expect(degrees(tip(m, 0.02))).toBe('2.1°');
    expect(m.solved).toBe(true);
    expect(Object.values(m.fell).every((a) => a !== null)).toBe(true);
  });
  it('a stance in between falls in between, does not count, and its working gives its angle', () => {
    const m = new BoardModel();
    m.spread(0.5);
    expect(m.stand).toBe(null);
    const a = tip(m);
    expect(a).toBeGreaterThan(toppleAngle(0.1, 1));
    expect(a).toBeLessThan(toppleAngle(0.45, 0.75));
    expect(a).toBeCloseTo(deg(Number(m.half.toFixed(2)) / Number(m.height.toFixed(2))), 9);
    expect(m.stage).toBe('together');
  });
  it('the wider the stance, the further it can be tilted', () => {
    const m = new BoardModel();
    let last = 0;
    for (let s = 0; s <= 1.001; s += 0.1) {
      m.spread(s);
      expect(m.critical).toBeGreaterThan(last - 1e-9);
      last = m.critical;
    }
  });
  it('it is posed only on a level board, and only in ways that make sense', () => {
    const m = new BoardModel();
    expect(m.lift(true)).toBe(false);
    m.tilt(3);
    expect(m.spread(1)).toBe(false);
    expect(m.turn('side')).toBe(false);
    m.tilt(0);
    m.spread(1);
    expect(m.turn('side')).toBe(true);
    expect(m.apart).toBe(0);
    expect(m.spread(1)).toBe(false);
    expect(m.lift(true)).toBe(true);
    m.turn('front');
    expect(m.heels).toBe(false);
  });
});

describe('baduanjin: the exhibit and the words', () => {
  it('the carved pieces of the figure are closed: every edge belongs to two triangles', () => {
    const open = (g: THREE.BufferGeometry): number => {
      const p = g.attributes.position;
      const seen = new Map<string, number>();
      const v = (i: number) => {
        const k = g.index!.getX(i);
        return [p.getX(k), p.getY(k), p.getZ(k)].map((x) => Math.round(x * 1e5)).join(' ');
      };
      for (let i = 0; i < g.index!.count; i += 3) {
        const t = [v(i), v(i + 1), v(i + 2)];
        if (new Set(t).size < 3) continue;
        for (let e = 0; e < 3; e++) {
          const key = [t[e], t[(e + 1) % 3]].sort().join('|');
          seen.set(key, (seen.get(key) ?? 0) + 1);
        }
      }
      return [...seen.values()].filter((n) => n === 1).length;
    };
    const carved = Object.values(parts()).flat().filter((g) => g.index);
    expect(carved.length).toBeGreaterThan(6);
    for (const g of carved) expect(open(g)).toBe(0);
  });
  it('the whole figure is at most 3500 triangles', () => {
    const count = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.attributes.position.count) / 3;
    const by = Object.fromEntries(Object.entries(parts()).map(([k, l]) => [k, l.reduce((n, g) => n + count(g), 0)]));
    expect(Object.values(by).reduce((a, b) => a + b, 0), JSON.stringify(by)).toBeLessThanOrEqual(3500);
  });
  it('says the model is half life size, and keeps the claims apart from what was tested', () => {
    expect(station.explain[1]).toContain('half life size');
    expect(station.explain[3]).toContain("claims are the tradition's own");
    expect(station.explain[3]).toContain('rate the quality of many of the trials as low');
    expect(JSON.stringify(station)).not.toMatch(/—/);
  });
});
