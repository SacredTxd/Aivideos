// The lower front teeth of the dental clinic's patient, as plain numbers: the curve that they stand on, the shape of each
// crown, the line of the gum, and the tartar on them in pieces. One unit is 5 mm, so the widths and heights below are
// those of real teeth (a lower central incisor is about 5.3 mm wide and its crown about 9 mm high).
//
// A place on the front of the teeth is written (s, y): s metres along the curve from the middle, to the right of the
// picture, and y up from the lowest point of the gum line. `depth` is how far the surface stands out from the curve.
import { clamp, rng, smooth } from '../../../core/math';

/** radius of the curve that the teeth stand on */
export const BEND = 3.9;

export interface Tooth {
  name: string;
  /** middle, along the curve */
  s: number;
  /** half the width where the crown is widest */
  a: number;
  /** height of the crown above the gum line */
  h: number;
  /** a pointed crown: how far the point stands above the shoulders */
  point: number;
  /** can be worked on; the others only stand in the picture */
  job: boolean;
}

const ROW: [string, number, number, number, boolean][] = [
  ['central incisor', 1.06, 1.8, 0, true],
  ['lateral incisor', 1.16, 1.9, 0.02, true],
  ['canine', 1.38, 2.12, 0.3, true],
  ['premolar', 1.42, 1.85, 0.26, false],
  ['premolar', 1.46, 1.7, 0.24, false],
];
export const TEETH: Tooth[] = (() => {
  const out: Tooth[] = [];
  let s = 0;
  for (const [name, wide, h, point, job] of ROW) {
    for (const side of [-1, 1]) out.push({ name, s: side * (s + wide / 2), a: wide / 2 - 0.012, h, point, job });
    s += wide;
  }
  return out.sort((p, q) => p.s - q.s);
})();
/** the six teeth that are worked on, from left to right */
export const JOB: Tooth[] = TEETH.filter((t) => t.job);
/** how far the worked teeth reach along the curve, to either side */
export const REACH = Math.max(...JOB.map((t) => t.s + t.a));

export const nearestTooth = (s: number): Tooth => TEETH.reduce((p, t) => (Math.abs(t.s - s) / t.a < Math.abs(p.s - s) / p.a ? t : p));

/** half the width of a crown at height y: narrow at the neck, widest where it touches its neighbours */
export function halfWidth(t: Tooth, y: number): number {
  const k = clamp(y / t.h, -0.5, 1);
  return t.a * (0.7 + 0.3 * smooth(-0.15, 0.62, k) - (t.point ? 0.05 * smooth(0.72, 1, k) : 0.015 * smooth(0.8, 1, k)));
}
/** the front and the back of a crown in the middle of it, out from the curve */
export function frontOf(t: Tooth, y: number): number {
  const k = clamp(y / t.h, -0.5, 1);
  const big = t.a / 0.53;
  return (0.56 + 0.1 * Math.sin(clamp(k * 1.5 + 0.25, 0, 1) * Math.PI) - 0.13 * smooth(0.35, 1, k)) * (0.75 + 0.25 * big) + (t.point ? 0.08 * smooth(0.1, 0.6, k) : 0);
}
export function backOf(t: Tooth, y: number): number {
  const k = clamp(y / t.h, -0.5, 1);
  return -0.62 + 0.86 * smooth(0.05, 1, k) + (t.job ? 0 : -0.35);
}
/** the height of the cutting edge at u, from −1 to 1 across the crown */
export const edgeOf = (t: Tooth, u: number): number => t.h - t.point * Math.abs(u) ** 1.25 - 0.05 * Math.abs(u) ** 6;

/** the crown's outline from above is between an ellipse and a box */
const POWER = 2.5;
/** how far the front of tooth t stands out, u from its middle line (−1 to 1), at height y */
export function crown(t: Tooth, u: number, y: number): number {
  const [f, b] = [frontOf(t, y), backOf(t, y)];
  const [mid, half] = [(f + b) / 2, (f - b) / 2];
  const v = clamp(1 - Math.abs(u) ** POWER, 0, 1) ** (1 / POWER);
  // two faint furrows run up the front of an incisor
  const furrow = t.point ? 0.02 * Math.cos(u * 5) : 0.014 * Math.cos(u * 7.5);
  return mid + half * v + furrow * v * smooth(0, 0.5, y / t.h) * smooth(1, 0.7, y / t.h);
}

/** height of the gum's edge: lowest at the middle of a tooth, highest between two */
export function gumLine(s: number): number {
  const t = nearestTooth(s);
  const u = Math.min(1.05, Math.abs(s - t.s) / t.a);
  return 0.66 * u ** 2.4;
}

/** The front of the row of teeth at (s, y), as far as there is one: between two teeth it falls back into the gap. */
export function depth(s: number, y: number): number {
  let far = -0.1;
  for (const t of TEETH) {
    const d = s - t.s;
    if (Math.abs(d) > t.a) continue;
    const u = d / halfWidth(t, y);
    if (Math.abs(u) < 1) far = Math.max(far, crown(t, u, y) + (d * d) / (2 * BEND));
  }
  return far;
}

/** the front of the gum, `under` below its edge */
export function gumDepth(s: number, y: number): number {
  const g = gumLine(s);
  const e = Math.max(0, g - y);
  const t = nearestTooth(s);
  const u = Math.min(1, Math.abs(s - t.s) / t.a);
  // the edge lies against the tooth, and between two teeth a little further back
  const edge = frontOf(t, 0) + 0.035 - 0.3 * u ** 3 + (u * u * t.a * t.a) / (2 * BEND);
  const roll = 0.17 * (1 - Math.exp(-e / 0.13));
  const root = 0.05 * Math.cos(u * Math.PI) * smooth(0.25, 0.9, e);
  return edge + roll + root + 0.27 * u ** 3 * smooth(0, 0.5, e) + 0.12 * e + 0.7 * Math.max(0, e - 1.4) ** 1.7;
}

/** x and z of the curve at s, and the way out of it */
export function onCurve(s: number): { x: number; z: number; nx: number; nz: number } {
  const f = s / BEND;
  return { x: BEND * Math.sin(f), z: BEND * Math.cos(f) - BEND, nx: Math.sin(f), nz: Math.cos(f) };
}

/* ------------------------------------------------------------------------------------------------ the tartar */

/** thickness of the tartar at (s, y), 0 where there is none. `seed` gives each patient their own */
export type Crust = (s: number, y: number) => number;

/** Smooth noise along s and y, from −1 to 1. */
function ripple(seed: number): (s: number, y: number) => number {
  const r = rng(seed);
  const waves = Array.from({ length: 9 }, (_, i) => ({ a: 1 / (1 + i * 0.35), ks: (r() - 0.5) * (2.5 + i * 1.9), ky: (r() - 0.5) * (2.5 + i * 1.9), p: r() * 6.28 }));
  const all = waves.reduce((n, w) => n + w.a, 0) * 0.62;
  return (s, y) => waves.reduce((n, w) => n + w.a * Math.sin(w.ks * s + w.ky * y + w.p), 0) / all;
}

export function crustOf(seed: number, amount = 1): Crust {
  const [low, fine] = [ripple(seed), ripple(seed + 71)];
  return (s, y) => {
    if (Math.abs(s) > REACH + 0.02) return 0;
    const g = gumLine(s);
    const e = y - g;
    if (e < -0.05) return 0;
    const t = nearestTooth(s);
    const u = Math.abs(s - t.s) / t.a;
    // thickest at the gum, and it climbs higher between two teeth
    const tall = (0.86 + 0.26 * low(s * 0.9, 0) + 0.16 * fine(s * 2.2, 3) - 0.28 * u * u) * amount;
    const k = Math.max(0, e) / Math.max(0.2, tall);
    if (k >= 1) return 0;
    return Math.max(0.035, 0.3 * (1 - k ** 3) * (0.8 + 0.3 * low(s * 1.7, y * 1.7)) * (0.7 + 0.3 * amount));
  };
}

export interface Piece {
  /** the middle of the piece, and its outline */
  s: number;
  y: number;
  ring: [number, number][];
  area: number;
  /** the tooth that it sits on: its number in JOB */
  tooth: number;
}

/** The tartar broken into its pieces: every place belongs to the nearest of a set of scattered points. */
export function pieces(seed: number, crust: Crust, size = 0.21): Piece[] {
  const r = rng(seed + 5);
  const sites: [number, number][] = [];
  for (let y = -0.1; y < 2.2; y += size) for (let s = -REACH - size; s <= REACH + size; s += size) sites.push([s + (r() - 0.5) * size * 0.95, y + (r() - 0.5) * size * 0.95]);
  const out: Piece[] = [];
  for (const [i, c] of sites.entries()) {
    let ring: [number, number][] = [[c[0] - size * 1.6, c[1] - size * 1.6], [c[0] + size * 1.6, c[1] - size * 1.6], [c[0] + size * 1.6, c[1] + size * 1.6], [c[0] - size * 1.6, c[1] + size * 1.6]];
    for (const [j, o] of sites.entries()) {
      if (i === j) continue;
      const [dx, dy] = [o[0] - c[0], o[1] - c[1]];
      if (Math.abs(dx) > size * 3.2 || Math.abs(dy) > size * 3.2) continue;
      // keep what is nearer to c than to o
      const m = (o[0] * o[0] + o[1] * o[1] - c[0] * c[0] - c[1] * c[1]) / 2;
      const side = (p: [number, number]): number => p[0] * dx + p[1] * dy - m;
      const cut: [number, number][] = [];
      ring.forEach((p, k) => {
        const q = ring[(k + 1) % ring.length];
        const [a, b] = [side(p), side(q)];
        if (a <= 0) cut.push(p);
        if (a < 0 !== b < 0 && a !== b) cut.push([p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]);
      });
      ring = cut;
      if (ring.length < 3) break;
    }
    if (ring.length < 3) continue;
    let [area, ms, my] = [0, 0, 0];
    ring.forEach((p, k) => {
      const q = ring[(k + 1) % ring.length];
      const w = p[0] * q[1] - q[0] * p[1];
      area += w / 2;
      ms += ((p[0] + q[0]) * w) / 6;
      my += ((p[1] + q[1]) * w) / 6;
    });
    if (area < 1e-5) continue;
    [ms, my] = [ms / area, my / area];
    if (crust(ms, my) <= 0) continue;
    const t = nearestTooth(ms);
    const tooth = JOB.indexOf(t);
    if (tooth < 0) continue;
    out.push({ s: ms, y: my, ring, area, tooth });
  }
  return out;
}
