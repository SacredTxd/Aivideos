import { describe, expect, it } from 'vitest';
import { MINIGAMES } from '../../src/game/data';
import { BeamMazeModel, COLS, DIRS, LAMP_ROW, ROOM, ROOMS, ROWS, incidence, pointsFor, reflect, trace, type Room } from '../../src/minigames/games/beam-maze.model';

const game = MINIGAMES.find((g) => g.id === 'beam-maze')!;

/** Try every way the mirrors of a room can lie. */
function answers(room: Room): { turns: number[]; used: number }[] {
  const n = room.mirrors.length;
  const out: { turns: number[]; used: number }[] = [];
  for (let k = 0; k < 8 ** n; k++) {
    const turns = Array.from({ length: n }, (_, i) => Math.floor(k / 8 ** i) % 8);
    const p = trace(room, turns);
    if (p.end === 'target') out.push({ turns, used: new Set(p.bounces.map((b) => b.mirror)).size });
  }
  return out;
}

describe('beam maze: reflection', () => {
  it('reflects as a real mirror does: the part of the ray along the mirror stays, the part across it is reversed', () => {
    for (let d = 0; d < 8; d++) {
      for (let t = 0; t < 8; t++) {
        const a = (t * Math.PI) / 8;
        const ray = [Math.cos((d * Math.PI) / 4), Math.sin((d * Math.PI) / 4)];
        const along = ray[0] * Math.cos(a) + ray[1] * Math.sin(a);
        const back = [2 * along * Math.cos(a) - ray[0], 2 * along * Math.sin(a) - ray[1]];
        const out = reflect(d, t);
        if (out === null) {
          // the ray runs along the mirror
          expect(Math.abs(along)).toBeCloseTo(1, 9);
          continue;
        }
        expect(Math.cos((out * Math.PI) / 4)).toBeCloseTo(back[0], 9);
        expect(Math.sin((out * Math.PI) / 4)).toBeCloseTo(back[1], 9);
        // both angles from the normal, worked from the directions
        const normal = [-Math.sin(a), Math.cos(a)];
        const i = (Math.acos(Math.abs(ray[0] * normal[0] + ray[1] * normal[1])) * 180) / Math.PI;
        const r = (Math.acos(Math.min(1, Math.abs(back[0] * normal[0] + back[1] * normal[1]))) * 180) / Math.PI;
        expect(r).toBeCloseTo(i, 6);
        expect(incidence(d, out)).toBeCloseTo(i, 5);
      }
    }
  });
  it('the grid directions are the angles counted anticlockwise, with rows downwards', () => {
    DIRS.forEach(([x, y], i) => {
      expect(Math.cos((i * Math.PI) / 4) / Math.max(Math.abs(Math.cos((i * Math.PI) / 4)), Math.abs(Math.sin((i * Math.PI) / 4)))).toBeCloseTo(x, 9);
      expect(-Math.sin((i * Math.PI) / 4) / Math.max(Math.abs(Math.cos((i * Math.PI) / 4)), Math.abs(Math.sin((i * Math.PI) / 4)))).toBeCloseTo(y, 9);
    });
  });
});

describe('beam maze: the rooms', () => {
  it('has five rooms, as the rules say', () => expect(ROOMS.length).toBe(game.rounds));
  ROOMS.forEach((room, i) => {
    it(`room ${i + 1} has one answer, and it uses all ${room.mirrors.length} mirrors`, () => {
      const list = answers(room);
      expect(list.length).toBe(1);
      expect(list[0].used).toBe(room.mirrors.length);
      expect(trace(room, room.mirrors.map((m) => m[2])).end).not.toBe('target');
    });
    it(`room ${i + 1} fits the board and nothing stands on anything else`, () => {
      const all = [...room.mirrors.map((m) => `${m[0]},${m[1]}`), ...room.walls.map(String), String(room.target)];
      expect(new Set(all).size).toBe(all.length);
      for (const c of [...room.mirrors, ...room.walls, room.target]) {
        expect(c[0]).toBeGreaterThanOrEqual(0);
        expect(c[0]).toBeLessThan(COLS);
        expect(c[1]).toBeGreaterThanOrEqual(0);
        expect(c[1]).toBeLessThan(ROWS);
      }
      expect(all).not.toContain(`0,${LAMP_ROW}`);
    });
  });
});

describe('beam maze: the score', () => {
  it('a room is worth 200 points less 3 for every second, and never under 50', () => {
    expect(pointsFor(0)).toBe(200);
    expect(pointsFor(10)).toBe(170);
    expect(pointsFor(50)).toBe(50);
    expect(pointsFor(500)).toBe(50);
    expect(ROOM.full * ROOMS.length).toBe(game.maxScore);
  });
  /** A player who turns the mirrors in the order the beam meets them, one press every `press` seconds, after looking for `look` seconds. */
  function play(press: number, look: number): BeamMazeModel {
    const m = new BeamMazeModel();
    for (let guard = 0; guard < 5 && !m.over; guard++) {
      const goal = answers(ROOMS[m.room])[0].turns;
      m.step(look);
      for (let i = 0; i < goal.length; i++) {
        while (!m.solved && m.turns[i] !== goal[i]) {
          m.turn(i);
          if (!m.solved) m.step(press);
        }
      }
      expect(m.solved).toBe(true);
      m.step(2.1);
    }
    expect(m.over).toBe(true);
    return m;
  }
  it('can be played through, with gold for a quick player and silver for a steady one', () => {
    expect(play(0.45, 2).score).toBeGreaterThan(game.medals.gold);
    const steady = play(0.9, 5).score;
    expect(steady).toBeGreaterThan(game.medals.silver);
    expect(steady).toBeLessThan(game.medals.gold);
    const slow = play(1.8, 9).score;
    expect(slow).toBeGreaterThan(game.medals.bronze);
    expect(slow).toBeLessThan(game.medals.silver);
  });
});
