// Carves the passages and chambers of rooms.ts out of the body. The rooms are only circles joined up on the map;
// this finds their common outline on a grid and runs a wall along it, so ways and chambers flow into each other
// with no seams, whatever their shape. The walls stand chest-high with a rounded rim and no roof: once the skin of
// the back is off, the camera looks into the organs from above, as into an opened model.
//
// Between the organs lies a soft filling, a little lower than their rims. The raised ways of layer 1 stand on a
// solid base, with a tunnel through it where a way on the ground passes under.
import * as THREE from 'three';
import { Mesher, mixed, rgb, type P3 } from './mesher';
import { east, north } from './layout';
import { BEHIND, cheekRim, MOUTH_HIGH } from './mouth';
import { AORTA, joined, found as blank, nearest, underSkin, type Found, type Layer, type Organ } from './rooms';

/** the grid on the map, in metres */
const STEP = 0.42;
const B0 = -13.2;
const B1 = 13.4;
const V0 = 44.6;
const V1 = 101;
/** the student and the camera stop at a sheet this high above the floor, a little outside the foot of the wall */
export const WALL_HIGH = 1.4;
const SHEET = 0.06;
/** the outer side of a raised way's wall stops the camera up to here above that way's floor, almost to the rim */
const OUTSIDE = 1.54;
/** height of the filling between the organs */
export const FILL = 1.44;
/** thickness of the floor where a raised way passes over one on the ground */
const DECK = 0.2;

/** the colour of each organ's lining, its floor and its cut rim */
export const LOOKS: Record<Organ, { wall: number; floor: number; rim: number }> = {
  mouth: { wall: 0xd4606f, floor: 0xb9505f, rim: 0xf0aea5 },
  throat: { wall: 0xc9586a, floor: 0xb04a5a, rim: 0xf0aea5 },
  windpipe: { wall: 0xe3b9ab, floor: 0xd29f93, rim: 0xf7e3d4 },
  bronchus: { wall: 0xe0b3a8, floor: 0xd2998f, rim: 0xf7ddd0 },
  lung: { wall: 0xe88f9c, floor: 0xd47c8a, rim: 0xf8c9c9 },
  vein: { wall: 0xc93a36, floor: 0xb23532, rim: 0xf0897a },
  right: { wall: 0x4f7ed0, floor: 0x416cba, rim: 0xc9625a },
  left: { wall: 0xd9443f, floor: 0xbd3c39, rim: 0xc9625a },
  oesophagus: { wall: 0xdd8468, floor: 0xc46f57, rim: 0xf5c3a6 },
  stomach: { wall: 0xe07f45, floor: 0xc56d3c, rim: 0xf6bd8b },
  duodenum: { wall: 0xe5a852, floor: 0xcb9146, rim: 0xf8d79a },
  intestine: { wall: 0xeeb27e, floor: 0xd69a69, rim: 0xfbdcb6 },
  colon: { wall: 0xb9745b, floor: 0xa2654f, rim: 0xe6b69a },
  appendix: { wall: 0xb2a04e, floor: 0x9c8b43, rim: 0xe2d492 },
  rectum: { wall: 0xa3614f, floor: 0x8f5444, rim: 0xdca58e },
};
/** the soft filling between the organs, darker than their rims so that these stand out */
const FLESH = 0xbf6f66;

/** The wall's shape: metres outwards from the foot, metres up from the floor. */
const SHAPE: [s: number, h: number][] = [
  [-0.12, 0.03],
  [0.06, 0.16],
  [0.16, 0.7],
  [0.06, 1.36],
  [0.12, 1.55],
  [0.27, 1.6],
  [0.44, 1.52],
];
/** …in a tunnel, straight on up to the floor above */
const TUNNEL: [number, number][] = [[-0.12, 0.03], [0.05, 0.16], [0.11, 0.7], [0.1, 1.4], [0.1, 2.1], [0.09, 2.62]];

export interface Carved {
  /** everything that stays still: what stands up, and the floors and the filling, which cast no shadow */
  still: Mesher;
  flat: Mesher;
  /** the heart's walls and floor, which beat */
  heart: Mesher;
  /** sheets for the collision mesh, in world space */
  colliders: THREE.BufferGeometry[];
  /** points along the walls of the small intestine, for its villi: a place, the way into the room, the floor's height and how thick the wall is */
  lining: { b: number; v: number; nb: number; nv: number; y: number; reach: number }[];
}

const isHeart = (o: Organ): boolean => o === 'left' || o === 'right';

export function carve(): Carved {
  const still = new Mesher();
  const flat = new Mesher();
  const heart = new Mesher();
  const lining: Carved['lining'] = [];
  const sheets: number[] = [];
  const nb = Math.round((B1 - B0) / STEP);
  const nv = Math.round((V1 - V0) / STEP);
  const world = (b: number, y: number, v: number): P3 => [east(b), y, north(v)];
  const found: Found = blank();
  const other: Found = blank();
  /** a colour of the organ here, running into that of the next where two of them meet */
  const tone = (at: Found, part: 'wall' | 'floor' | 'rim'): P3 => {
    const own = rgb(LOOKS[at.organ][part]);
    const t = 0.5 * Math.max(0, 1 - (at.d2 - at.d) / 0.55);
    return t > 0.01 ? mixed(own, rgb(LOOKS[at.next][part]), t) : own;
  };
  /** the distance to the nearest wall at each point of the grid */
  const grid = ([0, 1] as const).map((layer) => {
    const d = new Float32Array((nb + 1) * (nv + 1));
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nb; i++) d[j * (nb + 1) + i] = nearest(B0 + i * STEP, V0 + j * STEP, layer, found).d;
    return d;
  });
  const slope = (b: number, v: number, layer: Layer): [number, number] => {
    const e = 0.06;
    const gb = nearest(b + e, v, layer, found).d - nearest(b - e, v, layer, found).d;
    const gv = nearest(b, v + e, layer, found).d - nearest(b, v - e, layer, found).d;
    const len = Math.hypot(gb, gv) || 1;
    return [gb / len, gv / len];
  };

  /** the part of a grid cell where the distance is below `iso`, as a polygon; its edges that lie on the outline are marked */
  const cell = (d: Float32Array, i: number, j: number, iso: number): { pts: [number, number][]; cut: boolean[] } | null => {
    const at = (a: number, c: number): number => d[c * (nb + 1) + a] - iso;
    const corners: [number, number][] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
    const val = corners.map(([a, c]) => at(a, c));
    if (val.every((x) => x >= 0)) return null;
    const pts: [number, number][] = [];
    /** is this point on the outline? */
    const on: boolean[] = [];
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4;
      const [p, q] = [corners[k], corners[n]];
      if (val[k] < 0) {
        pts.push([B0 + p[0] * STEP, V0 + p[1] * STEP]);
        on.push(false);
      }
      if (val[k] < 0 !== val[n] < 0) {
        const t = val[k] / (val[k] - val[n]);
        pts.push([B0 + (p[0] + (q[0] - p[0]) * t) * STEP, V0 + (p[1] + (q[1] - p[1]) * t) * STEP]);
        on.push(true);
      }
    }
    return { pts, cut: pts.map((_, k) => on[k] && on[(k + 1) % pts.length]) };
  };

  /** what the wall is like at a point of the outline */
  interface Foot {
    b: number;
    v: number;
    n: [number, number];
    /** how far outwards the wall may reach before it meets the next one */
    reach: number;
    y: number;
    organ: Organ;
    wall: P3;
    rim: P3;
    /** under (or, on the upper floor, over) a way of the other layer */
    crossing: boolean;
  }
  const memo = new Map<string, Foot>();
  const foot = (b: number, v: number, layer: Layer): Foot => {
    const key = `${layer}:${b.toFixed(4)}:${v.toFixed(4)}`;
    let f = memo.get(key);
    if (f) return f;
    const n = slope(b, v, layer);
    const here = nearest(b - n[0] * 0.05, v - n[1] * 0.05, layer, found);
    const y = Math.max(0, here.y);
    const organ = here.organ;
    const [wallTone, rimTone] = [tone(here, 'wall'), tone(here, 'rim')];
    const across = nearest(b, v, layer === 0 ? 1 : 0, other);
    let crossing = across.d < (layer === 0 ? 0.33 : 0.17) && Math.abs(across.y - y) > 2;
    // a raised way that only stands beside this one is no tunnel: it has to lie over the room itself
    if (crossing && layer === 0 && nearest(b - n[0] * 0.4, v - n[1] * 0.4, 1, other).d > 0.36) crossing = false;
    let reach = 0.05;
    for (let s = 0.05; s <= 0.46; s += 0.05) {
      const pb = b + n[0] * s;
      const pv = v + n[1] * s;
      if (nearest(pb, pv, layer, found).d < s * 0.92 - 0.03) break;
      if (!crossing && nearest(pb, pv, layer === 0 ? 1 : 0, other).d < s && !(Math.abs(other.y - y) < 0.7)) break;
      reach = s;
    }
    f = { b, v, n, reach: crossing && layer === 1 ? Math.min(reach, 0.3) : reach, y, organ, wall: wallTone, rim: rimTone, crossing };
    memo.set(key, f);
    return f;
  };
  /** a piece of wall that runs into a tunnel is cut just where the tunnel begins, so that no gap or edge shows there */
  const halves = (p: Foot, q: Foot, layer: Layer): [Foot, Foot][] => {
    if (p.crossing === q.crossing) return [[p, q]];
    const at = (t: number): Foot => foot(p.b + (q.b - p.b) * t, p.v + (q.v - p.v) * t, layer);
    let [lo, hi] = [0, 1];
    while (hi - lo > 0.004) {
      const t = (lo + hi) / 2;
      if (at(t).crossing === p.crossing) lo = t;
      else hi = t;
    }
    // (both sides of the cut reach equally far out)
    const [a, z] = [at(lo), at(hi)];
    const reach = Math.min(a.reach, z.reach);
    return [[p, { ...a, reach }], [{ ...z, reach }, q]];
  };
  const wave = (b: number, v: number): number => Math.sin(b * 1.7 + Math.sin(v * 0.9)) * 0.5 + Math.sin(v * 2.1 + b * 0.6) * 0.5;

  /** the points of the wall over one foot, with their normals and colours */
  const wall = (f: Foot, shape: [number, number][], base: number | null): { p: P3; n: P3; c: P3 }[] => {
    const [lining0, rim] = [f.wall, f.rim];
    const w = wave(f.b, f.v);
    const line: [number, number][] = shape.map(([s, h]) => {
      let out = s;
      if (h > 0.2 && h < 1.5) {
        out += 0.04 * w;
        // the folds of the stomach's wall run along it
        if (f.organ === 'stomach' || f.organ === 'duodenum') out -= 0.1 * Math.max(0, Math.sin(h * 11 + w * 1.4));
      }
      return [Math.min(out, f.reach), h];
    });
    if (base !== null) {
      const s = line[line.length - 1][0];
      line.push([s + 0.01, 1.35], [s + 0.01, base - f.y]);
    }
    return line.map(([s, h], i) => {
      const a = line[Math.max(0, i - 1)];
      const c = line[Math.min(line.length - 1, i + 1)];
      const ds = c[0] - a[0];
      const dh = c[1] - a[1];
      const len = Math.hypot(ds, dh) || 1;
      const out = -dh / len;
      // darker towards the floor, and the cut rim is pale
      const t = shape === TUNNEL ? 0 : Math.min(1, Math.max(0, (h - 1.36) / 0.14));
      const k = 0.62 + 0.38 * Math.min(1, Math.max(0, h) / 0.9) + 0.05 * w;
      const colour = i >= shape.length ? mixed([0, 0, 0], lining0, i === shape.length ? 0.78 : 0.5) : mixed([lining0[0] * k, lining0[1] * k, lining0[2] * k], rim, t);
      return { p: world(f.b + f.n[0] * s, f.y + h, f.v + f.n[1] * s), n: [f.n[0] * out, ds / len, -f.n[1] * out] as P3, c: colour };
    });
  };
  const sheet = (p: Foot, q: Foot, s: number, y0: number, y1: number): void => {
    const [a, c] = [world(p.b + p.n[0] * s, 0, p.v + p.n[1] * s), world(q.b + q.n[0] * s, 0, q.v + q.n[1] * s)];
    const [ya, yc] = [p.y, q.y];
    sheets.push(a[0], y0 + ya, a[2], c[0], y0 + yc, c[2], c[0], y1 + yc, c[2], a[0], y0 + ya, a[2], c[0], y1 + yc, c[2], a[0], y1 + ya, a[2]);
  };

  /** does a cell next to this one belong to another organ than the heart? */
  const besideOther = (b: number, v: number, layer: Layer): boolean => {
    for (const x of [-STEP, 0, STEP])
      for (const z of [-STEP, 0, STEP]) {
        const at = nearest(b + x, v + z, layer, other);
        if (at.d < 0.3 && !isHeart(at.organ)) return true;
      }
    return false;
  };

  /** the floors end at the skin; at the round way out and in the flank they reach through its frame */
  const past = (layer: Layer, b: number, v: number): number => (layer === 0 && v < 50 ? (Math.abs(b) < 3 ? 0.1 : 0) : 0.35);
  for (const layer of [0, 1] as const) {
    const d = grid[layer];
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nb; i++) {
        const poly = cell(d, i, j, 0);
        if (!poly) continue;
        const { pts, cut } = poly;
        const mb = pts.reduce((s, p) => s + p[0], 0) / pts.length;
        const mv = pts.reduce((s, p) => s + p[1], 0) / pts.length;
        if (!underSkin(mb, 0.1, mv, past(layer, mb, mv))) continue;
        /* the floor */
        const mid = nearest(mb, mv, layer, found);
        const organ = mid.organ;
        const midY = mid.y;
        // The heart draws in when it beats, and would leave a gap where a vessel joins it: the last of its walls and
        // floor there stand still as well
        const seam = isHeart(organ) && besideOther(mb, mv, layer);
        const meshes = isHeart(organ) ? (seam ? [heart, flat] : [heart]) : [flat];
        const under = layer === 1 && midY < 0.03 && pts.every(([b, v]) => nearest(b, v, 0, other).d < 0.02);
        if (!under) {
          const place = pts.map(([b, v]) => {
            const y = Math.max(0, nearest(b, v, layer, found).y);
            // (the small intestine ends in the large one: the last of its floor takes the other's colour)
            const last = layer === 1 && y < 0.05 && nearest(b, v, 0, other).d < 0.05;
            const floor = tone(last ? other : found, 'floor');
            // darker beside the walls
            const folds = found.organ === 'stomach' ? 0.1 * Math.max(0, Math.sin(v * 7.5 + Math.sin(b * 1.3) * 1.6)) : 0;
            const k = 0.8 + 0.26 * Math.min(1, -found.d / 0.7) + 0.05 * wave(b, v) - folds;
            return { p: world(b, y + (layer === 0 ? 0.03 : 0.036), v), c: [floor[0] * k, floor[1] * k, floor[2] * k] as P3 };
          });
          for (let k = 1; k < pts.length - 1; k++) {
            for (const mesh of meshes) for (const q of [0, k, k + 1]) mesh.point(place[q].p, [0, 1, 0], place[q].c);
            if (layer === 1) sheets.push(...place[0].p, ...place[k].p, ...place[k + 1].p);
          }
        }
        /* the walls */
        for (let k = 0; k < pts.length; k++) {
          if (!cut[k]) continue;
          const [pb, pv] = pts[k];
          const [qb, qv] = pts[(k + 1) % pts.length];
          if (Math.hypot(pb - qb, pv - qv) < 1e-4) continue;
          const cb = (pb + qb) / 2;
          const cv = (pv + qv) / 2;
          if (!underSkin(cb, 0.6, cv, 0.1)) continue;
          // the front of the mouth has cheeks of its own (mouth.ts)
          if (layer === 0 && cv < BEHIND) continue;
          const [ob, ov] = slope(cb, cv, layer);
          if (joined(cb, cv, layer, midY, ob, ov)) continue;
          for (const [P, Q] of halves(foot(pb, pv, layer), foot(qb, qv, layer), layer)) {
            const crossing = P.crossing && Q.crossing;
            const shape = layer === 0 && crossing ? TUNNEL : SHAPE;
            // the aorta leaves the left ventricle under the stomach: its rails run on through the wall there
            const aorta = Math.abs(cb - AORTA.b) < AORTA.r && cv > AORTA.v - 0.4 && cv < AORTA.end;
            const base = layer === 0 ? null : crossing || aorta ? -1 : 0;
            const A = wall(P, shape, base === null ? null : base < 0 ? P.y - DECK : 0);
            const B = wall(Q, shape, base === null ? null : base < 0 ? Q.y - DECK : 0);
            const targets = isHeart(organ) ? (seam ? [heart, still] : [heart]) : [still];
            if (!(aorta && layer === 0)) for (const target of targets) for (let m = 0; m < A.length - 1; m++) target.quad([A[m].p, A[m + 1].p, B[m + 1].p, B[m].p], [A[m].n, A[m + 1].n, B[m + 1].n, B[m].n], [A[m].c, A[m + 1].c, B[m + 1].c, B[m].c]);
            sheet(P, Q, SHEET, -0.1, layer === 0 && crossing ? 2.7 : layer === 0 && cv < 52 ? MOUTH_HIGH : WALL_HIGH);
            // the raised base, seen and felt from the ground
            if (layer === 1 && !crossing) {
              const s = Math.min(P.reach, Q.reach);
              const [a, c] = [world(P.b + P.n[0] * s, 0, P.v + P.n[1] * s), world(Q.b + Q.n[0] * s, 0, Q.v + Q.n[1] * s)];
              sheets.push(...a, ...c, c[0], Q.y + OUTSIDE, c[2], ...a, c[0], Q.y + OUTSIDE, c[2], a[0], P.y + OUTSIDE, a[2]);
            }
            if (organ === 'intestine' || organ === 'duodenum') lining.push({ b: cb, v: cv, nb: -(P.n[0] + Q.n[0]) / 2, nv: -(P.n[1] + Q.n[1]) / 2, y: (P.y + Q.y) / 2, reach: Math.min(P.reach, Q.reach) });
          }
        }
      }
    }
  }

  /* the underside of the raised ways, over the two tunnels: out to their walls there, and inside the solid base beside them */
  const dark = rgb(FLESH, 0.55);
  const under = grid[1].map((d, k) => d + 0.28 * Math.min(1, Math.max(0, grid[0][k] / 0.2)));
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nb; i++) {
      const cb = B0 + (i + 0.5) * STEP;
      const cv = V0 + (j + 0.5) * STEP;
      const g = nearest(cb, cv, 0, found);
      if (g.d > 0.7) continue;
      const u = nearest(cb, cv, 1, other);
      if (u.d > 0.6 || u.y < 1.2 + Math.max(0, g.y)) continue;
      const poly = cell(under, i, j, 0.3);
      if (!poly) continue;
      const at = poly.pts.map(([b, v]) => world(b, nearest(b, v, 1, other).y - DECK, v));
      for (let k = 1; k < at.length - 1; k++) {
        for (const q of [0, k + 1, k]) flat.point(at[q], [0, -1, 0], dark);
        sheets.push(...at[0], ...at[k + 1], ...at[k]);
      }
    }

  /* the filling between the organs, up to the skin */
  const flesh = rgb(FLESH);
  const ROW = 0.34;
  /** is there filling here? It runs a little way under the rims, and right under the raised ways where they are high enough */
  const filled = (b: number, v: number): boolean => {
    if (!underSkin(b, FILL, v, -0.34) || nearest(b, v, 0, found).d < 0.24) return false;
    if (v < 48.6 && Math.abs(b) < cheekRim(v) - 0.12) return false;
    const u = nearest(b, v, 1, other);
    // (clear of the bulge of a wall that climbs past this height, and still under its rim)
    return u.d > 0.3 || (u.y > 1.75 && u.d > -0.7);
  };
  for (let v = 45.2; v < 99.6; v += ROW) {
    // runs along a row, each one strip
    let from: number | null = null;
    const strip = (to: number): void => {
      if (from === null) return;
      const c = [from, to, to, from].map((b, i) => {
        const k = 0.94 + 0.08 * wave(b, v + (i > 1 ? ROW : 0));
        return [flesh[0] * k, flesh[1] * k, flesh[2] * k] as P3;
      }) as [P3, P3, P3, P3];
      flat.quad([world(from, FILL, v), world(to, FILL, v), world(to, FILL, v + ROW), world(from, FILL, v + ROW)], [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]], c);
      from = null;
    };
    for (let b = -13; b <= 13.001; b += 0.1) {
      const inside = filled(b, v + ROW / 2);
      if (inside && from === null) from = b;
      else if (!inside) strip(b);
      else if (from !== null && b - from > 2.6) {
        strip(b);
        from = b;
      }
    }
    strip(13);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(sheets, 3));
  return { still, flat, heart, colliders: [g], lining };
}
