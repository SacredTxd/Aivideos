// Everything that grows: hedges, drifts of low flowers, rain trees, palms, small flowering trees, planters, flower beds,
// the lawn's grass tufts and the far tree line.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../../core/geo';
import { TAU, clamp, smooth } from '../../../core/math';
import { LAYOUT } from '../layout';
import { QUAY_X, onHallGround, tintAt } from './ground';
import { scaleUV, type Batch, type Kit } from './kit';

const L = LAYOUT;
const B = L.bounds;
const UP = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();

const inRect = (r: { minX: number; maxX: number; minZ: number; maxZ: number }, x: number, z: number, pad = 0) => x > r.minX - pad && x < r.maxX + pad && z > r.minZ - pad && z < r.maxZ + pad;

/* ------------------------------------------------------------------ hedge */

/** A clipped hedge between two points. `plain` is for long runs seen from a distance: fewer, larger faces. */
export function hedge(k: Kit, x0: number, z0: number, x1: number, z1: number, h = 1.38, w = 1.0, collide = false, plain = false): void {
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const len = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
  run(k, k.leaf, x0, z0, x1, z1, h, w, plain);
  if (k.leafLow) run(k, k.leafLow, x0, z0, x1, z1, h, w, true);
  if (collide) k.colliders.push(boxCollider((x0 + x1) / 2, 1, (z0 + z1) / 2, alongX ? len : w, 2, alongX ? w : len));
}

function run(k: Kit, to: Batch, x0: number, z0: number, x1: number, z1: number, h: number, w: number, plain: boolean): void {
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const len = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
  const g = plain ? new THREE.BoxGeometry(len, h, w, Math.max(2, Math.round(len / 2.4)), 2, 1) : new THREE.BoxGeometry(len, h, w, Math.max(2, Math.round(len / 1.1)), 3, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = p.getY(i) / h + 0.5;
    const u = p.getZ(i) / (w / 2);
    let y = p.getY(i);
    let z = p.getZ(i);
    // round the shoulders, then roughen the clipped faces a little
    if (v > 0.99) {
      z *= 0.72;
      y -= Math.abs(u) * 0.04;
    }
    const n = k.noise(p.getX(i) * 1.7 + x0, (y + z) * 1.9 + z0, 2) - 0.5;
    p.setXYZ(i, p.getX(i), y + n * 0.07 * v, z + n * 0.08);
  }
  g.computeVertexNormals();
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  place(g, cx, h / 2, cz, 0, alongX ? 0 : Math.PI / 2, 0);
  to.add(g, 0xffffff, 'box', (v, c) => {
    const t = 0.78 + k.noise(v.x * 0.35, v.z * 0.35, 2) * 0.4;
    c.setRGB(t * 0.92, t, t * 0.86).multiplyScalar(0.55 + 0.45 * smooth(0, 0.9, v.y));
  });
}

/**
 * A drift of low flowers and leaves along a line, ankle high. It shows where one part of the grounds ends and the next begins,
 * and nothing stops at it: the student walks straight through.
 */
export function drift(k: Kit, x0: number, z0: number, x1: number, z1: number, w = 0.9): void {
  const R = k.rnd;
  const len = Math.hypot(x1 - x0, z1 - z0);
  const [ux, uz] = [(x1 - x0) / len, (z1 - z0) / len];
  for (let at = 0.2; at < len - 0.1; at += 0.4) {
    // (thicker in some places than in others, with a gap here and there)
    const thick = k.noise((x0 + ux * at) * 0.18 + 31, (z0 + uz * at) * 0.18 + 7, 2);
    const n = Math.floor(thick * 5.4 + R() * 0.8 - 0.6);
    for (let j = 0; j < n; j++) {
      const off = (R() - 0.5) * w * (0.6 + thick);
      const x = x0 + ux * (at + R() * 0.4) - uz * off;
      const z = z0 + uz * (at + R() * 0.4) + ux * off;
      if (R() < 0.45) {
        const sc = 0.3 + R() * 0.22;
        const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0.1 + R() * 0.08, z), _q.setFromEuler(_e.set(R() * TAU, R() * TAU, R() * TAU)), _s.set(sc, sc, sc));
        const t = 0.8 + R() * 0.4;
        k.cards.push({ m, c: new THREE.Color(t * 0.95, t, t * 0.8), n: new THREE.Vector3((R() - 0.5) * 0.6, 1, (R() - 0.5) * 0.6).normalize() });
      } else flower(k, x, 0.16 + R() * 0.14, z, 0.13, BLOSSOM[Math.floor(clamp(k.noise(x * 0.12, z * 0.12 + 5, 2) * 5.2 - 0.6, 0, 3.99))]);
    }
  }
}

/** Drifts along the campus's sides, open where the paths run on. */
function borders(k: Kit): void {
  const e = 0.6; // just off the campus's own ground
  for (const s of [-1, 1]) {
    const x = s * (B.maxX + e);
    drift(k, x, B.minZ + 1, x, L.promenade.minZ - 1.2);
    drift(k, x, L.promenade.maxZ + 1.2, x, s < 0 ? B.maxZ : L.southWalk.minZ - 0.8);
    drift(k, s * (L.mainPath.maxX + 1.4), B.maxZ + e, s * (B.maxX - 0.5), B.maxZ + e);
  }
}

/* ------------------------------------------------------------------ trees */

/** A tapered limb from a to b. */
function limb(k: Kit, a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, colour: THREE.ColorRepresentation, sides = 7): void {
  const d = b.clone().sub(a);
  const len = d.length();
  const g = scaleUV(new THREE.CylinderGeometry(r1, r0, len, sides, 1, true), 2, len / 1.6);
  g.applyQuaternion(_q.setFromUnitVectors(UP, d.normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  k.bark.add(g, colour, 'keep');
}

/** A lumpy solid mass of leaves, darker underneath. */
function blob(k: Kit, x: number, y: number, z: number, rx: number, ry: number, rz: number, detail: number, tone: number): void {
  leafBall(k, k.leaf, x, y, z, rx, ry, rz, [6, 10, 14][detail], [4, 7, 9][detail], tone);
  if (k.leafLow) leafBall(k, k.leafLow, x, y, z, rx, ry, rz, [5, 7, 9][detail], [3, 5, 6][detail], tone);
}

function leafBall(k: Kit, to: Batch, x: number, y: number, z: number, rx: number, ry: number, rz: number, round: number, up: number, tone: number): void {
  const g = new THREE.SphereGeometry(1, round, up);
  const p = g.attributes.position;
  const nr = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    _p.fromBufferAttribute(p, i);
    // lumps come from the direction alone, so the seam and the poles stay closed
    const n = 0.8 + k.noise(_p.x * 1.7 + x * 0.37 + 20, _p.y * 1.7 + _p.z * 1.9 + z * 0.37 + 20, 2) * 0.4;
    p.setXYZ(i, _p.x * n * rx, _p.y * n * ry, _p.z * n * rz);
    _p.set(_p.x / rx, _p.y / ry, _p.z / rz).normalize();
    nr.setXYZ(i, _p.x, _p.y, _p.z);
  }
  g.translate(x, y, z);
  to.add(g, 0xffffff, 'box', (v, c) => {
    const up = smooth(-0.9, 0.7, (v.y - y) / ry);
    c.setRGB(tone * 0.9, tone, tone * 0.8).multiplyScalar(0.42 + 0.58 * up);
  });
}

/** Leaf cards over the surface of an ellipsoid, lit as one rounded mass. */
function cardsOn(k: Kit, x: number, y: number, z: number, rx: number, ry: number, rz: number, count: number, size: number, tone: number): void {
  const R = k.rnd;
  for (let i = 0; i < count; i++) {
    const a = R() * TAU;
    const cy = 1 - R() * 1.45; // mostly the top and sides
    const sr = Math.sqrt(Math.max(0, 1 - cy * cy));
    const dir = new THREE.Vector3(Math.cos(a) * sr, cy, Math.sin(a) * sr);
    const f = 0.9 + R() * 0.2;
    const s = size * (0.75 + R() * 0.6);
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x + dir.x * rx * f, y + dir.y * ry * f, z + dir.z * rz * f),
      _q.setFromEuler(_e.set(R() * TAU, R() * TAU, R() * TAU)),
      _s.set(s, s, s),
    );
    const shade = (0.6 + 0.4 * smooth(-0.6, 0.8, cy)) * (0.85 + R() * 0.3) * tone;
    k.cards.push({ m, c: new THREE.Color(shade * (0.95 + R() * 0.2), shade, shade * (0.8 + R() * 0.15)), n: dir.clone().multiplyScalar(0.75).add(UP).normalize() });
  }
}

function rainTree(k: Kit, x: number, z: number, s: number, far = false): void {
  const R = k.rnd;
  const y0 = k.heightAt(x, z);
  const BARK = new THREE.Color(0xa0958a).multiplyScalar(0.9 + R() * 0.2);
  const lean = new THREE.Vector3((R() - 0.5) * 0.5, 0, (R() - 0.5) * 0.5);
  const fork = new THREE.Vector3(x + lean.x, y0 + 4.3 * s, z + lean.z);
  limb(k, new THREE.Vector3(x, y0 - 0.2, z), new THREE.Vector3(x, y0 + 0.7 * s, z), 0.78 * s, 0.46 * s, BARK, 10);
  limb(k, new THREE.Vector3(x, y0 + 0.6 * s, z), fork, 0.46 * s, 0.34 * s, BARK, 10);
  const spread = 6.4 * s;
  const n = far ? 3 : 5;
  const a0 = R() * TAU;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * TAU + (R() - 0.5) * 0.5;
    const mid = new THREE.Vector3(fork.x + Math.cos(a) * spread * 0.36, y0 + (6.2 + R() * 0.5) * s, fork.z + Math.sin(a) * spread * 0.36);
    limb(k, fork, mid, 0.24 * s, 0.13 * s, BARK);
    if (far) continue;
    for (const da of [-0.45, 0.4]) {
      const tip = new THREE.Vector3(fork.x + Math.cos(a + da) * spread * 0.74, y0 + (7.5 + R() * 0.5) * s, fork.z + Math.sin(a + da) * spread * 0.74);
      limb(k, mid, tip, 0.13 * s, 0.05 * s, BARK, 5);
    }
  }
  // a wide, flat umbrella of leaves
  const tone = 0.86 + R() * 0.22;
  const cy = y0 + 8.3 * s;
  blob(k, fork.x, cy, fork.z, spread * 0.6, 1.9 * s, spread * 0.6, far ? 0 : 2, tone);
  const lobes = far ? 4 : 6;
  for (let i = 0; i < lobes; i++) {
    const a = a0 + (i / lobes) * TAU + R() * 0.4;
    const r = spread * (0.55 + R() * 0.08);
    const bx = fork.x + Math.cos(a) * r;
    const bz = fork.z + Math.sin(a) * r;
    const br = spread * (0.42 + R() * 0.08);
    blob(k, bx, cy - (0.5 + R() * 0.3) * s, bz, br, 1.5 * s, br, far ? 0 : 2, tone);
    if (!far) cardsOn(k, bx, cy - 0.6 * s, bz, br * 1.03, 1.6 * s, br * 1.03, 64, 1.7 * s, tone);
  }
  if (!far) cardsOn(k, fork.x, cy, fork.z, spread * 0.62, 2.0 * s, spread * 0.62, 80, 1.8 * s, tone);
  if (!far) k.colliders.push(cylinderCollider(x, z, 0.5 * s, 3.5));
}

const BLOSSOM = [0xf3a9c6, 0xfbe9ef, 0xf6d36a, 0xe58fb4];

export function flowerTree(k: Kit, x: number, z: number, y0: number, s: number, blossom: number, collide = true): void {
  const R = k.rnd;
  const BARK = 0x8d8378;
  const fork = new THREE.Vector3(x + (R() - 0.5) * 0.3, y0 + 1.8 * s, z + (R() - 0.5) * 0.3);
  limb(k, new THREE.Vector3(x, y0 - 0.1, z), fork, 0.15 * s, 0.1 * s, BARK, 7);
  const tone = 0.9 + R() * 0.2;
  const a0 = R() * TAU;
  const col = new THREE.Color(blossom);
  for (let i = 0; i < 3; i++) {
    const a = a0 + (i / 3) * TAU + (R() - 0.5) * 0.5;
    const c = new THREE.Vector3(fork.x + Math.cos(a) * 0.95 * s, y0 + (3.05 + R() * 0.5) * s, fork.z + Math.sin(a) * 0.95 * s);
    limb(k, fork, c, 0.085 * s, 0.03 * s, BARK, 5);
    const r = (1.05 + R() * 0.25) * s;
    blob(k, c.x, c.y, c.z, r, r * 0.78, r, 1, tone);
    cardsOn(k, c.x, c.y, c.z, r * 1.04, r * 0.84, r * 1.04, 34, 0.95 * s, tone * 1.08);
    // blossom sits on the outside of the crown
    for (let j = 0; j < 46; j++) {
      const b = R() * TAU;
      const cy = 1 - R() * 1.3;
      const sr = Math.sqrt(Math.max(0, 1 - cy * cy));
      const dir = _p.set(Math.cos(b) * sr, cy, Math.sin(b) * sr);
      const sz = (0.26 + R() * 0.2) * s;
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(c.x + dir.x * r * 1.1, c.y + dir.y * r * 0.9, c.z + dir.z * r * 1.1),
        _q.setFromEuler(_e.set(-Math.PI / 2 + (R() - 0.5) * 1.6, R() * TAU, 0, 'YXZ')),
        _s.set(sz, sz, sz),
      );
      k.flowers.push({ m, c: col.clone().multiplyScalar(0.85 + R() * 0.3) });
    }
  }
  if (collide) k.colliders.push(cylinderCollider(x, z, 0.22, 2.5));
}

/** lean: the way the trunk curves (radians, 0 = east); omit for a random lean. size scales the fronds. */
export function palm(k: Kit, x: number, z: number, h: number, collide = true, leanTo?: number, size = 1): void {
  const R = k.rnd;
  const y0 = k.heightAt(x, z);
  const lean = leanTo ?? R() * TAU;
  const bend = leanTo === undefined ? 0.5 + R() * 0.7 : 1.0 + R() * 0.3;
  const at = (t: number) => new THREE.Vector3(x + Math.cos(lean) * bend * t * t, y0 + h * t, z + Math.sin(lean) * bend * t * t);
  const SEG = collide ? 8 : 3;
  for (let i = 0; i < SEG; i++) {
    const t0 = i / SEG;
    const t1 = (i + 1) / SEG;
    const r0 = 0.2 - t0 * 0.055 + (i === 0 ? 0.1 : 0);
    limb(k, at(t0), at(t1), r0, 0.2 - t1 * 0.055, i % 2 ? 0xe6dccb : 0xd3c8b6, collide ? 8 : 5);
  }
  const top = at(1);
  // green crown shaft, then the fronds
  limb(k, top.clone().setY(top.y - 0.05), top.clone().setY(top.y + 0.9), 0.15, 0.1, 0x7fae5a, 8);
  top.y += 0.75;
  const n = 15;
  for (let i = 0; i < n; i++) {
    const az = (i / n) * TAU * 2.4 + R() * 0.3;
    const tilt = 0.35 + (i / n) * 1.55 + (R() - 0.5) * 0.2;
    const s = (0.88 + R() * 0.28) * size;
    const m = new THREE.Matrix4().compose(top, _q.setFromEuler(_e.set(tilt, az, 0, 'YXZ')), _s.set(s, s, s));
    const shade = 0.82 + R() * 0.3 - (i / n) * 0.18;
    k.fronds.push({ m, c: new THREE.Color(shade, shade, shade * 0.9) });
  }
  for (let i = 0; i < (collide ? 4 : 0); i++) {
    const a = R() * TAU;
    k.bark.add(place(new THREE.SphereGeometry(0.13, 6, 4), top.x + Math.cos(a) * 0.2, top.y - 0.85 - R() * 0.15, top.z + Math.sin(a) * 0.2), 0x9a8a52);
  }
  if (collide) k.colliders.push(cylinderCollider(x, z, 0.3, 3));
}

/** One palm frond: a strip along +y that arches over, with the leaflets hanging from the rib. */
export function frondGeometry(): THREE.BufferGeometry {
  const LEN = 3.4;
  const W = 0.62;
  const SEG = 9;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= SEG; i++) {
    const t = i / SEG;
    const y = LEN * t * (1 - 0.16 * t * t);
    const z = LEN * 0.42 * t * t;
    const w = W * (0.35 + 0.65 * Math.sin(Math.PI * Math.pow(t, 0.6)));
    for (const s of [-1, 0, 1]) {
      pos.push(s * w, y, z + Math.abs(s) * w * 0.38);
      uv.push(t, 0.5 + s * 0.5);
    }
  }
  for (let i = 0; i < SEG; i++)
    for (let j = 0; j < 2; j++) {
      const a = i * 3 + j;
      idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------ planters and beds */

const PLANTERS: { x: number; z: number; tree?: number }[] = [
  { x: 10.4, z: -15.6, tree: 0 },
  { x: 10.4, z: -9.6 },
  { x: 10.4, z: -3.9, tree: 1 },
  { x: -10.4, z: -16.4, tree: 2 },
  { x: -10.4, z: -3.9, tree: 0 },
];

function planters(k: Kit): void {
  const R = k.rnd;
  for (const p of PLANTERS) {
    const w = 1.4;
    const d = 3.6;
    const h = 0.52;
    k.stone.box(w, h, d, p.x, h / 2, p.z, 0xcbc6ba);
    k.stone.box(w - 0.2, 0.02, d - 0.2, p.x, h + 0.005, p.z, 0x3c2f25);
    // a timber seat along the side that faces the middle of the plaza
    const side = p.x > 0 ? -1 : 1;
    k.timber.box(0.42, 0.06, d - 0.5, p.x + side * (w / 2 + 0.2), h - 0.07, p.z, 0xa67c50, 0, 'turn');
    for (const dz of [-1.2, 0, 1.2]) k.steel.box(0.4, 0.05, 0.05, p.x + side * (w / 2 + 0.2), h - 0.13, p.z + dz, 0x262a30);
    k.colliders.push(boxCollider(p.x + side * 0.2, 0.6, p.z, w + 0.45, 1.2, d));
    // low shrubs
    for (const dz of [-1.15, 0, 1.15]) {
      if (p.tree !== undefined && dz === 0) continue;
      const r = 0.52 + R() * 0.1;
      const tone = 0.85 + R() * 0.3;
      blob(k, p.x, h + r * 0.55, p.z + dz, r, r * 0.8, r * 1.05, 1, tone);
      cardsOn(k, p.x, h + r * 0.6, p.z + dz, r * 1.04, r * 0.86, r * 1.1, 20, 0.5, tone * 1.1);
    }
    if (p.tree !== undefined) flowerTree(k, p.x, p.z, h, 0.92, BLOSSOM[p.tree], false);
    for (let i = 0; i < 16; i++) flower(k, p.x + (R() - 0.5) * (w - 0.3), h + 0.1 + R() * 0.12, p.z + (R() - 0.5) * (d - 0.4), 0.13, BLOSSOM[(i + (p.tree ?? 1)) % 4]);
  }
}

function flower(k: Kit, x: number, y: number, z: number, size: number, colour: number): void {
  const R = k.rnd;
  const s = size * (0.75 + R() * 0.5);
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(-Math.PI / 2 + 0.25 + R() * 0.8, R() * TAU, 0, 'YXZ')), _s.set(s, s, s));
  k.flowers.push({ m, c: new THREE.Color(colour).multiplyScalar(0.85 + R() * 0.3) });
}

/** Benches sit in these gaps in the promenade beds (see furniture.ts). The east bed runs unbroken behind the playground. */
export const BED_GAPS = [-23, -10];

function beds(k: Kit): void {
  const R = k.rnd;
  const z0 = 3.4;
  const z1 = 5.1;
  for (const s of [-1, 1]) {
    // soil strips between the gaps, each with a thin steel edge
    const stops = [5.6, ...BED_GAPS.filter((g) => g * s > 0).map((g) => Math.abs(g)).sort((a, b) => a - b), 27.4];
    for (let i = 0; i < stops.length - 1; i++) {
      const a = stops[i] + (i === 0 ? 0 : 1.5);
      const b = stops[i + 1] - (i === stops.length - 2 ? 0 : 1.5);
      const cx = (s * (a + b)) / 2;
      const g = new THREE.PlaneGeometry(b - a, z1 - z0);
      g.rotateX(-Math.PI / 2);
      k.stone.add(place(g, cx, 0.02, (z0 + z1) / 2), 0x43352a);
      k.steel.box(b - a, 0.07, 0.02, cx, 0.035, z0, 0x3a3f46);
      k.steel.box(b - a, 0.07, 0.02, cx, 0.035, z1, 0x3a3f46);
      for (let x = a + 0.3; x < b - 0.2; x += 0.34) {
        const wx = s * x;
        for (let j = 0; j < 4; j++) {
          const fz = z0 + 0.2 + R() * (z1 - z0 - 0.4);
          const patch = k.noise(wx * 0.22, fz * 0.9 + 5, 2);
          if (R() < 0.5) {
            // ground cover
            const sc = 0.42 + R() * 0.25;
            const m = new THREE.Matrix4().compose(new THREE.Vector3(wx + (R() - 0.5) * 0.3, 0.16 + R() * 0.12, fz), _q.setFromEuler(_e.set(R() * TAU, R() * TAU, R() * TAU)), _s.set(sc, sc, sc));
            const t = 0.8 + R() * 0.4;
            k.cards.push({ m, c: new THREE.Color(t * 0.95, t, t * 0.8), n: new THREE.Vector3((R() - 0.5) * 0.6, 1, (R() - 0.5) * 0.6).normalize() });
          } else flower(k, wx + (R() - 0.5) * 0.3, 0.3 + R() * 0.16, fz, 0.15, BLOSSOM[Math.floor(clamp(patch * 5.2 - 0.6, 0, 3.99))]);
        }
      }
    }
  }
}

/** Beds of flowers beside the broad walk north, either side of the feet of the arch. */
function walkBeds(k: Kit): void {
  const R = k.rnd;
  for (const s of [-1, 1])
    for (const [z0, z1] of [[-31.2, -27.4], [-23.8, -20.4]]) {
      const [x0, x1] = s < 0 ? [-8.9, -6.5] : [6.5, 8.9];
      const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
      k.stone.add(place(g.rotateX(-Math.PI / 2), (x0 + x1) / 2, 0.02, (z0 + z1) / 2), 0x43352a);
      for (const z of [z0, z1]) k.steel.box(x1 - x0, 0.07, 0.02, (x0 + x1) / 2, 0.035, z, 0x3a3f46);
      for (const x of [x0, x1]) k.steel.box(0.02, 0.07, z1 - z0, x, 0.035, (z0 + z1) / 2, 0x3a3f46);
      for (let i = 0; i < 90; i++) {
        const [x, z] = [x0 + 0.15 + R() * (x1 - x0 - 0.3), z0 + 0.15 + R() * (z1 - z0 - 0.3)];
        if (R() < 0.45) {
          const sc = 0.42 + R() * 0.25;
          const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0.16 + R() * 0.12, z), _q.setFromEuler(_e.set(R() * TAU, R() * TAU, R() * TAU)), _s.set(sc, sc, sc));
          const t = 0.8 + R() * 0.4;
          k.cards.push({ m, c: new THREE.Color(t * 0.95, t, t * 0.8), n: new THREE.Vector3((R() - 0.5) * 0.6, 1, (R() - 0.5) * 0.6).normalize() });
        } else flower(k, x, 0.3 + R() * 0.16, z, 0.15, BLOSSOM[Math.floor(clamp(k.noise(x * 0.4, z * 0.4 + 5, 2) * 5.2 - 0.6, 0, 3.99))]);
      }
    }
}

/* ------------------------------------------------------------------ grass */

/** True where the lawn is open: not paved, built on, planted or someone else's area. */
function lawn(x: number, z: number): boolean {
  if (!inRect(B, x, z, 1.4) && !inRect(L.court, x, z, 0) && !inRect(L.green, x, z, 0)) return false;
  for (const r of [L.plaza, L.northWalk, L.promenade, L.courtPath, L.southWalk, L.courtWalk, L.domeWalk, L.courtStep, L.courtPass, ...Object.values(L.shortcuts), ...L.north.paths, L.north.concourse]) if (inRect(r, x, z, 0.15)) return false;
  if (Math.abs(x) < L.mainPath.maxX + 0.15 && z > 0) return false;
  // the promenade runs on to the hangar and the dock
  if (z > L.promenade.minZ - 0.15 && z < L.promenade.maxZ + 0.15 && Math.abs(x) < 39.5) return false;
  if (x > L.garden.maxX - 0.2 && x < L.playground.minX + 0.2 && Math.abs(z - L.linkZ) < 1.35) return false;
  if (inRect(L.garden, x, z, 0.5) || inRect(L.playground, x, z, 0.5)) return false;
  if (Math.abs(x - L.building.x) < L.building.width / 2 + 0.6 && Math.abs(z - (L.building.front - L.building.depth / 2)) < L.building.depth / 2 + 0.6) return false;
  if (Math.abs(x) > 5.4 && Math.abs(x) < 27.6 && z > 3.3 && z < 5.2) return false; // flower beds
  if (Math.abs(x) > 6 && Math.abs(x) < 9.4 && z > -31.4 && z < -20.4) return false; // the beds along the north walk
  return !onHallGround(x, z, 0.3);
}

function grass(k: Kit): void {
  const R = k.rnd;
  const c = new THREE.Color();
  const STEP = 0.4;
  for (let z = B.minZ; z < L.court.maxZ; z += STEP)
    for (let x = B.minX - 1.4; x < L.green.maxX; x += STEP) {
      const px = x + (R() - 0.5) * STEP;
      const pz = z + (R() - 0.5) * STEP;
      if (!lawn(px, pz)) continue;
      // (thinner away from the middle of the campus: on the lawns by the concourse and round the main building)
      const out = px > B.maxX + 2 || pz < -19;
      if (out && R() > 0.4) continue;
      const tall = k.noise(px * 0.3, pz * 0.3, 2);
      const s = (0.85 + R() * 0.55) * (out ? 1.5 : 1) * (0.85 + tall * 0.5);
      const m = new THREE.Matrix4().compose(new THREE.Vector3(px, k.heightAt(px, pz) - 0.01, pz), _q.setFromEuler(_e.set((R() - 0.5) * 0.2, R() * TAU, (R() - 0.5) * 0.2)), _s.set(s * 1.1, s, s * 1.1));
      tintAt(k, px, pz, c).multiplyScalar(0.9 + R() * 0.3);
      k.grass.push({ m, c: c.clone() });
    }
}

/** Two crossed cards of blades. */
export function tuftGeometry(): THREE.BufferGeometry {
  const W = 0.44;
  const H = 0.2;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < 2; i++) {
    const a = (i * Math.PI) / 2 + 0.4;
    const dx = (Math.cos(a) * W) / 2;
    const dz = (Math.sin(a) * W) / 2;
    const o = i * 4;
    pos.push(-dx, 0, -dz, dx, 0, dz, dx, H, dz, -dx, H, -dz);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(24).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setIndex(idx);
  return g;
}

/* ------------------------------------------------------------------ everything */

export function buildPlants(k: Kit): void {
  const R = k.rnd;
  borders(k);

  // rain trees shade the lawns; none stands over the garden or the playground
  for (const [x, z, s] of [[-31, -10.5, 1], [31.5, -10, 1.05], [-33.4, 14, 0.9], [33.5, 27.4, 1], [-11, 31, 0.9], [14.5, 28, 0.92], [34.5, -14, 0.8], [87.5, 38.4, 0.86], [105.5, 37.6, 0.9]] as const) rainTree(k, x, z, s);

  // palms line the main path and stand at the corners of the square and by the ways to the hangar and the dock
  // (they lean in over the path, so their crowns stay clear of the garden and the playground)
  for (const z of [7.2, 11.4, 18.8, 23, 27.6]) for (const s of [-1, 1]) palm(k, s * 3.0, z + (R() - 0.5) * 0.5, 7.6 + R() * 1.6, true, s > 0 ? Math.PI : 0, 0.8);
  for (const s of [-1, 1]) {
    palm(k, s * 14.2, -17.2, 9.4 + R());
    palm(k, s * 33.2, -3.9, 8 + R() * 1.4);
    palm(k, s * 33.4, 5.4, 8.4 + R() * 1.2);
  }

  // small flowering trees along the promenade lawns
  ([[-17.5, -3.6, 0], [-29, -4.2, 1], [17.5, -3.6, 3], [18.2, -9.6, 0], [-17.8, -9.8, 2], [-16, -15.5, 3], [17, -15.8, 1], [96.6, 42.6, 3], [80.2, 41.6, 0], [111, 44.4, 1]] as const).forEach(([x, z, b]) => flowerTree(k, x, z, 0, 0.95 + R() * 0.25, BLOSSOM[b]));

  planters(k);
  beds(k);
  walkBeds(k);
  grass(k);

  // the far tree line: simple crowns on the rising ground, thinning towards the sea and the hangar
  for (let i = 0; i < 74; i++) {
    const a = (i / 74) * TAU + R() * 0.06;
    const d = 54 + R() * 44;
    const x = Math.cos(a) * d * 1.08;
    const z = 7 + Math.sin(a) * d * 0.92;
    if (x < QUAY_X + 6 || onHallGround(x, z, 5)) continue;
    if (inRect({ minX: B.minX - 9, maxX: B.maxX + 9, minZ: B.minZ - 18, maxZ: B.maxZ + 9 }, x, z)) continue;
    if (R() < 0.3) palm(k, x, z, 8 + R() * 3, false);
    else rainTree(k, x, z, 0.85 + R() * 0.5, true);
  }
}
