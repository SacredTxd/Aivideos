// How the mangrove's animals spend their time, as plain functions of the clock: no scene, no chance, so the
// tests and the spotting game know where everyone is. Times are in seconds. They are much shorter than in the
// wild, where a mudskipper may stay down for many minutes.
import { clamp, smooth } from '../../core/math';

/* ---- the giant mudskipper and its burrow ---- */

export interface SkipperPose {
  /** 0 down in the burrow, 1 out on the mud */
  up: number;
  /** how far along its way out it is: 0 at the burrow, 1 at the far end */
  along: number;
  /** height of the hop, 0 to 1 */
  air: number;
  /** 0 facing out, 1 turned round to face the burrow */
  turned: number;
  /** the head's turn, -1 to 1 */
  look: number;
  /** eyes pulled down into their sockets, 0 to 1 */
  blink: number;
  /** the fin on its back raised at a rival, 0 to 1 */
  fin: number;
  /** the front fins' swing: 1 forward, -1 pushed back */
  arms: number;
}
/** the parts of one round: it waits below, comes up, looks about, skips out, rests, skips back and goes down */
export const ROUND = { wait: 5, rise: 1.2, look: 3.3, out: 3, rest: 5.5, back: 3.2, sink: 1 } as const;
export const ROUND_SECONDS = Object.values(ROUND).reduce((a, b) => a + b, 0);
/** when it is far enough out to be seen, in seconds from the start of the round */
export const SEEN = { from: ROUND.wait + ROUND.rise * 0.7, to: ROUND_SECONDS - ROUND.sink * 0.6 } as const;
const HOPS = 3;

/** One bump of a blink, 0.45 s long, at time c. */
const wink = (u: number, c: number): number => Math.max(0, 1 - Math.abs(u - c) / 0.22);

export function skipperAt(t: number): SkipperPose {
  let u = ((t % ROUND_SECONDS) + ROUND_SECONDS) % ROUND_SECONDS;
  const p: SkipperPose = { up: 0, along: 0, air: 0, turned: 0, look: 0, blink: 0, fin: 0, arms: 0 };
  const hop = (f: number): void => {
    const h = Math.min(HOPS - 1e-6, f * HOPS);
    const n = Math.floor(h);
    const g = h - n;
    // each hop: swing the fins forward, push back, fly, land
    p.arms = g < 0.35 ? smooth(0, 0.35, g) : 1 - 2 * smooth(0.35, 0.6, g) + smooth(0.6, 1, g);
    p.along = (n + smooth(0.38, 0.85, g)) / HOPS;
    p.air = g > 0.38 && g < 0.85 ? Math.sin(((g - 0.38) / 0.47) * Math.PI) : 0;
  };
  if (u < ROUND.wait) return p;
  u -= ROUND.wait;
  if (u < ROUND.rise) {
    p.up = smooth(0, ROUND.rise, u);
    return p;
  }
  u -= ROUND.rise;
  p.up = 1;
  if (u < ROUND.look) {
    p.look = Math.sin((u / ROUND.look) * Math.PI * 2);
    p.blink = Math.max(wink(u, 0.7), wink(u, 2.4));
    return p;
  }
  u -= ROUND.look;
  if (u < ROUND.out) {
    hop(u / ROUND.out);
    return p;
  }
  u -= ROUND.out;
  p.along = 1;
  if (u < ROUND.rest) {
    p.look = 0.6 * Math.sin(u * 1.1);
    p.fin = Math.max(smooth(0.6, 0.9, u) * (1 - smooth(2.2, 2.6, u)), smooth(3, 3.3, u) * (1 - smooth(4.4, 4.8, u)));
    p.blink = Math.max(wink(u, 0.3), wink(u, 2.8));
    return p;
  }
  u -= ROUND.rest;
  if (u < ROUND.back) {
    p.turned = smooth(0, 0.35, u);
    const f = clamp((u - 0.35) / (ROUND.back - 0.35), 0, 1);
    hop(f);
    p.along = 1 - p.along;
    return p;
  }
  u -= ROUND.back;
  p.turned = 1;
  p.along = 0;
  p.up = 1 - smooth(0, ROUND.sink, u);
  return p;
}

/* ---- the kingfisher's day: a list of legs that goes round and round ---- */

export type Leg = { kind: 'sit' | 'fly' | 'dive' | 'rise' | 'gone'; secs: number; from: number; to: number };
/** At home it goes between a dead tree by the creek and a stake in the pool, where it fishes. Places: 0 the dead tree, 1 the stake, 2 the water. */
export const HOME_LEGS: Leg[] = [
  { kind: 'sit', secs: 11, from: 0, to: 0 },
  { kind: 'fly', secs: 2.6, from: 0, to: 1 },
  { kind: 'sit', secs: 6, from: 1, to: 1 },
  { kind: 'dive', secs: 0.55, from: 1, to: 2 },
  { kind: 'gone', secs: 0.35, from: 2, to: 2 },
  { kind: 'rise', secs: 0.9, from: 2, to: 1 },
  { kind: 'sit', secs: 7, from: 1, to: 1 },
  { kind: 'fly', secs: 2.6, from: 1, to: 0 },
];
/** In front of the hide it sits on one branch, dives, sits on another and leaves for a while. Places: 0 and 1 the branches, 2 the water, 3 out of sight. */
export const BANK_LEGS: Leg[] = [
  { kind: 'gone', secs: 4, from: 3, to: 3 },
  { kind: 'fly', secs: 1.4, from: 3, to: 0 },
  { kind: 'sit', secs: 6, from: 0, to: 0 },
  { kind: 'dive', secs: 0.6, from: 0, to: 2 },
  { kind: 'gone', secs: 0.35, from: 2, to: 2 },
  { kind: 'rise', secs: 1, from: 2, to: 1 },
  { kind: 'sit', secs: 6, from: 1, to: 1 },
  { kind: 'fly', secs: 1.4, from: 1, to: 3 },
];
export const legsLength = (legs: Leg[]): number => legs.reduce((s, l) => s + l.secs, 0);
export function legAt(legs: Leg[], t: number): { leg: Leg; index: number; f: number; into: number } {
  const all = legsLength(legs);
  let u = ((t % all) + all) % all;
  for (let i = 0; i < legs.length; i++) {
    if (u < legs[i].secs) return { leg: legs[i], index: i, f: u / legs[i].secs, into: u };
    u -= legs[i].secs;
  }
  return { leg: legs[0], index: 0, f: 0, into: 0 };
}

/* ---- the archerfish ---- */

/** It drifts below a leaf, takes aim, spits, and the fly falls. Then another fly settles. */
export const SPIT = { every: 9, aim: 6, jet: 0.42, fall: 0.5 } as const;
export function archerAt(t: number): { aim: number; jet: number; fly: 'sits' | 'falls' | 'none'; fall: number } {
  const u = ((t % SPIT.every) + SPIT.every) % SPIT.every;
  const hit = SPIT.aim + 1.1;
  const aim = smooth(SPIT.aim - 0.8, SPIT.aim, u) * (1 - smooth(hit + 0.6, hit + 1.3, u));
  const jet = u > SPIT.aim + 0.75 && u < SPIT.aim + 0.75 + SPIT.jet ? (u - SPIT.aim - 0.75) / SPIT.jet : 0;
  if (u < hit) return { aim, jet, fly: 'sits', fall: 0 };
  const fall = (u - hit) / SPIT.fall;
  return { aim, jet, fly: fall < 1 ? 'falls' : 'none', fall: Math.min(1, fall) };
}

/* ---- the tree-climbing crab: always a little above the water, higher as the tide rises ---- */
/** Height above the foot of its trunk, for the water's height above that foot. */
export function climbTo(water: number, wander: number, room: number): number {
  return clamp(Math.max(0, water) + 0.22 + 1.5 * Math.max(0, water) + 0.16 * wander, 0.06, room);
}

/* ---- a way through the mangrove, walked or swum at a steady speed ---- */
export class Way {
  readonly length: number;
  private readonly at: number[] = [0];
  constructor(
    readonly points: [number, number][],
    readonly closed: boolean,
  ) {
    const n = points.length;
    for (let i = 1; i < n + (closed ? 1 : 0); i++) this.at.push(this.at[i - 1] + Math.hypot(points[i % n][0] - points[i - 1][0], points[i % n][1] - points[i - 1][1]));
    this.length = this.at[this.at.length - 1];
  }
  /** the place and heading (the angle about y from +z) s metres along */
  place(s: number): { x: number; z: number; yaw: number } {
    const n = this.points.length;
    const u = this.closed ? ((s % this.length) + this.length) % this.length : clamp(s, 0, this.length);
    let i = 1;
    while (i < this.at.length - 1 && this.at[i] < u) i++;
    const a = this.points[i - 1];
    const b = this.points[i % n];
    const f = clamp((u - this.at[i - 1]) / Math.max(1e-6, this.at[i] - this.at[i - 1]), 0, 1);
    return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
  }
}
/** A smooth way through these points that keeps clear of the round things in `keepOff` ([x, z, radius]). */
export function smoothWay(points: [number, number][], closed: boolean, keepOff: [number, number, number][] = [], step = 0.3): Way {
  const n = points.length;
  const at = (i: number): [number, number] => (closed ? points[((i % n) + n) % n] : points[clamp(i, 0, n - 1)]);
  const out: [number, number][] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const parts = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 0; k < parts; k++) {
      const f = k / parts;
      out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f ** 3)) as [number, number]);
    }
  }
  if (!closed) out.push([...points[n - 1]]);
  for (let round = 0; round < 24; round++) {
    for (const p of out)
      for (const [x, z, r] of keepOff) {
        const d = Math.hypot(p[0] - x, p[1] - z);
        if (d >= r) continue;
        const k = d > 1e-4 ? r / d : 1;
        p[0] = x + (p[0] - x) * k + (d > 1e-4 ? 0 : r);
        p[1] = z + (p[1] - z) * k;
      }
    if (round === 23) break;
    const old = out.map((p) => [...p]);
    for (let i = closed ? 0 : 1; i < out.length - (closed ? 0 : 1); i++) {
      const a = old[(i - 1 + out.length) % out.length];
      const b = old[(i + 1) % out.length];
      out[i][0] = old[i][0] * 0.5 + (a[0] + b[0]) * 0.25;
      out[i][1] = old[i][1] * 0.5 + (a[1] + b[1]) * 0.25;
    }
  }
  return new Way(out, closed);
}
