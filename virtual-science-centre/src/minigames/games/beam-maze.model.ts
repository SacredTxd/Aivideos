// Beam maze: the board, the path of the beam, the five rooms and the score, without the 3D code so the unit
// tests can solve every room.
//
// The board is a grid of squares. The beam goes from the middle of a square to the middle of a neighbour, in one of
// eight directions 45° apart. A mirror turns in steps of 22.5°, so the reflected ray always lies along one of
// these eight directions. At a mirror the angle of reflection equals the angle of incidence, both measured from the
// normal: for a ray at the angle d and a mirror whose surface lies along the angle m, the reflected ray is at 2m − d.
// The mirrors reflect on both sides. A ray that runs along a mirror meets only its edge, and stops there.

export const COLS = 8;
export const ROWS = 6;
/** where the lamp stands: left of the board, level with this row (counted from the top), shining to the right */
export const LAMP_ROW = 2;

/** the eight directions, 45° apart, anticlockwise from "right"; rows count downwards */
export const DIRS = [[1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1], [1, 1]] as const;

export type Cell = readonly [col: number, row: number];

export interface Room {
  /** each mirror's square and the way it lies at the start, in steps of 22.5° anticlockwise from level */
  mirrors: readonly (readonly [col: number, row: number, turn: number])[];
  walls: readonly Cell[];
  target: Cell;
}

export interface Bounce {
  mirror: number;
  /** angle of incidence in degrees, which is the angle of reflection too */
  angle: number;
  /** the directions of the ray before and after */
  from: number;
  to: number;
}
export interface Path {
  /** the corners of the beam in board squares, from the lamp on */
  points: [number, number][];
  bounces: Bounce[];
  /** how it ends */
  end: 'target' | 'wall' | 'edge' | 'side' | 'loop';
}

/** The direction of a ray (0 to 7) after a mirror that lies at `turn` steps of 22.5°, or null if it meets the mirror's edge. */
export function reflect(dir: number, turn: number): number | null {
  const out = (((turn - dir) % 8) + 8) % 8;
  return out === dir ? null : out;
}
/** The angle of incidence in degrees for a ray that comes in along `from` and leaves along `to`. */
export function incidence(from: number, to: number): number {
  const turned = Math.abs((((to - from) % 8) + 12) % 8 - 4) * 45;
  return (180 - turned) / 2;
}

/** Follow the beam from the lamp to where it ends. */
export function trace(room: Room, turns: readonly number[]): Path {
  let x = -1;
  let y = LAMP_ROW;
  let dir = 0;
  const points: [number, number][] = [[x, y]];
  const bounces: Bounce[] = [];
  const seen = new Set<string>();
  for (;;) {
    const nx = x + DIRS[dir][0];
    const ny = y + DIRS[dir][1];
    if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) {
      points.push([x + DIRS[dir][0] * 0.5, y + DIRS[dir][1] * 0.5]);
      return { points, bounces, end: 'edge' };
    }
    if (room.walls.some((w) => w[0] === nx && w[1] === ny)) {
      points.push([x + DIRS[dir][0] * 0.54, y + DIRS[dir][1] * 0.54]);
      return { points, bounces, end: 'wall' };
    }
    x = nx;
    y = ny;
    if (room.target[0] === x && room.target[1] === y) {
      points.push([x, y]);
      return { points, bounces, end: 'target' };
    }
    const i = room.mirrors.findIndex((m) => m[0] === x && m[1] === y);
    if (i < 0) continue;
    points.push([x, y]);
    const out = reflect(dir, turns[i]);
    if (out === null) return { points, bounces, end: 'side' };
    bounces.push({ mirror: i, angle: incidence(dir, out), from: dir, to: out });
    const key = `${i}:${dir}`;
    if (seen.has(key)) return { points, bounces, end: 'loop' };
    seen.add(key);
    dir = out;
  }
}

/** Points for a room: 200 less 3 for every second, and never under 50. */
export const ROOM = { full: 200, perSecond: 3, least: 50 } as const;
export const pointsFor = (seconds: number): number => Math.max(ROOM.least, Math.round(ROOM.full - ROOM.perSecond * seconds));

/**
 * The five rooms. Each has one answer only, and it uses every mirror of the room (the unit test tries every way
 * the mirrors can lie). The first two rooms need right angles only. The others need ray paths that slant.
 */
export const ROOMS: readonly Room[] = [
  // A mirror at the lamp's height and one below it: down, then back to the left under the wall.
  { mirrors: [[5, 2, 3], [5, 5, 5]], walls: [[1, 3], [2, 3], [3, 3], [3, 4], [2, 0], [2, 1], [6, 0], [7, 0], [7, 3]], target: [1, 5] },
  { mirrors: [[6, 2, 2], [6, 5, 4], [0, 5, 1]], walls: [[7, 0], [7, 1], [6, 1], [5, 1], [3, 3], [3, 4], [2, 4], [5, 0], [1, 0]], target: [0, 3] },
  { mirrors: [[5, 2, 4], [7, 0, 2], [7, 4, 4]], walls: [[3, 3], [3, 0], [3, 1], [2, 1], [0, 5], [2, 3], [0, 4], [3, 4], [4, 1], [6, 3]], target: [4, 4] },
  { mirrors: [[2, 2, 3], [5, 5, 4], [7, 3, 0], [5, 3, 2]], walls: [[5, 4], [6, 0], [3, 2], [6, 5], [7, 1], [7, 5], [1, 0], [1, 4], [0, 4]], target: [5, 0] },
  { mirrors: [[2, 2, 1], [2, 4, 3], [6, 4, 5], [6, 1, 3], [4, 3, 3]], walls: [[7, 3], [7, 2], [7, 1], [3, 5], [7, 0], [3, 0], [3, 1], [0, 4], [0, 5]], target: [1, 0] },
];

/** seconds that a solved room stays on show before the next one */
const SHOW = 2;

export class BeamMazeModel {
  room = 0;
  turns: number[] = [];
  /** seconds spent on this room so far */
  clock = 0;
  results: { seconds: number; points: number }[] = [];
  solved = false;
  over = false;
  path!: Path;
  private wait = 0;

  constructor() {
    this.enter(0);
  }
  private enter(i: number): void {
    this.room = i;
    this.turns = ROOMS[i].mirrors.map((m) => m[2]);
    this.clock = 0;
    this.solved = false;
    this.path = trace(ROOMS[i], this.turns);
  }
  get score(): number {
    return this.results.reduce((n, r) => n + r.points, 0);
  }
  /** Turn a mirror one step of 22.5°, clockwise as the player sees it. */
  turn(i: number): boolean {
    if (this.solved || this.over || !(i in this.turns)) return false;
    this.turns[i] = (this.turns[i] + 7) % 8;
    this.path = trace(ROOMS[this.room], this.turns);
    if (this.path.end === 'target') {
      this.solved = true;
      this.wait = SHOW;
      this.results.push({ seconds: this.clock, points: pointsFor(this.clock) });
    }
    return true;
  }
  step(dt: number): void {
    if (this.over) return;
    if (!this.solved) {
      this.clock += dt;
      return;
    }
    this.wait -= dt;
    if (this.wait > 0) return;
    if (this.room + 1 < ROOMS.length) this.enter(this.room + 1);
    else this.over = true;
  }
}
