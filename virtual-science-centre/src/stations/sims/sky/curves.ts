// The drone course: a frame ten metres wide and ten metres high with a grid on it, rings that hang in it, and a drone that
// flies along the graph of an equation. This file knows the three kinds of equation, what each of their numbers may be, and
// which rings a graph goes through. The station (sky-curves) and the game (drone-rings) both use it.

export type Kind = 'quadratic' | 'sine' | 'bell';
export interface Param {
  id: string;
  min: number;
  max: number;
  step: number;
}
export interface Family {
  params: readonly Param[];
  /** the equation with letters in it */
  form: string;
  at(x: number, p: readonly number[]): number;
  /** the equation with its numbers */
  write(p: readonly number[]): string;
}
/** the frame: both axes run from 0 to this */
export const SIZE = 10;
/** a ring is passed if the graph is at most this far above or below its middle */
export const REACH = 0.4;

/** a number as it is written in an equation: 0.5, 2, −1.25 */
export const num = (v: number): string => (v < 0 ? '−' : '') + String(Math.round(Math.abs(v) * 100) / 100);
const plus = (v: number): string => (v === 0 ? '' : v < 0 ? ` − ${num(-v)}` : ` + ${num(v)}`);
/** a factor in front: 1 is left out */
const times = (v: number): string => (v === 1 ? '' : v === -1 ? '−' : num(v));
const shifted = (h: number): string => (h === 0 ? 'x' : `(x − ${num(h)})`);

export const FAMILIES: Record<Kind, Family> = {
  quadratic: {
    params: [
      { id: 'a', min: -2, max: 2, step: 0.25 },
      { id: 'h', min: 0, max: 10, step: 0.5 },
      { id: 'k', min: 0, max: 10, step: 0.5 },
    ],
    form: 'y = a(x − h)² + k',
    at: (x, [a, h, k]) => a * (x - h) ** 2 + k,
    write: ([a, h, k]) => (a === 0 ? `y = ${num(k)}` : `y = ${times(a)}${shifted(h)}²${plus(k)}`),
  },
  sine: {
    params: [
      { id: 'a', min: -4, max: 4, step: 0.5 },
      { id: 'b', min: 0.5, max: 3, step: 0.5 },
      { id: 'c', min: 0, max: 10, step: 0.5 },
    ],
    form: 'y = a sin bx + c',
    at: (x, [a, b, c]) => a * Math.sin(b * x) + c,
    write: ([a, b, c]) => (a === 0 ? `y = ${num(c)}` : `y = ${times(a)}${a === 1 || a === -1 ? '' : ' '}sin ${times(b)}x${plus(c)}`),
  },
  bell: {
    params: [
      { id: 'a', min: -8, max: 8, step: 1 },
      { id: 'b', min: 0.25, max: 2, step: 0.25 },
      { id: 'h', min: 0, max: 10, step: 0.5 },
      { id: 'k', min: 0, max: 10, step: 0.5 },
    ],
    form: 'y = a f(b(x − h)) + k',
    at: (x, [a, b, h, k]) => a * Math.exp(-((b * (x - h)) ** 2)) + k,
    write: ([a, b, h, k]) => (a === 0 ? `y = ${num(k)}` : `y = ${times(a)}${a === 1 || a === -1 ? '' : ' '}f(${b === 1 ? (h === 0 ? 'x' : `x − ${num(h)}`) : `${num(b)}${shifted(h)}`})${plus(k)}`),
  },
};

export interface Ring {
  x: number;
  y: number;
  /** how its place is written, e.g. "(π/2, 8)" */
  name: string;
}
export interface Course {
  kind: Kind;
  /** where the numbers stand at the beginning */
  from: readonly number[];
  /** numbers that go through every ring */
  answer: readonly number[];
  rings: readonly Ring[];
}
const P = Math.PI;
const ring = (x: number, y: number, name = `(${num(x)}, ${num(y)})`): Ring => ({ x, y, name });
/** a place whose x is a part of π */
const pi = (top: number, bottom: number, y: number): Ring => ring((top * P) / bottom, y, `(${top === 1 ? '' : top}π${bottom === 1 ? '' : `/${bottom}`}, ${num(y)})`);

/** the station's three courses */
export const LESSONS: readonly Course[] = [
  { kind: 'quadratic', from: [1, 3, 4], answer: [0.5, 5, 2], rings: [ring(3, 4), ring(5, 2), ring(8, 6.5)] },
  { kind: 'sine', from: [1, 2, 4], answer: [3, 1, 5], rings: [pi(1, 2, 8), pi(1, 1, 5), pi(3, 2, 2), pi(5, 2, 8)] },
  { kind: 'bell', from: [2, 1, 3, 3], answer: [5, 0.5, 5, 4], rings: [ring(5, 9), ring(3, 4 + 5 / Math.E, '(3, 5.84)'), ring(7, 4 + 5 / Math.E, '(7, 5.84)'), ring(0.5, 4.03, '(0.5, 4.03)')] },
];
/** the game's five */
export const ROUNDS: readonly Course[] = [
  { kind: 'quadratic', from: [0.5, 5, 3], answer: [1, 4, 1], rings: [ring(2, 5), ring(4, 1), ring(6.5, 7.25)] },
  { kind: 'quadratic', from: [1, 5, 2], answer: [-0.25, 6, 9], rings: [ring(2, 5), ring(4, 8), ring(10, 5)] },
  { kind: 'sine', from: [1, 2, 3], answer: [4, 1, 5], rings: [pi(1, 2, 9), pi(3, 2, 1), pi(5, 2, 9)] },
  { kind: 'sine', from: [2, 1, 4], answer: [-2, 2, 6], rings: [pi(1, 4, 4), pi(3, 4, 8), pi(9, 4, 4)] },
  { kind: 'bell', from: [3, 1, 4, 1], answer: [6, 0.5, 6, 2], rings: [ring(4, 2 + 6 / Math.E, '(4, 4.21)'), ring(6, 8), ring(8, 2 + 6 / Math.E, '(8, 4.21)'), ring(1, 2.01, '(1, 2.01)')] },
];

export const valueAt = (kind: Kind, p: readonly number[], x: number): number => FAMILIES[kind].at(x, p);
export const inFrame = (y: number): boolean => y >= -0.05 && y <= SIZE + 0.05;
export const passes = (c: Pick<Course, 'kind'>, p: readonly number[], r: Ring): boolean => Math.abs(valueAt(c.kind, p, r.x) - r.y) <= REACH;
/** whether any part of the graph lies in the frame */
export function shows(kind: Kind, p: readonly number[]): boolean {
  for (let x = 0; x <= SIZE; x += 0.05) if (inFrame(valueAt(kind, p, x))) return true;
  return false;
}
export const clampTo = (q: Param, v: number): number => Math.min(q.max, Math.max(q.min, Math.round(v / q.step) * q.step));

/** One flight along a graph, from the left edge of the frame to the right. */
export class Flight {
  x = 0;
  /** rings passed, by number */
  readonly hit: boolean[];
  private readonly told: boolean[];
  over = false;
  constructor(readonly course: Course, readonly p: readonly number[]) {
    this.hit = course.rings.map(() => false);
    this.told = course.rings.map(() => false);
  }
  get y(): number {
    return valueAt(this.course.kind, this.p, this.x);
  }
  get seen(): boolean {
    return inFrame(this.y);
  }
  /** Fly on. What came of the rings that were reached: 'hit', 'miss' or nothing. */
  step(dt: number, speed = 2.6): ('hit' | 'miss')[] {
    const out: ('hit' | 'miss')[] = [];
    let left = speed * dt;
    // outside the frame there is nothing to see: go on to where the graph comes in again
    while (left > 0 && this.x < SIZE) {
      const s = Math.min(0.02, left, SIZE - this.x);
      this.x += s;
      if (this.seen) left -= s;
      if (SIZE - this.x < 1e-9) this.x = SIZE;
      this.course.rings.forEach((r, i) => {
        if (this.told[i] || this.x < r.x - 1e-9) return;
        this.told[i] = true;
        this.hit[i] = passes(this.course, this.p, r);
        out.push(this.hit[i] ? 'hit' : 'miss');
      });
    }
    if (this.x >= SIZE) this.over = true;
    return out;
  }
  get through(): number {
    return this.hit.filter(Boolean).length;
  }
  get all(): boolean {
    return this.through === this.hit.length;
  }
}
