// The camp's ground: the star hill, the trodden paths, the patch round the loungers, and how high the ground is at any
// point. The lawn itself is drawn with the campus.
import * as THREE from 'three';
import { place } from '../../core/geo';
import { smooth, TAU } from '../../core/math';
import { tintAt } from '../campus/base/ground';
import { makeNoise, type Kit } from '../campus/base/kit';
import type { Batches, HallCtx } from '../hall';
import { HILL, LOOP, REST } from './layout';

/** the campus's own noise, so that the grass on the hill is tinted like the lawn it rises from */
export const noise = makeNoise(77);
const LAWN = { noise } as Kit;

/** Height of the ground in metres: zero but for the star hill. (The deck on the hill lies a little above it.) */
export function groundAt(x: number, z: number): number {
  const r = Math.hypot(x - HILL.x, z - HILL.z);
  return r >= HILL.foot ? 0 : (HILL.y - 0.1) * (1 - smooth(HILL.top, HILL.foot, r));
}

/** The grass of the hill, as a sheet that meets the lawn at its foot. */
function hillSheet(): THREE.BufferGeometry {
  const SEG = 56;
  const radii = [0, HILL.top - 0.4, HILL.top + 0.5, HILL.top + 1.2, HILL.top + 2, HILL.top + 2.8, HILL.top + 3.6, HILL.top + 4.4, HILL.foot - 0.35, HILL.foot + 0.1, HILL.foot + 0.5];
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const c = new THREE.Color();
  radii.forEach((r, j) => {
    for (let i = 0; i <= SEG; i++) {
      const a = (i / SEG) * TAU;
      const x = HILL.x + Math.cos(a) * r;
      const z = HILL.z + Math.sin(a) * r;
      const y = j === radii.length - 1 ? -0.05 : groundAt(x, z) + 0.008;
      pos.push(x, y, z);
      uv.push(x / 5, z / 5);
      tintAt(LAWN, x, z, c);
      col.push(c.r, c.g, c.b);
    }
  });
  for (let j = 0; j < radii.length - 1; j++)
    for (let i = 0; i < SEG; i++) {
      const a = j * (SEG + 1) + i;
      const b = a + SEG + 1;
      if (j > 0) idx.push(a, a + 1, b);
      idx.push(a + 1, b + 1, b);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** trodden earth */
const EARTH = 0x9c8260;

/** A strip of trodden earth along a line of points, with a ragged edge, lying on the ground. `lift` keeps strips that cross apart. */
function track(b: Batches, points: [number, number][], width: number, lift: number, closed = false): void {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), closed, 'catmullrom', 0.5);
  const n = Math.max(4, Math.round(curve.getLength() / 0.8));
  const pos: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    curve.getPointAt((i / n) % (closed ? 1 : 1.0001), p);
    curve.getTangentAt((i / n) % (closed ? 1 : 1.0001), t);
    for (const s of [-1, 0, 1]) {
      const w = s * (width / 2) * (0.86 + noise(p.x * 0.5 + s * 7, p.z * 0.5, 2) * 0.3);
      const x = p.x - t.z * w;
      const z = p.z + t.x * w;
      pos.push(x, groundAt(x, z) + lift, z);
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 2; j++) {
      const a = i * 3 + j;
      idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  b.stone.add(g, EARTH, 'box', earth);
}
const earth = (v: THREE.Vector3, c: THREE.Color): void => {
  c.multiplyScalar(0.78 + noise(v.x * 0.6, v.z * 0.6, 2) * 0.42);
};

/** a flat round patch with a ragged edge */
function patch(b: Batches, x: number, z: number, r: number, lift: number): void {
  const SEG = 40;
  const rings = [0, 0.25, 0.6, 1];
  const pos: number[] = [];
  const idx: number[] = [];
  for (const [j, k] of rings.entries())
    for (let i = 0; i <= SEG; i++) {
      const a = ((i % SEG) / SEG) * TAU;
      const rr = k * r * (j === 3 ? 0.93 + noise(Math.cos(a) * 2.4 + x, Math.sin(a) * 2.4 + z, 2) * 0.14 : 1);
      pos.push(x + Math.cos(a) * rr, lift, z + Math.sin(a) * rr);
    }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < SEG; i++) {
      const a = j * (SEG + 1) + i;
      const c = a + SEG + 1;
      if (j > 0) idx.push(a, a + 1, c);
      idx.push(a + 1, c + 1, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  b.stone.add(g, EARTH, 'box', earth);
}

/** the paths as lines on the map; the grass keeps off them */
const PATHS: { points: [number, number][]; width: number }[] = [
  { points: [[69, 81.25], [69, 82.5], [69.2, 86], [68.8, 90], [69, 94]], width: 3.0 },
  // to the singing place and the tents
  { points: [[64.6, 100.4], [60.6, 102.9], [56.5, 103.3], [52, 102.6], [48.6, 98.5], [48.2, 93], [51.5, 88.8]], width: 1.8 },
  { points: [[64.2, 96.2], [58, 93.5], [53.4, 93.2], [48.6, 93.6]], width: 1.6 },
  // in from the beach walk, past the last tent
  { points: [[39.4, 113.1], [43.5, 113.1], [47.6, 112.7], [50.5, 110.6], [51.6, 107.4], [52.4, 104.8], [54, 103.6]], width: 1.8 },
  // to the picnic table
  { points: [[69.6, 102.6], [70.6, 105.4], [70.4, 108]], width: 1.7 },
  // to the star hill, and up its west side to the deck
  { points: [[73.8, 98.2], [79, 99.8], [83.0, 100.8], [85.3, 101]], width: 2.0 },
  { points: [[86.2, 101], [88, 101], [90, 101.1], [92.2, 101]], width: 1.7 },
];

/** How far a point is from the nearest path or trodden patch (0 or less on one). */
export function offPath(x: number, z: number): number {
  let best = Math.abs(Math.hypot(x - HILL.x, z - HILL.z) - LOOP.r) - LOOP.width / 2;
  best = Math.min(best, Math.hypot(x - REST.x, z - REST.z) - REST.circle, Math.hypot(x - 56, z - 103.6) - 2.6);
  for (const { points, width } of PATHS)
    for (let i = 0; i < points.length - 1; i++) {
      const [ax, az] = points[i];
      const [bx, bz] = points[i + 1];
      const k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
      best = Math.min(best, Math.hypot(x - ax - k * (bx - ax), z - az - k * (bz - az)) - width / 2);
    }
  return best;
}

export function buildLand(h: HallCtx, b: Batches, colliders: THREE.BufferGeometry[]): THREE.Mesh {
  /* ---- the hill and the deck on it ---- */
  const sheet = hillSheet();
  const hill = new THREE.Mesh(sheet, h.mats.terrain);
  hill.name = 'camp-hill';
  hill.receiveShadow = true;
  colliders.push(sheet.toNonIndexed());
  const DECK = HILL.top - 0.15;
  const board = 0.29;
  for (let i = -14; i <= 14; i++) {
    const z = i * board;
    const half = Math.sqrt(Math.max(0, DECK * DECK - z * z));
    if (half < 0.3) continue;
    const k = 0.86 + noise(i * 3.7, 2.2, 1) * 0.28;
    b.timber.box(half * 2, 0.05, board - 0.012, HILL.x, HILL.y - 0.025, HILL.z + z, new THREE.Color(0x9c7a55).multiplyScalar(k));
  }
  const rim = new THREE.CylinderGeometry(DECK - 0.02, DECK - 0.02, 0.2, 40, 1, true);
  b.timber.add(place(rim, HILL.x, HILL.y - 0.13, HILL.z), 0x5f4a35);
  colliders.push(place(new THREE.CylinderGeometry(DECK, DECK, 0.3, 24), HILL.x, HILL.y - 0.15, HILL.z));

  /* ---- paths ---- */
  const [main, south, west, beach, table, east, up] = PATHS;
  track(b, main.points, main.width, 0.016);
  track(b, beach.points, beach.width, 0.022);
  track(b, table.points, table.width, 0.016);
  track(b, south.points, south.width, 0.016);
  track(b, west.points, west.width, 0.022);
  track(b, east.points, east.width, 0.016);
  track(b, Array.from({ length: 28 }, (_, i): [number, number] => [HILL.x + Math.cos((i / 28) * TAU) * LOOP.r, HILL.z + Math.sin((i / 28) * TAU) * LOOP.r]), LOOP.width, 0.022, true);
  track(b, up.points, up.width, 0.03);
  patch(b, REST.x, REST.z, REST.circle, 0.028);
  patch(b, 56, 103.6, 2.6, 0.028);

  return hill;
}
