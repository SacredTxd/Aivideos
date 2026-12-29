// The carnival, west of the roller coaster: a paved square under strings of lamps, reached from the lawn through an arch. The
// food stand and its five benches are along the west side, the prize wheel and the three prize stalls along the north, and the
// big wheel stands behind them. This file lays the ground and the things that stand still.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import { FONT } from '../campus/base/signs';
import type { Batch } from '../campus/base/kit';
import type { Batches } from '../hall';
import { FAIR } from './coaster';
import { pole, stall, string, type P3 } from './ground';
import { AREA, ARCH, BIG_WHEEL, SQUARE, WALK } from './layout';
import { buildStand, table } from './stand';

const BALLOONS = [0xff6b5a, 0xffd34d, 0x4dc3ff, 0x7be08a, FAIR.purple, 0xff9f43];

/** The arch over the way in: a tower of stripes on each side, the name between them, and balloons over it. */
function buildArch(b: Batches, colliders: THREE.BufferGeometry[]): void {
  const A = ARCH;
  const mid = (A.minZ + A.maxZ) / 2;
  const w = A.maxZ - A.minZ;
  for (const z of [A.minZ, A.maxZ]) {
    for (let i = 0; i < 6; i++) b.paint.cyl(0.36, 0.36, 0.72, A.x, i * 0.72, z, i % 2 ? FAIR.cream : FAIR.red, 14);
    b.paint.add(place(new THREE.ConeGeometry(0.56, 0.9, 14), A.x, 4.76, z), FAIR.yellow);
    b.paint.add(place(new THREE.IcosahedronGeometry(0.16, 1), A.x, 5.3, z), FAIR.red);
    colliders.push(cylinderCollider(A.x, z, 0.4, 4.3));
  }
  b.paint.box(0.16, 1.15, w - 0.6, A.x, 4.0, mid, FAIR.deep);
  const draw = (c: CanvasRenderingContext2D, W: number, H: number): void => {
    c.fillStyle = '#5a1c66';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#ffd34d';
    for (let i = 0; i < 24; i++) for (const y of [0.09, 0.91]) c.fillRect((i + 0.3) * (W / 24), H * y - H * 0.03, W / 60, H * 0.06);
    c.fillStyle = '#ffffff';
    c.font = `800 ${H * 0.62}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('CARNIVAL', W / 2, H * 0.54, W * 0.9);
  };
  for (const s of [1, -1]) b.plates.add(w - 0.75, 1.0, [A.x + s * 0.09, 4.0, mid], draw, { ry: (s * Math.PI) / 2, px: 150 });
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI;
    b.paint.add(place(new THREE.IcosahedronGeometry(0.3, 1), A.x, 4.62 + Math.sin(a) * 0.95, mid - Math.cos(a) * (w / 2 - 0.5), 0, 0, 0, [1, 1.12, 1]), BALLOONS[i % BALLOONS.length]);
  }
}

/** A popcorn cart on two wheels, with a glass box of popcorn. */
function popcorn(b: Batches, colliders: THREE.BufferGeometry[], x: number, z: number, yaw: number): void {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  const all = [b.paint, b.glass, b.plates];
  for (const k of all) k.xf = m;
  b.paint.box(1.3, 0.62, 0.72, 0, 0.75, 0, FAIR.red);
  b.paint.box(1.4, 0.06, 0.82, 0, 1.09, 0, FAIR.yellow);
  for (const s of [-1, 1]) {
    b.paint.add(place(new THREE.TorusGeometry(0.4, 0.04, 6, 20), -0.25, 0.42, s * 0.42), FAIR.dark);
    for (let k = 0; k < 4; k++) b.paint.add(place(new THREE.BoxGeometry(0.78, 0.03, 0.03), -0.25, 0.42, s * 0.42, 0, 0, (k * Math.PI) / 4), FAIR.yellow);
    for (const q of [-1, 1]) b.paint.box(0.05, 0.95, 0.05, s * 0.6, 1.58, q * 0.34, FAIR.cream);
  }
  b.paint.box(0.06, 0.45, 0.5, 0.55, 0.22, 0, FAIR.dark);
  b.glass.box(1.16, 0.72, 0.64, 0, 1.48, 0, 0xffffff);
  for (let i = 0; i < 60; i++) {
    const [u, v] = [Math.sin(i * 12.9898) * 43758.5453, Math.sin(i * 78.233) * 12543.123];
    const [px, pz] = [(u - Math.floor(u) - 0.5) * 1.02, (v - Math.floor(v) - 0.5) * 0.5];
    b.paint.add(new THREE.IcosahedronGeometry(0.06, 0).translate(px, 1.16 + (0.16 + 0.05 * Math.sin(i)) * (1 - Math.abs(px) * 0.8) + (i % 3) * 0.05, pz), i % 5 ? 0xfff7df : 0xffe08a);
  }
  const n = 8;
  for (let i = 0; i < n; i++) b.paint.add(place(new THREE.BoxGeometry(1.7 / n, 0.05, 1.05), -0.85 + (i + 0.5) * (1.7 / n), 2.1, 0), i % 2 ? FAIR.cream : FAIR.red);
  b.plates.add(1.2, 0.34, [0, 0.76, 0.365], (c, W, H) => {
    c.fillStyle = '#d9412f';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#ffffff';
    c.font = `800 ${H * 0.68}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('Popcorn', W / 2, H * 0.54, W * 0.9);
  }, { px: 200 });
  for (const k of all) k.xf = null;
  colliders.push(boxCollider(x, 1.05, z, 1.7, 2.1, 1, yaw));
}

/** Trees in the empty corner behind the big wheel, in loose rows. */
export function buildGrove(green: Batch, trunks: Batch, colliders: THREE.BufferGeometry[]): void {
  let i = 0;
  for (let z = AREA.minZ + 9; z < SQUARE.minZ - 4; z += 6.2)
    for (let x = AREA.minX + 7; x < -19; x += 6.4) {
      i++;
      const [px, pz] = [x + Math.sin(i * 7.3) * 1.5, z + Math.cos(i * 5.1) * 1.5];
      const W = BIG_WHEEL;
      // the wheel, its fence and the way to it stay clear
      if (Math.abs(px - W.x) < 13.4 && pz > W.z - 6.5) continue;
      const r = 1.7 + ((i * 37) % 10) * 0.09;
      trunks.cyl(0.15, 0.23, 2.4, px, 0, pz, 0x6b4a33, 6);
      colliders.push(cylinderCollider(px, pz, 0.3, 3));
      green.add(place(new THREE.IcosahedronGeometry(1, 2), px, 2.2 + r * 0.9, pz, 0, i, 0, [r, r * 1.05, r]), 0xffffff, 'box', (v, c) => {
        const t = 0.66 + 0.34 * Math.min(1, Math.max(0, (v.y - 1.6) / (r * 2)));
        c.setRGB(t * 0.85, t * 0.98, t * 0.68);
      });
    }
}

export function buildCarnival(b: Batches, colliders: THREE.BufferGeometry[]): void {
  const S = SQUARE;
  const flat = (r: { minX: number; maxX: number; minZ: number; maxZ: number }, y: number, colour: number) => b.pavers.box(r.maxX - r.minX, y * 2, r.maxZ - r.minZ, (r.minX + r.maxX) / 2, 0, (r.minZ + r.maxZ) / 2, colour);
  flat(WALK, 0.016, 0xffffff);
  flat(S, 0.017, 0xf4efe6);
  const W = BIG_WHEEL;
  flat({ minX: W.x - 1.3, maxX: W.x + 1.3, minZ: W.z + 1.6, maxZ: S.minZ }, 0.017, 0xf4efe6);
  // a border of darker stones, open where the ways come in
  const edge = (x0: number, x1: number, z0: number, z1: number): void => void b.stone.box(x1 - x0, 0.05, z1 - z0, (x0 + x1) / 2, 0.012, (z0 + z1) / 2, 0xb9a9c0);
  edge(S.minX, S.maxX, S.maxZ - 0.35, S.maxZ);
  edge(S.minX, W.x - 1.3, S.minZ, S.minZ + 0.35);
  edge(W.x + 1.3, S.maxX, S.minZ, S.minZ + 0.35);
  edge(S.minX, S.minX + 0.35, S.minZ + 0.35, S.maxZ - 0.35);
  edge(S.maxX - 0.35, S.maxX, S.minZ + 0.35, WALK.minZ);
  edge(S.maxX - 0.35, S.maxX, WALK.maxZ, S.maxZ - 0.35);

  buildArch(b, colliders);
  buildStand(b, colliders);
  for (const z of [-128.9, -123.2]) table(b, colliders, -46.6, z);
  popcorn(b, colliders, -40.6, -113.6, Math.PI);
  stall(b, colliders, -47.4, -113.2, Math.PI, FAIR.yellow, FAIR.red, [0x7be08a, 0xffffff, 0xffd34d, 0xff6b5a, 0x4dc3ff, FAIR.purple, 0xffffff, 0x7be08a]);
  stall(b, colliders, -34.2, -113.2, Math.PI, FAIR.purple, FAIR.teal, [0xffd34d, 0x4dc3ff, 0xff6b5a, 0xffffff, 0x7be08a, FAIR.red, 0x4dc3ff]);

  /* ---- poles, lamps and bunting ---- */
  // (nothing is strung before the benches or the stalls: their cameras look in from there)
  const a = pole(b, colliders, -52.3, -112.2, 5.6);
  const c = pole(b, colliders, -44, -121, 6.2);
  const d = pole(b, colliders, -37.6, -121, 6.2);
  const e = pole(b, colliders, -20.4, -112.2, 5.6);
  const f = pole(b, colliders, -20.4, -137.4, 5.6);
  const g = pole(b, colliders, -37.6, -137.6, 5.6);
  const arch: P3 = [ARCH.x, 4.1, ARCH.maxZ];
  string(b, a, c, 'lamps', 0.9);
  string(b, c, d, 'flags', 0.4);
  string(b, d, [ARCH.x, 4.1, ARCH.minZ], 'lamps', 1.1);
  string(b, a, e, 'flags', 1.6);
  string(b, e, arch, 'lamps', 0.2);
  string(b, f, [ARCH.x, 4.1, ARCH.minZ], 'lamps', 1.2);
  string(b, d, g, 'lamps', 1.1);
}
