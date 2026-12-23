// How an animal's body is made: a smooth skin over rings from the nose to the tail, and fins that are thin wings with
// a lens-shaped section. All of one animal becomes one geometry with one painted picture for its skin:
//   the upper three quarters of the picture are the flank unrolled, nose at the left, back at the top, belly at the
//   bottom (the two sides of the body share it); the lowest quarter holds four cells for the fins, root at the top.
// Space: the nose points to +z, up is +y, and an animal is one metre long unless its maker says otherwise.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp } from '../../core/math';

/** [how far down the body from the nose (0..1), value] */
export type Key = [number, number];

/** A smooth curve through the keys that never swings past them (monotone cubic). */
export function curve(keys: Key[]): (t: number) => number {
  const n = keys.length;
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]));
  const m = keys.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) m[i] = m[i + 1] = 0;
    else {
      const [a, b] = [m[i] / d[i], m[i + 1] / d[i]];
      const s = a * a + b * b;
      if (s > 9) {
        const k = 3 / Math.sqrt(s);
        m[i] = k * a * d[i];
        m[i + 1] = k * b * d[i];
      }
    }
  }
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0;
    while (t > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0];
    const u = (t - keys[i][0]) / h;
    const u2 = u * u;
    const u3 = u2 * u;
    return keys[i][1] * (2 * u3 - 3 * u2 + 1) + m[i] * h * (u3 - 2 * u2 + u) + keys[i + 1][1] * (3 * u2 - 2 * u3) + m[i + 1] * h * (u3 - u2);
  };
}

/** share of the picture, from the top, that is the flank */
export const FLANK = 0.75;

function build(pos: number[], uv: number[], idx: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export interface BodySpec {
  length?: number;
  /** height of the back and of the belly, and half the width, in body lengths */
  top: Key[];
  bottom: Key[];
  half: Key[];
  /** how square the section is: 2 is round, more is boxier */
  square?: Key[] | number;
  rings?: number;
  sides?: number;
  /** move each ring sideways and up (a curved spine), in body lengths */
  spine?: (t: number) => [number, number];
  /** where the skin ends, as a share of the length; a tail fin takes over from there */
  end?: number;
}

/** The skin of the body. The nose is at z = +length / 2. */
export function body(o: BodySpec): THREE.BufferGeometry {
  const L = o.length ?? 1;
  const N = o.rings ?? 18;
  const M = o.sides ?? 12;
  const end = o.end ?? 1;
  const [top, bottom, half] = [curve(o.top), curve(o.bottom), curve(o.half)];
  const sq = typeof o.square === 'object' ? curve(o.square) : () => (o.square as number) ?? 2;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    // rings closer together at the head, where the shape changes fastest
    const t = Math.pow(i / N, 1.35) * end;
    const [a, b, w, e] = [top(t), bottom(t), half(t), 2 / sq(t)];
    const [sx, sy] = o.spine?.(t) ?? [0, 0];
    for (let j = 0; j < M; j++) {
      const f = -Math.PI / 2 + (j / M) * Math.PI * 2;
      const [c, s] = [Math.cos(f), Math.sin(f)];
      pos.push((w * Math.sign(c) * Math.pow(Math.abs(c) + 1e-9, e) + sx) * L, ((a + b) / 2 + ((a - b) / 2) * Math.sign(s) * Math.pow(Math.abs(s) + 1e-9, e) + sy) * L, (0.5 - t) * L);
      const up = j / M <= 0.5 ? (j / M) * 2 : 2 - (j / M) * 2;
      uv.push(t, 1 - FLANK + FLANK * up);
    }
    if (i === N) continue;
    for (let j = 0; j < M; j++) {
      const [p, q, r, s] = [i * M + j, i * M + ((j + 1) % M), (i + 1) * M + j, (i + 1) * M + ((j + 1) % M)];
      idx.push(p, r, q, q, r, s);
    }
  }
  // close the nose with a point
  const nose = pos.length / 3;
  const [n0, n1] = [top(0), bottom(0)];
  const [sx, sy] = o.spine?.(0) ?? [0, 0];
  pos.push(sx * L, ((n0 + n1) / 2 + sy) * L, 0.5 * L + 0.002 * L);
  uv.push(0, 1 - FLANK / 2);
  for (let j = 0; j < M; j++) idx.push(nose, j, (j + 1) % M);
  // …and the tail
  const [ex, ey] = o.spine?.(end) ?? [0, 0];
  pos.push(ex * L, ((top(end) + bottom(end)) / 2 + ey) * L, (0.5 - end - 0.004) * L);
  uv.push(end, 1 - FLANK / 2);
  for (let j = 0; j < M; j++) idx.push(nose + 1, N * M + ((j + 1) % M), N * M + j);
  return build(pos, uv, idx);
}

export interface FinSpec {
  /** where the front of the fin's root joins the body */
  at: [number, number, number];
  /** the way the fin points away from the body, and the way its chord runs (towards the tail) */
  out: [number, number, number];
  back: [number, number, number];
  /** from root to tip: [distance out, front edge, back edge, thickness, bow], in metres; front and back are measured along `back`, bow at right angles to the fin */
  sections: [number, number, number, number, number?][];
  /** which of the picture's four fin cells it wears (0..3) */
  cell: number;
  /** …and which one its underside wears, if that looks different */
  under?: number;
  /** points across the chord on each face */
  chord?: number;
}

/** A fin, or both of a pair when `pair` is set (mirrored across x). */
export function fin(o: FinSpec, pair = false): THREE.BufferGeometry {
  const n = o.chord ?? 3;
  const out = new THREE.Vector3(...o.out).normalize();
  const back = new THREE.Vector3(...o.back).normalize();
  const flat = new THREE.Vector3().crossVectors(out, back).normalize();
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const ring = 2 * n;
  // a tail fin runs from its lower tip (below zero) to its upper one: each half has its own root and tip
  const far = o.sections[o.sections.length - 1][0];
  const near = o.sections[0][0];
  o.sections.forEach(([s, lead, trail, thick, bow = 0], i) => {
    for (let j = 0; j < ring; j++) {
      // along the top from front to back, then underneath from back to front
      const c = j < n ? j / (n - 1) : (ring - 1 - j) / (n - 1);
      const h = (j < n ? 1 : -1) * thick * 0.5 * Math.min(1, 3.2 * Math.sqrt(c) * (1 - c) + 0.02) + bow;
      const k = lead + (trail - lead) * c;
      const p = new THREE.Vector3(...o.at).addScaledVector(out, s).addScaledVector(back, k).addScaledVector(flat, h);
      pos.push(p.x, p.y, p.z);
      uv.push(((j < n ? o.cell : (o.under ?? o.cell)) + 0.04 + 0.92 * c) / 4, (1 - FLANK) * (0.97 - 0.94 * clamp(s < 0 ? s / near : s / far, 0, 1)));
    }
    if (i === o.sections.length - 1) return;
    for (let j = 0; j < ring; j++) {
      const [p, q, r, t] = [i * ring + j, i * ring + ((j + 1) % ring), (i + 1) * ring + j, (i + 1) * ring + ((j + 1) % ring)];
      idx.push(p, r, q, q, r, t);
    }
  });
  // the tip
  const last = (o.sections.length - 1) * ring;
  for (let j = 1; j < ring - 1; j++) idx.push(last, last + j + 1, last + j);
  const g = build(pos, uv, idx);
  if (!pair) return g;
  const m = g.clone();
  const p = m.attributes.position;
  const v = m.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    p.setX(i, -p.getX(i));
    v.setX(i, -v.getX(i));
  }
  const ix = m.index!;
  for (let i = 0; i < ix.count; i += 3) {
    const a = ix.getX(i);
    ix.setX(i, ix.getX(i + 1));
    ix.setX(i + 1, a);
  }
  return merged([g, m]);
}

/** A tube along points in space, with a radius at each: for eels, a seahorse, tentacles. `v` runs round the tube. */
export function tube(points: [number, number, number][], radius: (t: number) => number, sides: number, uvAt: (t: number, round: number) => [number, number] = (t, r) => [t, 1 - FLANK + FLANK * r], flatten = 1): THREE.BufferGeometry {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const N = Math.max(4, (points.length - 1) * 4);
  const frames = c.computeFrenetFrames(N, false);
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const p = c.getPoint(t);
    const r = radius(t);
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const q = p.clone().addScaledVector(frames.normals[i], Math.cos(a) * r).addScaledVector(frames.binormals[i], Math.sin(a) * r * flatten);
      pos.push(q.x, q.y, q.z);
      const round = j / sides <= 0.5 ? (j / sides) * 2 : 2 - (j / sides) * 2;
      uv.push(...uvAt(t, round));
    }
    if (i === N) continue;
    for (let j = 0; j < sides; j++) {
      const [a, b, d, e] = [i * sides + j, i * sides + ((j + 1) % sides), (i + 1) * sides + j, (i + 1) * sides + ((j + 1) % sides)];
      idx.push(a, b, d, b, e, d);
    }
  }
  const g = build(pos, uv, idx);
  // whichever way the frames came out, the skin faces outwards
  const n = g.attributes.normal;
  const p0 = c.getPoint(0.5);
  const mid = Math.floor(N / 2) * sides;
  const o = new THREE.Vector3().fromBufferAttribute(g.attributes.position, mid).sub(p0);
  if (o.dot(new THREE.Vector3().fromBufferAttribute(n, mid)) < 0) {
    const ix = g.index!;
    for (let i = 0; i < ix.count; i += 3) {
      const a = ix.getX(i);
      ix.setX(i, ix.getX(i + 1));
      ix.setX(i + 1, a);
    }
    g.computeVertexNormals();
  }
  return g;
}

/** An eye: a flattened ball on each side of the head. Its colour comes from the picture's fourth fin cell. */
export function eyes(x: number, y: number, z: number, r: number, detail = 6): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const g = new THREE.SphereGeometry(r, detail + 2, detail);
    g.rotateZ(-s * Math.PI / 2);
    g.scale(0.55, 1, 1);
    // the pole faces outwards: rings of the ball become the pupil, the iris and the rim
    const uv = g.attributes.uv;
    const u: number[] = [];
    for (let i = 0; i < uv.count; i++) u.push((3.06 + 0.88 * (1 - uv.getY(i))) / 4, (1 - FLANK) * 0.5);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    g.translate(s * x, y, z);
    parts.push(g);
  }
  return merged(parts);
}

/** Move the whole of a piece's skin into one of the fin cells (a turtle's head, say). */
export function into(g: THREE.BufferGeometry, cell: number): THREE.BufferGeometry {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (cell + 0.04 + 0.92 * uv.getX(i)) / 4, (1 - FLANK) * (0.04 + (0.92 * (uv.getY(i) - (1 - FLANK))) / FLANK));
  return g;
}

/** Merge pieces that all have position, normal and uv. */
export function merged(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const list = parts.map((g) => {
    const h = g.index ? g : g;
    for (const key of Object.keys(h.attributes)) if (!['position', 'normal', 'uv'].includes(key)) h.deleteAttribute(key);
    return h;
  });
  const anyLoose = list.some((g) => !g.index);
  const out = mergeGeometries(anyLoose ? list.map((g) => (g.index ? g.toNonIndexed() : g)) : list, false);
  if (!out) throw new Error('merged: the pieces do not match');
  return out;
}

/* ---------------------------------------------------------------- the painted skin */

export interface Skin {
  c: CanvasRenderingContext2D;
  w: number;
  /** height of the flank's part of the picture */
  h: number;
  /** a fin cell: left, top, width, height */
  cell(i: number): [number, number, number, number];
}

/** Paint a skin. `eye`: colours of the pupil and of the ring round it. */
export function skin(w: number, h: number, draw: (s: Skin) => void, eye: [string, string] = ['#0b0d10', '#cfc9b4']): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d')!;
  const flank = h * FLANK;
  const cell = (i: number): [number, number, number, number] => [(w * i) / 4, flank, w / 4, h - flank];
  draw({ c, w, h: flank, cell });
  // the eye's strip across the fourth cell, from the pupil out
  const [x, y, cw, ch] = cell(3);
  c.fillStyle = eye[1];
  c.fillRect(x, y, cw, ch);
  c.fillStyle = eye[0];
  c.fillRect(x, y, cw * 0.36, ch);
  c.fillRect(x + cw * 0.56, y, cw * 0.44, ch);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Fill the flank from back to belly with colours at given heights (0 = back, 1 = belly). */
export function shade(s: Skin, stops: [number, string][]): void {
  const g = s.c.createLinearGradient(0, 0, 0, s.h);
  for (const [p, col] of stops) g.addColorStop(p, col);
  s.c.fillStyle = g;
  s.c.fillRect(0, 0, s.w, s.h);
}

/** Fill a fin cell from root to tip. */
export function fillCell(s: Skin, i: number, stops: [number, string][]): void {
  const [x, y, w, h] = s.cell(i);
  const g = s.c.createLinearGradient(0, y, 0, y + h);
  for (const [p, col] of stops) g.addColorStop(p, col);
  s.c.fillStyle = g;
  s.c.fillRect(x, y, w, h);
}

/** Fine lines from root to tip: the rays of a bony fish's fin. */
export function rays(s: Skin, i: number, colour: string, count = 14): void {
  const [x, y, w, h] = s.cell(i);
  s.c.strokeStyle = colour;
  s.c.lineWidth = 1;
  for (let k = 1; k < count; k++) {
    s.c.beginPath();
    s.c.moveTo(x + (w * k) / count, y);
    s.c.lineTo(x + (w * k) / count, y + h);
    s.c.stroke();
  }
}
