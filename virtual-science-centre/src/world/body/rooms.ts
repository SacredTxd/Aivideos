// The way through the giant body, on plain numbers: every passage and chamber as a chain of circles on the map, with
// the height of its floor. The walls, floors and colliders are all carved from this one description (carve.ts), and
// the unit tests walk it (tests/unit/body.test.ts). No three.js here.
//
// b is metres to the east of the body's middle line (the body's left), v is metres north of z = 0 (towards the feet).
// Layer 0 lies on the ground. Layer 1 is raised on a solid base and passes over layer 0 in two places: the
// oesophagus over the left bronchus, and the first loop of the small intestine over the transverse colon. In a body
// lying on its front that is where they are: the oesophagus runs behind the left bronchus, and the duodenum behind
// the transverse colon.
import { LANDING, UPPER } from './layout';

export type Organ =
  | 'mouth'
  | 'throat'
  | 'windpipe'
  | 'bronchus'
  | 'lung'
  | 'vein'
  | 'right'
  | 'left'
  | 'oesophagus'
  | 'stomach'
  | 'duodenum'
  | 'intestine'
  | 'colon'
  | 'appendix'
  | 'rectum';
export type Layer = 0 | 1;

/** One circle of a chain: its middle, its radius (half the width of the way) and the height of the floor there. */
export type Knot = [b: number, v: number, w: number, y?: number];

export interface Room {
  organ: Organ;
  layer: Layer;
  /** the ways run straight from knot to knot */
  knots: Knot[];
  /** pouches along a wall: the wall bulges out by `by` metres and is drawn in every `every` metres */
  pouch?: { every: number; by: number };
}

const U = UPPER;
const M = LANDING;

/** The smooth line through some knots, as a chain of short straight pieces. */
export function smoothed(knots: Knot[], step = 0.7): Knot[] {
  const out: Knot[] = [];
  const n = knots.length;
  const get = (i: number): Knot => knots[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) {
    const [p0, p1, p2, p3] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
    const parts = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < parts; k++) {
      const t = k / parts;
      // Catmull-Rom for the line, straight interpolation for the width and the height
      const at = (j: 0 | 1): number => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t);
      out.push([at(0), at(1), p1[2] + (p2[2] - p1[2]) * t, (p1[3] ?? 0) + ((p2[3] ?? 0) - (p1[3] ?? 0)) * t]);
    }
  }
  const last = knots[n - 1];
  out.push([last[0], last[1], last[2], last[3] ?? 0]);
  return out;
}

/** The middle lines of the long ways, for signs, folds, food and the like. */
export const LINES = {
  oesophagus: smoothed([[1.85, 55.0, 1.3, -0.06], [1.85, 55.5, 1.3, -0.03], [1.85, 64.6, 1.3, U], [1.7, 67.4, 1.3, U], [0.3, 69.8, 1.3, U], [-1.4, 72.2, 1.3, U], [-2.0, 75.0, 1.3, U], [-1.95, 78.2, 1.3, U], [-1.0, 80.7, 1.25, U], [1.2, 81.7, 1.2, U]]),
  /** from the pylorus through the duodenum, over the transverse colon and down two rows to the caecum */
  intestine: smoothed([[-2.6, 85.0, 1.25, U], [-2.65, 87.4, 1.25, U], [-2.55, 89.7, 1.2, U], [-1.2, 90.9, 1.2, U - 0.25], [1.4, 91.0, 1.2, U - 0.8], [3.6, 91.0, 1.2, M], [4.4, 91.0, 1.2, M]]),
  intestine2: smoothed([[4.4, 93.9, 1.2, M], [3.4, 93.95, 1.2, M], [0.6, 94.0, 1.2, 1.0], [-3, 93.95, 1.2, 0.48], [-6.4, 93.95, 1.2, 0.0], [-7.6, 94.0, 1.2, -0.06]]),
  /** up the right side, across, and down the left side */
  colon: smoothed([[-9.8, 94.0, 1.4], [-9.9, 91.5, 1.35], [-9.85, 89.2, 1.35], [-8.8, 87.95, 1.3], [-6.5, 87.85, 1.3], [0, 87.85, 1.3], [6.5, 87.85, 1.3], [8.9, 88.05, 1.3], [9.9, 89.3, 1.35], [9.95, 92, 1.35], [9.7, 95.2, 1.35], [8.4, 96.75, 1.3], [5.5, 96.85, 1.3], [2, 96.95, 1.35]]),
} as const;

export const ROOMS: Room[] = [
  /* ---- way 1: the mouth and the throat, where it forks ---- */
  { organ: 'mouth', layer: 0, knots: [[0, 42.5, 2.1], [0, 46.8, 2.1], [0, 47.6, 2.5], [0, 49.0, 2.9], [0, 50.6, 2.5], [0, 51.6, 2.1]] },
  { organ: 'throat', layer: 0, knots: [[-1.3, 53.5, 1.95], [1.3, 53.5, 1.95]] },
  { organ: 'throat', layer: 0, knots: [[0, 51.6, 2.1], [0, 53, 2.1]] },
  // the way into the oesophagus, level with the throat's floor
  { organ: 'oesophagus', layer: 0, knots: [[1.85, 54, 1.3], [1.85, 55.7, 1.3]] },
  /* ---- the windpipe, the two bronchi and the lungs ---- */
  { organ: 'windpipe', layer: 0, knots: [[-1.85, 54, 1.3], [-1.85, 64.6, 1.3], [-1.85, 65.7, 1.5]] },
  { organ: 'bronchus', layer: 0, knots: smoothed([[-1.85, 65.7, 1.4], [-3.6, 66.3, 1.3], [-5.6, 67.4, 1.35]]) },
  { organ: 'bronchus', layer: 0, knots: smoothed([[-1.85, 65.7, 1.4], [0.2, 66.15, 1.25], [2.6, 66.15, 1.25], [5.0, 65.9, 1.3]]) },
  // the right lung: the upper lobe with the air sacs' station, and the lower lobe with a way round a bunch of alveoli
  { organ: 'lung', layer: 0, knots: [[-7.6, 61.6, 2.7], [-7.8, 65, 3.0], [-7.8, 71.6, 3.55], [-7.85, 72.8, 3.6]] },
  { organ: 'lung', layer: 0, knots: [[-9.6, 61.0, 2.05], [-9.6, 63.0, 2.05]] },
  // the left lung, which is the smaller one
  { organ: 'lung', layer: 0, knots: [[7.2, 61.2, 2.6], [7.8, 65, 3.0]] },
  { organ: 'lung', layer: 0, knots: [[9.75, 63.5, 1.9], [9.75, 65.4, 1.9]] },
  // a pulmonary vein, from the left lung to the left atrium
  { organ: 'vein', layer: 0, knots: [[7.6, 67, 1.3], [7.6, 71.2, 1.3]] },
  /* ---- way 2: the heart ---- */
  // the right atrium and the right ventricle
  { organ: 'right', layer: 0, knots: [[2.7, 72.3, 1.75], [3.5, 72.3, 1.75]] },
  { organ: 'right', layer: 0, knots: [[3.1, 74, 1.2], [3.1, 76, 1.2]] },
  { organ: 'right', layer: 0, knots: [[2.55, 77.0, 1.45], [3.75, 77.0, 1.45], [3.75, 78.5, 1.45], [2.55, 78.5, 1.45], [2.55, 77.0, 1.45]] },
  // the left atrium and the left ventricle, with the round door in the flank
  { organ: 'left', layer: 0, knots: [[8.1, 72.3, 1.75], [9.9, 72.3, 1.75]] },
  { organ: 'left', layer: 0, knots: [[9.5, 72.3, 1.5], [15, 72.3, 1.5]] },
  { organ: 'left', layer: 0, knots: [[7.7, 74, 1.25], [7.7, 76, 1.25]] },
  { organ: 'left', layer: 0, knots: [[7.7, 76.8, 1.35], [10.2, 76.8, 1.4], [10.2, 78.55, 1.4], [7.7, 78.55, 1.35], [7.7, 76.8, 1.35]] },
  // the visitors' gap in the septum
  { organ: 'left', layer: 0, knots: [[4.0, 72.4, 1.2], [7.6, 72.4, 1.2]] },
  /* ---- the oesophagus and the stomach, on the upper floor ---- */
  { organ: 'oesophagus', layer: 1, knots: LINES.oesophagus },
  { organ: 'stomach', layer: 1, knots: smoothed([[1.0, 81.7, 1.2, U], [3.6, 81.8, 1.25, U], [6.4, 82.7, 1.95, U], [8.3, 83.2, 2.5, U], [8.4, 83.3, 2.5, U]]) },
  { organ: 'stomach', layer: 1, knots: smoothed([[8.2, 83.3, 2.45, U], [5.6, 84.4, 1.5, U], [3.4, 84.7, 1.2, U], [0.6, 84.75, 1.2, U]]) },
  /* ---- the small intestine ---- */
  { organ: 'duodenum', layer: 1, knots: [[0.8, 84.75, 1.2, U], [-1.6, 84.5, 1.35, U]] },
  { organ: 'duodenum', layer: 1, knots: [[-5.75, 83.75, 1.55, U], [-3.2, 83.75, 1.55, U], [-3.2, 84.4, 1.55, U], [-5.75, 84.4, 1.55, U]] },
  { organ: 'duodenum', layer: 1, knots: LINES.intestine.filter((k) => k[1] < 89.8) as Knot[] },
  { organ: 'intestine', layer: 1, knots: LINES.intestine.filter((k) => k[1] > 88.8) as Knot[] },
  { organ: 'intestine', layer: 1, knots: [[4.7, 91.2, 1.4, M], [6.55, 91.2, 1.4, M], [6.55, 93.7, 1.4, M], [4.7, 93.7, 1.4, M], [4.7, 91.2, 1.4, M]] },
  { organ: 'intestine', layer: 1, knots: LINES.intestine2 },
  // its end, on the ground, where it joins the large intestine
  { organ: 'intestine', layer: 0, knots: [[-6.0, 93.95, 1.2], [-9.0, 94.1, 1.2]] },
  /* ---- the large intestine, the appendix, the rectum and the way out ---- */
  { organ: 'colon', layer: 0, knots: [[-9.8, 94.0, 1.85], [-9.7, 94.6, 1.85]] },
  { organ: 'colon', layer: 0, knots: LINES.colon, pouch: { every: 2.1, by: 0.28 } },
  { organ: 'appendix', layer: 0, knots: smoothed([[-9.2, 95.6, 1.25], [-7.8, 96.7, 1.22], [-5.6, 97.0, 1.22], [-3.9, 96.9, 1.22]]) },
  { organ: 'rectum', layer: 0, knots: [[2.2, 96.95, 1.35], [0.2, 97.0, 1.5]] },
  { organ: 'rectum', layer: 0, knots: [[0.1, 97, 1.4], [0, 98.6, 1.3], [0, 103, 1.3]] },
];

/** Solid things standing in the middle of a room: the bunch of alveoli in the right lung (b, v, radius). */
export const PILLARS: { b: number; v: number; r: number; organ: Organ }[] = [{ b: -7.85, v: 72.6, r: 1.05, organ: 'lung' }];

/** The aorta: a dark round tunnel out of the left ventricle, under the stomach. Middle on the map, radius, and where it ends. */
export const AORTA = { b: 10.2, v: 79.95, r: 1.28, end: 85.6, y: 1.25 } as const;

export interface Found {
  /** metres to the nearest wall: below 0 inside a room */
  d: number;
  /** height of the floor of the nearest room there */
  y: number;
  organ: Organ;
  /** the nearest organ of another kind, and how far it is: colours run into each other where two meet */
  next: Organ;
  d2: number;
}
export const found = (): Found => ({ d: Infinity, y: 0, organ: 'mouth', next: 'mouth', d2: Infinity });

/** the rooms cut into straight pieces, by layer, each with the box it lies in */
interface Piece {
  p: Knot;
  q: Knot;
  len: number;
  /** metres along the chain where it starts */
  run: number;
  room: Room;
  box: [number, number, number, number];
}
const PIECES: Piece[][] = ([0, 1] as const).map((layer) =>
  ROOMS.filter((r) => r.layer === layer).flatMap((room) => {
    let run = 0;
    return room.knots.slice(1).map((q, i) => {
      const p = room.knots[i];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-6;
      const w = Math.max(p[2], q[2]) + (room.pouch?.by ?? 0);
      const piece: Piece = { p, q, len, run, room, box: [Math.min(p[0], q[0]) - w, Math.max(p[0], q[0]) + w, Math.min(p[1], q[1]) - w, Math.max(p[1], q[1]) + w] };
      run += len;
      return piece;
    });
  }),
);

/** The nearest room of one layer to a place on the map. */
export function nearest(b: number, v: number, layer: Layer, out: Found = found()): Found {
  out.d = out.d2 = Infinity;
  for (const { p, q, len, run, room, box } of PIECES[layer]) {
    // the box round a piece is nearer than anything in it
    const away = Math.max(box[0] - b, b - box[1], box[2] - v, v - box[3]);
    if (away > 0 && away >= Math.min(out.d2, out.d + 0.6)) continue;
    const eb = q[0] - p[0];
    const ev = q[1] - p[1];
    const t = Math.min(1, Math.max(0, ((b - p[0]) * eb + (v - p[1]) * ev) / (len * len)));
    let w = p[2] + (q[2] - p[2]) * t;
    if (room.pouch) w += room.pouch.by * Math.abs(Math.sin((Math.PI * (run + t * len)) / room.pouch.every));
    const d = Math.hypot(b - p[0] - eb * t, v - p[1] - ev * t) - w;
    if (d < out.d) {
      if (room.organ !== out.organ) {
        out.d2 = out.d;
        out.next = out.organ;
      }
      out.d = d;
      out.y = (p[3] ?? 0) + ((q[3] ?? 0) - (p[3] ?? 0)) * t;
      out.organ = room.organ;
    } else if (room.organ !== out.organ && d < out.d2) {
      out.d2 = d;
      out.next = room.organ;
    }
  }
  if (layer === 0)
    for (const s of PILLARS) {
      const d = s.r - Math.hypot(b - s.b, v - s.v);
      if (d > out.d) out.d = d;
    }
  return out;
}

/**
 * Does a wall of one layer stand open because the way goes on in a room of the other? Their floors are at (nearly) the
 * same height there. (nb, nv) points outwards. Where the two outlines run together, the upper layer builds the wall.
 */
export const JOIN = 0.62;
export function joined(b: number, v: number, layer: Layer, y: number, nb = 0, nv = 0): boolean {
  const out = layer === 1 ? 0.07 : 0;
  const o = nearest(b + nb * out, v + nv * out, layer === 0 ? 1 : 0);
  return o.d < 0.02 && Math.abs(o.y - y) < JOIN;
}

/** The outline of the head and the trunk on the map: half their width at v, or 0 beyond their ends. */
export const TRUNK = { from: 55.3, to: 99.8 } as const;
export const HEAD = { b: 0, v: 51.7, y: 4.75, rb: 6.0, rv: 6.15, up: 6.6, down: 5.6 } as const;
/** how wide the head is at height y, as a part of its widest: the jaw is fuller than the crown */
export const headAt = (y: number, more = 0): number => {
  const t = y > HEAD.y ? (y - HEAD.y) / (HEAD.up + more) : (HEAD.y - y) / (HEAD.down + more);
  const q = y > HEAD.y ? 2.15 : 4;
  return t >= 1 ? 0 : (1 - t ** q) ** (1 / q);
};
const PROFILE: [v: number, half: number, height: number][] = [
  [55.3, 4.5, 4.7],
  [56.4, 5.7, 5.4],
  [57.3, 7.9, 5.9],
  [58.4, 10.8, 6.5],
  [60, 12.4, 7.0],
  [64, 12.9, 7.3],
  [72, 12.75, 7.2],
  [80, 12.6, 6.8],
  [86, 12.6, 6.8],
  [91, 12.7, 6.9],
  [94.5, 12.6, 6.7],
  [97, 12.0, 5.7],
  [98.4, 10.8, 4.7],
  [99.2, 8.6, 3.9],
  [99.8, 5.6, 3.1],
];
/** half the width and the height of the trunk at v */
export function trunk(v: number): { half: number; height: number } {
  if (v <= PROFILE[0][0]) return { half: PROFILE[0][1], height: PROFILE[0][2] };
  for (let i = 0; i < PROFILE.length - 1; i++) {
    const p = PROFILE[i];
    const q = PROFILE[i + 1];
    if (v <= q[0]) {
      const x = (v - p[0]) / (q[0] - p[0]);
      // a smooth line through the figures
      const m = (j: 1 | 2, a: number): number => {
        const lo = PROFILE[Math.max(0, a - 1)];
        const hi = PROFILE[Math.min(PROFILE.length - 1, a + 1)];
        return ((hi[j] - lo[j]) / (hi[0] - lo[0])) * (q[0] - p[0]);
      };
      const cubic = (j: 1 | 2): number => {
        const [a, b, c, d] = [p[j], m(j, i), m(j, i + 1), q[j]];
        const x2 = x * x;
        const x3 = x2 * x;
        return (2 * x3 - 3 * x2 + 1) * a + (x3 - 2 * x2 + x) * b + (x3 - x2) * c + (-2 * x3 + 3 * x2) * d;
      };
      return { half: cubic(1), height: cubic(2) };
    }
  }
  const last = PROFILE[PROFILE.length - 1];
  return { half: last[1], height: last[2] };
}

/** the trunk's cross-section is a rounded box: |b / half|^WIDE + (y / height)^TALL = 1 */
export const WIDE = 2.5;
export const TALL = 3.4;
/** how wide the trunk is at height y (half the width) */
export const trunkAt = (v: number, y: number): number => {
  const t = trunk(v);
  return y >= t.height ? 0 : t.half * (1 - (y / t.height) ** TALL) ** (1 / WIDE);
};

/** Is a point under the skin of the head or the trunk? `more` widens the body by so many metres. */
export function underSkin(b: number, y: number, v: number, more = 0): boolean {
  if (v > TRUNK.from - more && v < TRUNK.to + more) {
    const t = trunk(Math.min(TRUNK.to, Math.max(TRUNK.from, v)));
    if (Math.abs(b) < t.half + more && y < t.height + more && (Math.abs(b) / (t.half + more)) ** WIDE + (Math.max(0, y) / (t.height + more)) ** TALL < 1) return true;
  }
  const k = headAt(y, more);
  return k > 0 && ((b - HEAD.b) / (HEAD.rb * k + more)) ** 2 + ((v - HEAD.v) / (HEAD.rv * k + more)) ** 2 < 1;
}
