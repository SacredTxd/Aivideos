import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { station } from '../../../src/stations/data/power/power-electromagnet';
import { MAGNET, MagnetModel, clipsFor, currentOf, needleAngle, northEnd, onlyDiffer, strengthOf, type Core } from '../../../src/stations/sims/power/power-electromagnet.model';

const lifted = (core: Core, turns: number, cells: number) => clipsFor(strengthOf(core, turns, currentOf(cells)));
const set = (m: MagnetModel, core: Core, turns: number, cells: number) => Object.assign(m, { core, turns, cells });
/** down to the tray, and up again */
const lift = (m: MagnetModel) => {
  m.spot = 'tray';
  m.step();
  m.spot = 'air';
  m.step();
  m.spot = 'top';
  return m.step();
};
const flip = (m: MagnetModel, closed: boolean) => {
  m.closed = closed;
  return m.step();
};

describe('electromagnet: the current', () => {
  it('I = V / R with 1.5 V cells in series and 3.0 ohms', () => {
    expect(currentOf(1)).toBe(0.5);
    expect(currentOf(2)).toBe(1);
    expect(currentOf(3)).toBe(1.5);
  });
  it('does not depend on the number of turns', () => {
    const m = new MagnetModel();
    m.closed = true;
    set(m, 'iron', 10, 2);
    const few = m.amps;
    m.turns = 40;
    expect(m.amps).toBe(few);
  });
});

describe('electromagnet: how many clips', () => {
  it('soft iron: 0.2 clips for each ampere in each turn', () => {
    // 0.2 x 0.5 A x 10 = 1, 0.2 x 0.5 A x 40 = 4, 0.2 x 1.0 A x 40 = 8
    expect(lifted('iron', 10, 1)).toBe(1);
    expect(lifted('iron', 20, 1)).toBe(2);
    expect(lifted('iron', 30, 1)).toBe(3);
    expect(lifted('iron', 40, 1)).toBe(4);
    expect([10, 20, 30, 40].map((n) => lifted('iron', n, 2))).toEqual([2, 4, 6, 8]);
    expect([10, 20, 30, 40].map((n) => lifted('iron', n, 3))).toEqual([3, 6, 9, 12]);
  });
  it('steel is harder to magnetise: half as many, in whole clips', () => {
    expect([10, 20, 30, 40].map((n) => lifted('steel', n, 1))).toEqual([0, 1, 1, 2]);
    expect([10, 20, 30, 40].map((n) => lifted('steel', n, 2))).toEqual([1, 2, 3, 4]);
    expect([10, 20, 30, 40].map((n) => lifted('steel', n, 3))).toEqual([1, 3, 4, 6]);
  });
  it('no core: the field is too weak to lift one clip', () => {
    for (const cells of [1, 2, 3]) for (const n of [10, 20, 30, 40]) expect(lifted('none', n, cells)).toBe(0);
    expect(strengthOf('none', 40, 1.5)).toBeCloseTo(0.24, 12);
  });
  it('more turns or a larger current never lifts fewer', () => {
    for (const core of ['iron', 'steel'] as const)
      for (const cells of [1, 2, 3])
        for (const n of [10, 20, 30]) {
          expect(strengthOf(core, n + 10, currentOf(cells))).toBeGreaterThan(strengthOf(core, n, currentOf(cells)));
          if (cells < 3) expect(strengthOf(core, n, currentOf(cells + 1))).toBeGreaterThan(strengthOf(core, n, currentOf(cells)));
        }
  });
  it('only soft iron can lift the load, and more than one way', () => {
    const ways = (core: Core) => [1, 2, 3].flatMap((c) => [10, 20, 30, 40].filter((n) => lifted(core, n, c) >= MAGNET.target).map((n) => `${n} turns, ${c} cells`));
    expect(ways('iron')).toEqual(['40 turns, 2 cells', '30 turns, 3 cells', '40 turns, 3 cells']);
    expect(ways('steel')).toEqual([]);
    expect(ways('none')).toEqual([]);
  });
  it('the tray holds more clips than any setting can lift', () => {
    expect(MAGNET.clips).toBeGreaterThan(lifted('iron', MAGNET.maxTurns, MAGNET.maxCells));
  });
});

describe('electromagnet: lifting and letting go', () => {
  it('picks clips up only from the tray', () => {
    const m = new MagnetModel();
    set(m, 'iron', 40, 2);
    flip(m, true);
    expect(m.hanging).toBe(0);
    m.spot = 'tray';
    m.step();
    expect(m.hanging).toBe(8);
    m.spot = 'air';
    m.step();
    // stronger in the air: nothing more within reach. Weaker: some fall.
    m.cells = 3;
    m.step();
    expect(m.hanging).toBe(8);
    m.cells = 1;
    m.step();
    expect(m.hanging).toBe(4);
  });
  it('soft iron drops the whole load when the switch opens', () => {
    const m = new MagnetModel();
    set(m, 'iron', 40, 2);
    flip(m, true);
    lift(m);
    expect(m.hanging).toBe(8);
    expect(flip(m, false)).toEqual(['released']);
    expect(m.hanging).toBe(0);
    expect(m.released).toBe(8);
    expect(m.strength).toBe(0);
  });
  it('steel keeps half its strength: 4 clips become 2', () => {
    const m = new MagnetModel();
    set(m, 'steel', 40, 2);
    flip(m, true);
    lift(m);
    expect(m.hanging).toBe(4);
    expect(flip(m, false)).toEqual(['kept']);
    expect(m.hanging).toBe(2);
    expect(m.kept).toEqual({ before: 4, after: 2 });
    // it is a magnet now: it can pick clips up with no current
    m.spot = 'tray';
    m.step();
    expect(m.hanging).toBe(2);
  });
  it('a magnetised steel core is not made weaker by a small current the same way round', () => {
    const m = new MagnetModel();
    set(m, 'steel', 40, 3);
    flip(m, true);
    m.step();
    flip(m, false);
    expect(m.strength).toBeCloseTo(3, 12);
    m.cells = 1;
    flip(m, true);
    expect(m.strength).toBeCloseTo(3, 12);
    // and such a lift is not counted as this setting's own
    lift(m);
    expect(m.lifts).toEqual([]);
  });
  it('a reversed current magnetises the steel the other way, and the clips fall as it passes through zero', () => {
    const m = new MagnetModel();
    set(m, 'steel', 40, 2);
    flip(m, true);
    lift(m);
    flip(m, false);
    expect(m.hanging).toBe(2);
    m.reversed = true;
    flip(m, true);
    expect(m.strength).toBeCloseTo(-4, 12);
    expect(m.hanging).toBe(0);
    flip(m, false);
    expect(m.strength).toBeCloseTo(-2, 12);
  });
});

describe('electromagnet: the poles', () => {
  it('right-hand grip rule: current from left to right across the front puts the north pole at the top', () => {
    expect(northEnd(1)).toBe(1);
    expect(northEnd(-1)).toBe(-1);
    // walk round the coil with the fingers: from the front (towards the visitor) to the visitor's right is anticlockwise from above
    const front = [0, 1];
    const right = [1, 0];
    // seen from above, x to the right and the visitor's side downwards on the page
    const page = (p: number[]) => [p[0], -p[1]];
    const [a, b] = [page(front), page(right)];
    expect(a[0] * b[1] - a[1] * b[0]).toBeGreaterThan(0);
  });
  it('reversing the battery swaps the poles and leaves the strength alone', () => {
    const m = new MagnetModel();
    set(m, 'iron', 40, 2);
    flip(m, true);
    expect(m.strength).toBeCloseTo(8, 12);
    flip(m, false);
    m.reversed = true;
    expect(flip(m, true)).toEqual(['poles']);
    expect(m.strength).toBeCloseTo(-8, 12);
    m.spot = 'tray';
    m.step();
    expect(m.hanging).toBe(8);
  });
  it('the needle rests pointing north, to the left, and turns away from a north pole and towards a south pole', () => {
    // the compass is 0.47 m to the right of the core, level with its top end when the magnet is up; the core is 0.5 m long
    const up = (s: number) => needleAngle(s, 0.47, 0, 0.5);
    expect(Math.cos(up(0))).toBeCloseTo(-1, 12);
    expect(Math.cos(up(1))).toBeGreaterThan(0.5);
    expect(Math.cos(up(8))).toBeGreaterThan(0.8);
    expect(Math.cos(up(-1))).toBeLessThan(-0.8);
    // field lines curve from the north pole round to the south pole: down towards a south pole below, up away from a north pole below
    expect(Math.sin(up(8))).toBeLessThan(0);
    expect(Math.sin(up(-8))).toBeGreaterThan(0);
    // reversing the battery swings it nearly half a turn
    expect(Math.cos(up(8) - up(-8))).toBeLessThan(-0.9);
  });
});

describe('electromagnet: what counts as finding out', () => {
  it('compares two lifts only if one thing differs', () => {
    const a = { core: 'iron' as const, turns: 10, cells: 1 };
    expect(onlyDiffer(a, { ...a, turns: 40 }, 'turns')).toBe(true);
    expect(onlyDiffer(a, { ...a, turns: 40, cells: 2 }, 'turns')).toBe(false);
    expect(onlyDiffer(a, a, 'turns')).toBe(false);
  });
  it('a lift counts only with the switch closed all the way up and nothing changed', () => {
    const m = new MagnetModel();
    set(m, 'iron', 10, 1);
    expect(lift(m)).toEqual([]);
    flip(m, true);
    m.spot = 'tray';
    m.step();
    m.spot = 'air';
    m.turns = 40;
    m.step();
    m.spot = 'top';
    expect(m.step()).toEqual([]);
    expect(lift(m)).toEqual(['lift']);
    expect(m.lifts).toEqual([{ core: 'iron', turns: 40, cells: 1, n: 4 }]);
  });
  it('the whole experiment', () => {
    const m = new MagnetModel();
    set(m, 'iron', 10, 1);
    flip(m, true);
    expect(lift(m)).toEqual(['lift']);
    m.turns = 40;
    expect(lift(m)).toEqual(['lift', 'turns']);
    expect(m.found.turns!.map((l) => l.n)).toEqual([1, 4]);
    m.cells = 2;
    expect(lift(m)).toEqual(['lift', 'current']);
    expect(m.found.current!.map((l) => l.n)).toEqual([4, 8]);
    expect(flip(m, false)).toEqual(['released']);
    m.core = 'steel';
    flip(m, true);
    expect(lift(m)).toEqual(['lift', 'core']);
    expect(m.found.core!.map((l) => [l.core, l.n])).toEqual([['steel', 4], ['iron', 8]]);
    expect(flip(m, false)).toEqual(['kept']);
    expect(m.solved).toBe(false);
    m.reversed = true;
    expect(flip(m, true)).toEqual(['poles']);
    expect(m.solved).toBe(true);
  });
  it('no core against soft iron also shows what the core does', () => {
    const m = new MagnetModel();
    set(m, 'none', 10, 1);
    flip(m, true);
    lift(m);
    m.core = 'iron';
    expect(lift(m)).toEqual(['lift', 'core']);
    expect(m.found.core!.map((l) => l.n)).toEqual([0, 1]);
  });
  it('dropping fewer clips than the load does not count as letting it go', () => {
    const m = new MagnetModel();
    set(m, 'iron', 30, 2);
    flip(m, true);
    lift(m);
    expect(m.hanging).toBe(6);
    expect(flip(m, false)).toEqual([]);
    expect(m.released).toBe(null);
  });
});

describe('electromagnet: the words', () => {
  it('the figures in the explanation and the first check are the model’s', () => {
    expect(station.explain[1]).toContain('10 turns at 0.5 A lift 1 clip, 40 turns at 0.5 A lift 4 and 40 turns at 1.0 A lift 8');
    expect([lifted('iron', 10, 1), lifted('iron', 40, 1), lifted('iron', 40, 2)]).toEqual([1, 4, 8]);
    expect(station.tryIt).toContain(`lifts ${MAGNET.target} clips`);
    // 20 turns at 0.5 A lift 2; 20 more turns lift more, steel and no core lift fewer, and the poles make no difference
    expect(lifted('iron', 20, 1)).toBe(2);
    expect(lifted('iron', 40, 1)).toBeGreaterThan(2);
    expect(lifted('steel', 20, 1)).toBeLessThan(2);
    expect(lifted('none', 20, 1)).toBeLessThan(2);
  });
  it('the figures in the diagram are the model’s', () => {
    const svg = readFileSync('src/stations/diagrams/power-electromagnet.svg', 'utf8');
    const kept = clipsFor(strengthOf('steel', 40, 1) * MAGNET.steelKeeps);
    expect([...svg.matchAll(/>(\d+) clips</g)].map((m) => Number(m[1]))).toEqual([lifted('iron', 40, 2), 0, lifted('steel', 40, 2), kept]);
    expect(svg).toContain('40 turns, 1.0 A');
  });
});
