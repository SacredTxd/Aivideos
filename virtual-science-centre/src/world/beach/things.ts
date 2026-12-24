// What stands and lies on the beach: the boardwalk down to it, the lifeguard's chair, deck chairs under parasols, the
// wooden boat, the keeper's hut with its kayaks, a sandcastle, driftwood and shells, and the lamps.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place, roundedBox } from '../../core/geo';
import { clamp, rng, smooth, TAU } from '../../core/math';
import type { Lamp } from '../../core/types';
import { BODY, FONT } from '../campus/base/signs';
import type { Batch, Colour } from '../campus/base/kit';
import { lampPost, type Batches } from '../hall';
import { dinghy, kayak } from './boat';
import type { Pool } from '../lamplight';
import { AREA, HUT, WALK } from './layout';
import { HAMMOCK, PALMS } from './plants';
import { shoreX } from './shore';
import { groundY, noise } from './terrain';

export const DRIFT = 0xb9ab98;
export const WOOD = 0xb08a5e;
export const DARK_WOOD = 0x6f5338;
const ROPE = 0xc8b48c;
const IRON = 0x2c3035;
const WHITE = 0xf4f0e6;

/** Where a flag flies: the top of its hoist, its size, its colours and how it is cut. */
export interface FlagSpot {
  at: [number, number, number];
  w: number;
  h: number;
  colours: [number, number];
  /** 'halves': the first colour over the second; 'pennant': narrows to a point */
  cut: 'halves' | 'pennant';
}
/** A parasol: the foot of its pole, the height and radius of its canopy, how it leans, and its two colours. */
export interface Parasol {
  x: number;
  y: number;
  z: number;
  h: number;
  r: number;
  tilt: number;
  turn: number;
  colours: [number, number];
}

export interface Things {
  lamps: Lamp[];
  pools: Pool[];
  posts: THREE.Vector3[];
  flags: FlagSpot[];
  parasols: Parasol[];
}

const frame = (x: number, y: number, z: number, yaw: number, pitch = 0, roll = 0): THREE.Matrix4 => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')).setPosition(x, y, z);

/** A bent, tapered log: pieces of one curve, each a shade of its own. */
function bough(b: Batch, points: THREE.Vector3[], r0: number, r1: number, colour: Colour, sides = 8): void {
  const curve = new THREE.CatmullRomCurve3(points);
  const n = Math.max(3, points.length * 2);
  const g = new THREE.TubeGeometry(curve, n, 1, sides, false);
  const p = g.attributes.position;
  const c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const k = Math.floor(i / (sides + 1)) / n;
    curve.getPointAt(Math.min(1, k), c);
    const r = r0 + (r1 - r0) * k;
    const lump = 0.86 + noise(i * 3.1, k * 9, 1) * 0.28;
    p.setXYZ(i, c.x + (p.getX(i) - c.x) * r * lump, c.y + (p.getY(i) - c.y) * r * lump, c.z + (p.getZ(i) - c.z) * r * lump);
  }
  g.computeVertexNormals();
  b.add(g, colour, 'keep');
  for (const [k, r] of [[0, r0], [1, r1]] as const) {
    const at = curve.getPointAt(k);
    const t = curve.getTangentAt(k).multiplyScalar(k ? 1 : -1);
    b.add(new THREE.CircleGeometry(r * 0.96, sides).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), t)).translate(at.x, at.y, at.z), new THREE.Color(colour).multiplyScalar(1.15));
  }
}

/** The boardwalk between two places along z: planks across two bearers, a kerb each side. */
export function boardwalk(b: Batches, minX: number, maxX: number, z0: number, z1: number, y = 0.06): void {
  const R = rng(311);
  const step = 0.24;
  const n = Math.round((z1 - z0) / step);
  for (let i = 0; i < n; i++) {
    const w = maxX - minX - 0.04 * R();
    b.timber.box(w, 0.045, step - 0.018, (minX + maxX) / 2 + (R() - 0.5) * 0.03, y - 0.022, z0 + (i + 0.5) * step, new THREE.Color(0xbfa27a).multiplyScalar(0.74 + R() * 0.34));
  }
  for (const x of [minX + 0.03, maxX - 0.03]) b.timber.box(0.09, 0.07, z1 - z0, x, y + 0.03, (z0 + z1) / 2, 0x8d7150, 0, 'turn');
}

/** A sign of planks between two posts, with the text on both faces unless `one` side is asked for. */
export function plankSign(b: Batches, near: Batches, colliders: THREE.BufferGeometry[], o: { x: number; z: number; yaw: number; w: number; h: number; y: number; one?: boolean; draw: (c: CanvasRenderingContext2D, w: number, h: number) => void; tall?: number; px?: number }): void {
  const y0 = groundY(o.x, o.z);
  const [sin, cos] = [Math.sin(o.yaw), Math.cos(o.yaw)];
  const tall = o.tall ?? o.y + o.h / 2 + 0.12;
  for (const s of [-1, 1]) b.timber.box(0.09, tall + 0.2, 0.09, o.x + s * (o.w / 2 - 0.1) * cos, y0 + tall / 2 - 0.1, o.z - s * (o.w / 2 - 0.1) * sin, DARK_WOOD, o.yaw);
  b.timber.box(o.w, o.h, 0.05, o.x, y0 + o.y, o.z, WOOD, o.yaw);
  for (const s of o.one ? [1] : [1, -1]) near.plates.add(o.w - 0.1, o.h - 0.1, [o.x + sin * 0.072 * s, y0 + o.y, o.z + cos * 0.072 * s], o.draw, { ry: o.yaw + (s < 0 ? Math.PI : 0), px: o.px ?? 340 });
  // (the board stands in front of its posts on both sides)
  for (const s of [-1, 1]) b.timber.box(o.w, o.h, 0.02, o.x + sin * 0.058 * s, y0 + o.y, o.z + cos * 0.058 * s, WOOD, o.yaw);
  colliders.push(boxCollider(o.x, y0 + tall / 2, o.z, o.w, tall, 0.16, o.yaw));
}

/** Lines of words on a sea-green board, the first in larger letters. */
export const notice = (title: string, lines: string[], ink = '#ffe9b8') => (c: CanvasRenderingContext2D, w: number, h: number): void => {
  c.fillStyle = '#17505a';
  c.fillRect(0, 0, w, h);
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  const row = h / (lines.length + 1.75);
  c.fillStyle = ink;
  let size = row * 0.98;
  c.font = `800 ${size}px ${FONT}`;
  while (c.measureText(title).width > w * 0.89 && size > 6) c.font = `800 ${(size -= 1)}px ${FONT}`;
  c.fillText(title, w * 0.055, row * 0.92);
  c.fillStyle = '#eef6f5';
  size = row * 0.66;
  c.font = `600 ${size}px ${BODY}`;
  while (Math.max(...lines.map((l) => c.measureText(l).width)) > w * 0.89 && size > 6) c.font = `600 ${(size -= 1)}px ${BODY}`;
  lines.forEach((l, i) => c.fillText(l, w * 0.055, row * (2.02 + i)));
};

export function buildThings(b: Batches, near: Batches, cloth: Batch, colliders: THREE.BufferGeometry[]): Things {
  const R = rng(5190);
  const lamps: Lamp[] = [];
  const pools: Pool[] = [];
  const posts: THREE.Vector3[] = [];
  const flags: FlagSpot[] = [];
  const parasols: Parasol[] = [];

  /* ---- the way down: a boardwalk from the dock's quay, between the oceanarium and the launch pad's bank ---- */
  const P = { minX: -38.9, maxX: -36.5, minZ: 35.2, maxZ: 100.4 };
  boardwalk(b, P.minX, P.maxX, P.minZ, P.maxZ);
  for (let z = 39; z < P.maxZ; z += 7.6) {
    // a low lamp on a post every few steps, on the side of the bank
    const x = P.maxX + 0.14;
    b.timber.box(0.13, 0.62, 0.13, x, 0.31, z, DARK_WOOD);
    b.timber.box(0.17, 0.05, 0.17, x, 0.65, z, WOOD);
    b.lamp.box(0.134, 0.13, 0.134, x, 0.51, z, 0xffe2b0);
    pools.push({ x: x - 0.6, y: 0.1, z, r: 2.1, colour: 0xffb868, strength: 0.13 });
    lamps.push({ position: [x - 0.7, 1.0, z], colour: 0xffcf90, intensity: 5, distance: 7 });
  }
  const name = (c: CanvasRenderingContext2D, w: number, h: number): void => {
    c.fillStyle = '#5b4128';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffe9bd';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.62}px ${FONT}`;
    c.fillText('Sunset beach', w / 2, h * 0.54);
  };
  /** two leaning driftwood posts with the beach's name hung between them */
  const gate = (x: number, z: number, yaw: number, span: number): void => {
    const y0 = groundY(x, z);
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    const at = (s: number, y: number, out = 0) => new THREE.Vector3(x + s * cos + out * sin, y0 + y, z - s * sin + out * cos);
    for (const s of [-1, 1]) {
      bough(b.timber, [at(s * (span / 2 + 0.1), -0.2), at(s * span * 0.5, 1.3, 0.04), at(s * (span / 2 - 0.04), 2.7), at(s * (span / 2 + 0.12), 3.55, -0.05)], 0.13, 0.085, DRIFT);
      colliders.push(cylinderCollider(at(s * span * 0.5, 0).x, at(s * span * 0.5, 0).z, 0.14, 3.2, y0));
      b.steel.beam([at(s * 0.82, 3.2).x, y0 + 3.2, at(s * 0.82, 3.2).z], [at(s * 0.82, 2.98).x, y0 + 2.98, at(s * 0.82, 2.98).z], 0.02, ROPE);
    }
    bough(b.timber, [at(-span / 2 - 0.35, 3.2), at(-span * 0.2, 3.3), at(span * 0.2, 3.24), at(span / 2 + 0.4, 3.36)], 0.085, 0.06, DRIFT);
    b.timber.box(2.1, 0.44, 0.05, x, y0 + 2.78, z, DARK_WOOD, yaw);
    for (const s of [1, -1]) near.plates.add(2.0, 0.36, [x + sin * 0.031 * s, y0 + 2.78, z + cos * 0.031 * s], name, { ry: yaw + (s < 0 ? Math.PI : 0), px: 300 });
  };
  gate(-37.7, 97.2, Math.PI, 2.9);
  gate(-37.4, 113, Math.PI / 2, 4.4);
  plankSign(b, near, colliders, { x: -39.55, z: 37.4, yaw: Math.PI, w: 1.15, h: 0.62, y: 1.25, one: true, draw: notice('To the beach', ['Boardwalk, 60 m']) });

  /* ---- the lifeguard's chair, white against the sea ---- */
  {
    const [x, z] = [-57.4, 118.6];
    const y0 = groundY(x, z);
    const m = frame(x, y0, z, -Math.PI / 2);
    for (const t of [b.paint, b.timber, b.steel]) t.xf = m;
    const H = 1.9;
    for (const sx of [-1, 1]) {
      b.paint.beam([sx * 0.82, -0.25, 0.75], [sx * 0.5, H, 0.36], 0.09, WHITE);
      b.paint.beam([sx * 0.82, -0.25, -0.85], [sx * 0.5, H + 0.95, -0.42], 0.09, WHITE);
      for (const [y, w] of [[0.5, 0.075], [1.2, 0.07]] as const) {
        const k = y / H;
        b.paint.beam([sx * (0.82 - 0.32 * k), y, 0.75 - 0.39 * k], [sx * (0.82 - 0.24 * k), y, -0.85 + 0.3 * k], w, WHITE);
      }
      b.paint.beam([sx * 0.52, H + 0.34, 0.42], [sx * 0.5, H + 0.34, -0.42], 0.07, WHITE);
      b.paint.beam([sx * 0.52, H, 0.4], [sx * 0.52, H + 0.34, 0.4], 0.06, WHITE);
    }
    for (const y of [0.32, 0.7, 1.08, 1.46]) b.paint.beam([-0.82 + (0.32 * y) / H, y, 0.78 - (0.39 * y) / H], [0.82 - (0.32 * y) / H, y, 0.78 - (0.39 * y) / H], 0.07, 0xd9453a);
    b.paint.box(1.08, 0.06, 0.9, 0, H, -0.02, WHITE);
    for (let i = 0; i < 3; i++) b.paint.box(1.04, 0.17, 0.035, 0, H + 0.26 + i * 0.24, -0.42 - i * 0.012, i === 1 ? 0xd9453a : WHITE);
    b.paint.box(0.9, 0.05, 0.34, 0, H - 0.62, 0.62, WHITE);
    // the ring buoy on its side, and the rescue board against the back
    b.paint.add(place(new THREE.TorusGeometry(0.3, 0.075, 8, 20), 0.86, 1.05, 0.02, 0, Math.PI / 2, 0), 0xe2582c, 'box', (p, c) => {
      const a = Math.atan2(p.y - 1.05, p.z - 0.02);
      if (Math.abs(((a / (TAU / 4) + 4.5) % 1) - 0.5) < 0.14) c.set(WHITE);
    });
    b.paint.add(place(roundedBox(0.58, 2.7, 0.1, 0.05, 3), -0.95, 1.2, -0.72, -0.16, 0.35, 0.05), 0xf2c33a, 'box', (p, c) => {
      if (Math.abs(p.y - 1.75) < 0.2) c.set(0xd9453a);
    });
    b.steel.cyl(0.022, 0.028, 4.6, -0.52, 0.1, -0.5, 0xdfe4e6, 8);
    b.steel.add(place(new THREE.SphereGeometry(0.045, 8, 6), -0.52, 4.72, -0.5), 0xe2a91a);
    for (const t of [b.paint, b.timber, b.steel]) t.xf = null;
    const top = new THREE.Vector3(-0.52, 4.62, -0.5).applyMatrix4(m);
    flags.push({ at: [top.x, top.y, top.z], w: 1.15, h: 0.72, colours: [0xd63a2c, 0xf5c63a], cut: 'halves' });
    colliders.push(boxCollider(x, y0 + 1.4, z, 1.7, 2.8, 1.75));
  }

  /* ---- deck chairs in pairs, each pair under a parasol, all looking out to sea ---- */
  const chair = (x: number, z: number, yaw: number, colours: [number, number]): void => {
    const y0 = groundY(x, z);
    const m = frame(x, y0, z, yaw);
    b.timber.xf = cloth.xf = m;
    const W = 0.56;
    // two frames that cross: the long one carries the sling, the short one holds it up
    for (const s of [-1, 1]) {
      b.timber.beam([s * W * 0.5, 0.02, 0.62], [s * W * 0.5, 0.98, -0.6], 0.042, WOOD);
      b.timber.beam([s * W * 0.43, 0.02, -0.56], [s * W * 0.43, 0.44, 0.5], 0.042, WOOD);
      b.timber.beam([s * W * 0.43, 0.02, -0.56], [s * W * 0.5, 0.72, -0.27], 0.03, WOOD);
    }
    for (const [y, zz] of [[0.98, -0.6], [0.44, 0.5], [0.03, 0.61], [0.03, -0.55]]) b.timber.beam([-W * 0.52, y, zz], [W * 0.52, y, zz], 0.042, WOOD);
    const SEG = 7;
    const line = (k: number): [number, number] => {
      // the sling hangs in a curve from the top bar to the front one
      const zz = -0.6 + 1.1 * k;
      return [0.98 - 0.54 * k - 0.3 * Math.sin(Math.PI * Math.pow(k, 0.85)), zz];
    };
    const STRIPES = 5;
    for (let j = 0; j < STRIPES; j++) {
      const [x0, x1] = [-W * 0.45 + (W * 0.9 * j) / STRIPES, -W * 0.45 + (W * 0.9 * (j + 1)) / STRIPES];
      const pos: number[] = [];
      const idx: number[] = [];
      for (let i = 0; i <= SEG; i++) {
        const [y, zz] = line(i / SEG);
        pos.push(x0, y, zz, x1, y, zz);
        if (i < SEG) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      cloth.add(g, colours[j % 2]);
    }
    b.timber.xf = cloth.xf = null;
    colliders.push(boxCollider(x, y0 + 0.35, z, 0.62, 0.7, 1.2, yaw));
  };
  const WEST = -Math.PI / 2;
  const SETS: { x: number; z: number; colours: [number, number]; chairs: number }[] = [
    { x: -54.6, z: 103.4, colours: [0xd9503f, 0xf6efe0], chairs: 2 },
    { x: -56.0, z: 108.6, colours: [0x2f8f9e, 0xf6efe0], chairs: 2 },
    { x: -55.2, z: 121.6, colours: [0xe5a52e, 0xf6efe0], chairs: 2 },
    { x: -55.2, z: 142.6, colours: [0x3f7fc0, 0xf6efe0], chairs: 1 },
  ];
  for (const [i, s] of SETS.entries()) {
    const y = groundY(s.x + 0.2, s.z);
    parasols.push({ x: s.x + 0.25, y, z: s.z, h: 2.3, r: 1.5, tilt: 0.1 + 0.05 * (i % 2), turn: WEST + (R() - 0.5) * 0.8, colours: s.colours });
    colliders.push(cylinderCollider(s.x + 0.25, s.z, 0.08, 2, y));
    for (let j = 0; j < s.chairs; j++) chair(s.x - 0.15 - R() * 0.3, s.z + (j ? -1 : 1) * (0.92 + R() * 0.15), WEST + (R() - 0.5) * 0.3, s.colours);
    // a low table between them with two glasses
    near.timber.cyl(0.22, 0.22, 0.03, s.x - 0.35, y + 0.34, s.z + 0.02, WOOD, 14);
    near.timber.cyl(0.03, 0.05, 0.34, s.x - 0.35, y, s.z + 0.02, DARK_WOOD, 6);
    near.paint.cyl(0.035, 0.028, 0.12, s.x - 0.42, y + 0.37, s.z + 0.08, 0xf2b64a, 8);
  }
  for (const p of parasols) {
    const m = frame(p.x, p.y, p.z, p.turn, p.tilt);
    b.steel.xf = cloth.xf = m;
    b.steel.cyl(0.024, 0.028, p.h + 0.24, 0, -0.1, 0, 0xe8e4da, 8);
    b.steel.add(place(new THREE.SphereGeometry(0.045, 8, 6), 0, p.h + 0.16, 0), 0xe8e4da);
    const G = 8;
    for (let i = 0; i < G; i++) {
      // each gore sags a little between its two ribs
      const [a0, a1] = [(i / G) * TAU, ((i + 1) / G) * TAU];
      const pos: number[] = [];
      const idx: number[] = [];
      const [NR, NA] = [4, 4];
      for (let j = 0; j <= NR; j++)
        for (let k = 0; k <= NA; k++) {
          const a = a0 + ((a1 - a0) * k) / NA;
          const rr = (j / NR) * p.r;
          const sag = Math.sin((k / NA) * Math.PI) * 0.07 * (j / NR);
          pos.push(Math.sin(a) * rr, p.h + 0.12 - 0.42 * Math.pow(j / NR, 1.5) - sag, Math.cos(a) * rr);
          if (j < NR && k < NA) {
            const q = j * (NA + 1) + k;
            idx.push(q, q + NA + 1, q + 1, q + 1, q + NA + 1, q + NA + 2);
          }
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      cloth.add(g, p.colours[i % 2]);
      b.steel.beam([0, p.h - 0.5, 0], [Math.sin(a0) * p.r * 0.55, p.h - 0.06, Math.cos(a0) * p.r * 0.55], 0.012, 0xcfcabd);
    }
    b.steel.xf = cloth.xf = null;
  }

  /* ---- the wooden boat, hauled up beyond the reach of the waves, leaning on one side ---- */
  {
    const [x, z, yaw] = [-61.4, 133.6, -Math.PI / 2 - 0.35];
    const y = groundY(x, z);
    dinghy(b, cloth, frame(x, y - 0.02, z, yaw, 0.07, 0.16));
    colliders.push(boxCollider(x, y + 0.35, z, 1.45, 0.9, 4.3, yaw));
    const [px, pz] = [x + 5.2, z - 1.5];
    b.timber.box(0.07, 0.6, 0.07, px, groundY(px, pz) + 0.2, pz, DARK_WOOD, 0.4);
    const top = new THREE.Vector3(0, 4.42, 0.92).applyMatrix4(frame(x, y - 0.02, z, yaw, 0.07, 0.16));
    flags.push({ at: [top.x, top.y, top.z], w: 0.62, h: 0.26, colours: [0xd96f3b, 0xd96f3b], cut: 'pennant' });
  }

  /* ---- the keeper's hut: timber walls under a roof of palm thatch, with a counter, ring buoys and two kayaks ---- */
  {
    const [x, z, yaw] = [HUT.x, HUT.z, -Math.PI / 2];
    const m = frame(x, groundY(x - 1, z) - 0.02, z, yaw);
    for (const t of [b.timber, b.paint, b.steel, near.paint, near.timber, b.lamp]) t.xf = m;
    near.plates.xf = m;
    const [W, D, H] = [3.3, 2.3, 2.25];
    b.timber.box(W + 0.5, 0.14, D + 0.9, 0, 0.07, 0.15, 0x9b7a52);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.timber.cyl(0.07, 0.08, H + (sz < 0 ? 0 : 0.0), sx * (W / 2), 0.1, sz * (D / 2), DARK_WOOD, 8);
    const plank = (w: number, y0: number, y1: number, px: number, pz: number, turn: number): void => {
      const n = Math.round((y1 - y0) / 0.19);
      for (let i = 0; i < n; i++) b.timber.box(w, (y1 - y0) / n - 0.012, 0.035, px, y0 + ((i + 0.5) * (y1 - y0)) / n, pz, new THREE.Color(0x9fc0bd).multiplyScalar(0.84 + R() * 0.26), turn);
    };
    plank(W, 0.14, H, 0, -D / 2, 0);
    for (const s of [-1, 1]) plank(D, 0.14, H, (s * W) / 2, 0, Math.PI / 2);
    plank(W, 0.14, 1.0, 0, D / 2, 0);
    plank(W, H - 0.3, H, 0, D / 2, 0);
    for (const s of [-1, 1]) plank(0.5, 1.0, H - 0.3, s * (W / 2 - 0.25), D / 2, 0);
    b.timber.box(W - 0.8, 0.06, 0.5, 0, 1.03, D / 2 + 0.12, 0xc79b66);
    b.paint.box(W - 0.2, 0.02, D - 0.2, 0, H - 0.02, 0, 0x3a3027);
    b.paint.box(W - 0.1, 1.0, 0.02, 0, 1.5, -D / 2 + 0.08, 0x4a3a2a);
    // the thatch: courses of palm leaf, each overlapping the one below, a little ragged at the edge
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const k = i / 6;
        const out = D / 2 + 0.62 - k * (D / 2 + 0.62);
        const y = H - 0.05 + k * 1.15;
        const g = new THREE.BoxGeometry(W + 0.95 - k * 0.25, 0.09, 0.44, 12, 1, 1);
        const p = g.attributes.position;
        for (let j = 0; j < p.count; j++) if (p.getZ(j) > 0) p.setY(j, p.getY(j) - 0.03 - noise(p.getX(j) * 5 + i, s, 1) * 0.09);
        g.computeVertexNormals();
        b.timber.add(place(g, 0, y, s * (out - 0.1), 0.58, s > 0 ? 0 : Math.PI, 0), new THREE.Color(0xb39a66).multiplyScalar(0.72 + R() * 0.2 + k * 0.12), 'turn');
      }
    b.timber.beam([-W / 2 - 0.4, H + 1.1, 0], [W / 2 + 0.4, H + 1.1, 0], 0.17, 0x8f7848);
    for (const s of [-1, 1]) b.timber.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([(s * W) / 2, H - 0.05, s * (D / 2), (s * W) / 2, H - 0.05, -s * (D / 2), (s * W) / 2, H + 1.02, 0], 3)), 0x86a5a2);
    for (const [bx, c] of [[-1.38, 0xe2582c], [1.38, 0xf2c33a]] as const)
      b.paint.add(place(new THREE.TorusGeometry(0.23, 0.06, 7, 16), bx, 1.62, D / 2 + 0.06), c, 'box', (p, col) => {
        const a = Math.atan2(p.y - 1.62, p.x - bx);
        if (Math.abs(((a / (TAU / 4) + 4.5) % 1) - 0.5) < 0.15) col.set(WHITE);
      });
    near.plates.add(1.7, 0.27, [0, H - 0.15, D / 2 + 0.03], (c, w, h) => {
      c.fillStyle = '#17505a';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffe9b8';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${h * 0.66}px ${FONT}`;
      c.fillText('Beach keeper', w / 2, h * 0.54);
    }, { px: 340 });
    // on the counter: a lantern, a shell and a coil of rope
    near.paint.box(0.15, 0.03, 0.15, 0.8, 1.075, D / 2 + 0.16, IRON);
    b.lamp.box(0.11, 0.17, 0.11, 0.8, 1.17, D / 2 + 0.16, 0xffe2b0);
    near.paint.box(0.15, 0.03, 0.15, 0.8, 1.27, D / 2 + 0.16, IRON);
    near.timber.add(place(new THREE.TorusGeometry(0.13, 0.03, 6, 14), -0.75, 1.09, D / 2 + 0.16, Math.PI / 2), ROPE);
    near.timber.add(place(new THREE.TorusGeometry(0.12, 0.03, 6, 14), -0.75, 1.14, D / 2 + 0.16, Math.PI / 2), ROPE);
    for (const t of [b.timber, b.paint, b.steel, near.paint, near.timber, b.lamp]) t.xf = null;
    near.plates.xf = null;
    colliders.push(boxCollider(x, 1.5, z, W + 0.3, 3, D + 0.5, yaw));
    const l = new THREE.Vector3(0.8, 1.6, D / 2 + 0.7).applyMatrix4(m);
    lamps.push({ position: [l.x, l.y, l.z], colour: 0xffc37a, intensity: 10, distance: 11 });
    pools.push({ x: l.x - 0.4, y: groundY(l.x, l.z) + 0.05, z: l.z, r: 2.8, colour: 0xffb868, strength: 0.13 });
    // the kayaks lean side by side on a rack south of the hut
    for (const [i, c] of [0xe2712c, 0x2f8f9e].entries()) kayak(b, frame(-40.5 + i * 0.62, groundY(-40.6, 125) + 0.42 + i * 0.02, 125.6 + i * 0.1, 0.06, 0, 1.15), c);
    for (const dz of [-0.85, 0.95]) {
      b.timber.beam([-41.1, groundY(-41.1, 125.6) - 0.1, 125.6 + dz], [-39.0, groundY(-39.2, 125.6) + 0.36, 125.6 + dz], 0.09, DARK_WOOD);
      for (const px of [-41.0, -40.35, -39.7]) b.timber.box(0.06, 0.75, 0.06, px, groundY(px, 125.6) + 0.4, 125.6 + dz, DARK_WOOD);
    }
    colliders.push(boxCollider(-40.2, 0.6, 125.6, 1.9, 1.4, 3.3));
  }

  /* ---- the hammock between two palms of the grove ---- */
  {
    const trunk = ([x, z, h, a, lean]: (typeof PALMS)[number]): THREE.Vector3 => {
      const t = Math.pow(1.62 / h, 1 / 1.12);
      const r = Math.PI + (a * Math.PI) / 180;
      return new THREE.Vector3(x + Math.cos(r) * lean * Math.pow(t, 0.8), groundY(x, z) + 1.45, z - Math.sin(r) * lean * Math.pow(t, 0.8));
    };
    const [p, q] = HAMMOCK.map((i) => trunk(PALMS[i]));
    const across = q.clone().sub(p).setY(0).normalize();
    const side = new THREE.Vector3(-across.z, 0, across.x);
    const L = p.distanceTo(q);
    const at = (k: number, w: number): THREE.Vector3 => {
      const c = p.clone().lerp(q, k);
      const sag = 0.92 * 4 * k * (1 - k);
      const wide = Math.sin(Math.PI * clamp((k - 0.16) / 0.68, 0, 1));
      return c.addScaledVector(side, w * 0.42 * Math.pow(wide, 0.6)).setY(c.y - sag + 0.13 * w * w * wide);
    };
    for (let j = 0; j < 6; j++) {
      const pos: number[] = [];
      const idx: number[] = [];
      for (let i = 0; i <= 12; i++) {
        const k = 0.16 + 0.68 * (i / 12);
        const [a, c] = [at(k, -1 + j / 3), at(k, -1 + (j + 1) / 3)];
        pos.push(a.x, a.y, a.z, c.x, c.y, c.z);
        if (i < 12) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      cloth.add(g, [0xd9503f, 0xf6efe0, 0x2f8f9e][j % 3]);
    }
    for (const [k0, k1] of [[0, 0.16], [0.84, 1]]) b.steel.beam(at(k0, 0).toArray(), at(k1, 0).toArray(), 0.022, ROPE);
    const c = at(0.5, 0);
    colliders.push(boxCollider(c.x, c.y, c.z, 0.7, 0.4, L * 0.6, Math.atan2(across.x, across.z)));
  }

  /* ---- driftwood ---- */
  for (const [x, z, yaw, len, r] of [[-59.6, 113.6, 0.5, 2.6, 0.17], [-60.8, 126.8, 1.25, 3.4, 0.2], [-61.4, 141.4, 0.9, 2.2, 0.14], [-58.2, 99.4, 2.4, 1.9, 0.13]] as const) {
    const at = (k: number, y: number, side = 0): THREE.Vector3 => {
      const [px, pz] = [x + Math.sin(yaw) * k * len + Math.cos(yaw) * side, z + Math.cos(yaw) * k * len - Math.sin(yaw) * side];
      return new THREE.Vector3(px, groundY(px, pz) + y, pz);
    };
    bough(b.timber, [at(-0.5, r * 0.5), at(-0.2, r * 0.7, 0.1), at(0.15, r * 0.9, -0.06), at(0.5, r * 1.7, 0.12)], r, r * 0.42, DRIFT, 8);
    bough(b.timber, [at(-0.12, r), at(0.02, r + 0.26, 0.26), at(0.08, r + 0.55, 0.36)], r * 0.36, r * 0.12, DRIFT, 6);
    bough(b.timber, [at(0.24, r * 1.1), at(0.33, r + 0.12, -0.3)], r * 0.3, r * 0.14, DRIFT, 6);
    const c = at(0, r);
    colliders.push(boxCollider(c.x, c.y, c.z, r * 2, r * 2.4, len * 0.94, yaw));
  }

  /* ---- a sandcastle by the water, with a moat, a bucket and a spade ---- */
  {
    const [x, z] = [-61.0, 109.6];
    const y = groundY(x, z);
    const SAND = 0xc3a06d;
    const damp = (p: THREE.Vector3, c: THREE.Color): void => void c.multiplyScalar(0.72 + noise(p.x * 9, p.z * 9 + p.y * 7, 2) * 0.4);
    const heap = new THREE.CylinderGeometry(0.62, 1.05, 0.2, 18, 1);
    near.stone.add(place(heap, x, y + 0.06, z), SAND, 'box', damp);
    const tower = (dx: number, dz: number, r: number, h: number): void => {
      near.stone.add(place(new THREE.CylinderGeometry(r * 0.84, r, h, 11, 2), x + dx, y + 0.14 + h / 2, z + dz), SAND, 'box', damp);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + 0.3;
        near.stone.add(place(new THREE.BoxGeometry(r * 0.42, r * 0.36, r * 0.24), x + dx + Math.sin(a) * r * 0.7, y + 0.14 + h + r * 0.15, z + dz + Math.cos(a) * r * 0.7, 0, a, 0), SAND, 'box', damp);
      }
    };
    for (const [dx, dz] of [[-0.42, -0.38], [0.42, -0.38], [0.42, 0.4], [-0.42, 0.4]]) tower(dx, dz, 0.15, 0.32);
    tower(0, 0, 0.21, 0.56);
    for (const [ax, az, bx, bz] of [[-0.42, -0.38, 0.42, -0.38], [0.42, -0.38, 0.42, 0.4], [0.42, 0.4, -0.42, 0.4], [-0.42, 0.4, -0.42, -0.38]]) near.stone.beam([x + ax, y + 0.24, z + az], [x + bx, y + 0.24, z + bz], 0.13, SAND);
    near.steel.cyl(0.006, 0.006, 0.42, x, y + 0.7, z, 0xe8e4da, 5);
    flags.push({ at: [x, y + 1.1, z], w: 0.22, h: 0.14, colours: [0xd63a2c, 0xd63a2c], cut: 'pennant' });
    colliders.push(cylinderCollider(x, z, 0.62, 0.5, y));
    near.paint.cyl(0.13, 0.095, 0.22, x + 1.25, y + 0.02, z + 0.5, 0x2f8fd0, 12);
    near.paint.add(place(new THREE.TorusGeometry(0.12, 0.008, 5, 12, Math.PI), x + 1.25, y + 0.24, z + 0.5, 0.5, 0.4), 0xf2c33a);
    near.paint.beam([x + 0.95, y + 0.03, z + 1.05], [x + 1.45, y + 0.05, z + 1.2], 0.025, 0xd9453a);
    near.paint.add(place(new THREE.BoxGeometry(0.16, 0.012, 0.12), x + 0.88, y + 0.04, z + 1.03, 0, -0.3), 0xd9453a);
    // a beach ball that has rolled away
    const ball = new THREE.SphereGeometry(0.19, 18, 12);
    const [bx, bz] = [-58.6, 106.2];
    near.paint.add(place(ball, bx, groundY(bx, bz) + 0.18, bz, 0.5, 0.3, 0.4), 0xffffff, 'box', (p, c) => {
      const a = Math.atan2(p.x - bx, p.z - bz) + 0.4;
      c.set([0xd9453a, 0xf6efe0, 0xf2c33a, 0xf6efe0, 0x2f8fd0, 0xf6efe0][Math.floor((a / TAU + 1) * 6) % 6]);
    });
  }
  // two towels on the sand
  for (const [x, z, yaw, c] of [[-57.6, 105.0, 1.35, 0x3f7fc0], [-57.2, 124.8, 1.75, 0xd96f8b]] as const) {
    const g = new THREE.PlaneGeometry(0.85, 1.75, 5, 8).rotateX(-Math.PI / 2);
    place(g, x, 0, z, 0, yaw, 0);
    const p = g.attributes.position;
    const local = new THREE.Matrix4().makeRotationY(-yaw).multiply(new THREE.Matrix4().makeTranslation(-x, 0, -z));
    for (let i = 0; i < p.count; i++) p.setY(i, groundY(p.getX(i), p.getZ(i)) + 0.028 + noise(p.getX(i) * 6, p.getZ(i) * 6, 1) * 0.02);
    g.computeVertexNormals();
    const l = new THREE.Vector3();
    cloth.add(g, c, 'box', (v, col) => {
      l.copy(v).applyMatrix4(local);
      if (Math.abs(((l.z + 5) % 0.44) - 0.22) < 0.09) col.set(0xf6efe0);
    });
  }

  /* ---- shells and pebbles along the line of the last high water ---- */
  const shell = (() => {
    // a cockle: half a dome with ribs that run out from its hinge
    const g = new THREE.SphereGeometry(1, 9, 4, 0, TAU, 0, Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.72 + 0.28 * smooth(-1, 0.4, p.getZ(i))), p.getY(i) * 0.5 * (1 + 0.12 * (i % 2)), p.getZ(i) * 0.9);
    g.computeVertexNormals();
    return g;
  })();
  const SHELLS = [0xf4e6d6, 0xe9bfa6, 0xf7efe6, 0xd9a08a, 0xe8d9c2, 0xc9b6c4];
  for (let i = 0; i < 96; i++) {
    const z = 98.5 + R() * 47;
    const x = shoreX(z) + 3.0 + Math.pow(R(), 1.4) * 4.4;
    if (Math.hypot(x + 61, z - 109.6) < 1.6) continue;
    const y = groundY(x, z);
    if (R() < 0.3) near.stone.add(place(new THREE.IcosahedronGeometry(1, 0), x, y + 0.008, z, R() * 3, R() * 3, 0, [0.03 + R() * 0.035, 0.02 + R() * 0.02, 0.03 + R() * 0.03]), [0x8d8a86, 0xb3aca2, 0x6d6460][i % 3]);
    else near.stone.add(place(shell.clone(), x, y - 0.004, z, (R() - 0.5) * 0.5, R() * TAU, (R() - 0.5) * 0.5, 0.024 + R() * 0.03), SHELLS[Math.floor(R() * SHELLS.length)]);
  }
  shell.dispose();

  /* ---- a row of flags along the top of the beach: they show the wind from anywhere ---- */
  const TOPS: [number, number, number][] = [[-51.6, 100.6, 0x2f8f9e], [-52.4, 112.6, 0xe5a52e], [-51.0, 131.8, 0xd9503f], [-51.6, 144.0, 0x3f7fc0]];
  for (const [x, z, c] of TOPS) {
    const y = groundY(x, z);
    b.timber.cyl(0.032, 0.05, 5.2, x, y - 0.2, z, 0xe9e2d2, 8);
    b.steel.add(place(new THREE.SphereGeometry(0.06, 8, 6), x, y + 5.05, z), 0xe2a91a);
    colliders.push(cylinderCollider(x, z, 0.09, 3, y));
    flags.push({ at: [x, y + 4.9, z], w: 1.9, h: 0.95, colours: [c, c], cut: 'pennant' });
  }

  /* ---- a rope fence on the dunes, where the grounds end ---- */
  const fence = (points: [number, number][]): void => {
    points.forEach(([x, z], i) => {
      const y = groundY(x, z);
      b.timber.cyl(0.05, 0.06, 1.1, x, y - 0.15, z, DRIFT, 7);
      const n = points[i + 1];
      if (!n) return;
      const y1 = groundY(n[0], n[1]);
      for (const h of [0.82, 0.48])
        for (let k = 0; k < 3; k++) {
          const at = (t: number): [number, number, number] => [x + (n[0] - x) * t, y + (y1 - y) * t + h - 0.44 * t * (1 - t), z + (n[1] - z) * t];
          b.steel.beam(at(k / 3), at((k + 1) / 3), 0.022, ROPE);
        }
    });
  };
  fence(Array.from({ length: 13 }, (_, i): [number, number] => [AREA.maxX - 0.12, 121.8 + (i * (AREA.maxZ - 122)) / 12]));
  fence(Array.from({ length: 9 }, (_, i): [number, number] => [AREA.maxX - 0.12 - (i * 20.4) / 8, AREA.maxZ - 0.12]));

  /* ---- notices ---- */
  plankSign(b, near, colliders, { x: -57.0, z: 116.0, yaw: Math.PI / 2, w: 1.25, h: 0.8, y: 1.15, draw: notice('Paddling only', ['Keep inside the line of', 'orange buoys: there the', 'water is waist deep.']) });
  plankSign(b, near, colliders, { x: -45.7, z: 120.3, yaw: Math.PI / 2 + 0.3, w: 1.3, h: 0.8, y: 1.15, draw: notice('Campfire', ['Lit at dusk. Its station', 'opens at 7 pm, when the', 'Sun is about to set.']) });

  /* ---- lamp-posts: by the ways in, in front of the tank, and by the stage; the waterline stays dark ---- */
  for (const [x, z, yaw] of [[-51.4, 110.4, 2.2], [-41.4, 103.0, -Math.PI / 2], [-43.6, 115.6, -Math.PI / 2], [-44.4, 132.6, -Math.PI / 2 - 0.4]] as const) lampPost(b, colliders, posts, x, z, yaw, groundY(x, z));
  // …and along the beach walk
  for (const x of [-22, -2, 18, 34]) lampPost(b, colliders, posts, x, WALK.minZ + 3.6, 0);
  for (const p of posts) {
    lamps.push({ position: [p.x, p.y, p.z], colour: 0xffd9a0, intensity: 24, distance: 16 });
    pools.push({ x: p.x, y: groundY(p.x, p.z) + 0.05, z: p.z, r: 4.6, colour: 0xffc27a, strength: 0.09 });
  }
  return { lamps, pools, posts, flags, parasols };
}
