// Round the campfire: the log benches, the woodpile and the chopping block; and south of it the choir's stage, with
// poles and fairy lights.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place, roundedBox } from '../../core/geo';
import { rng } from '../../core/math';
import type { Lamp } from '../../core/types';
import { hallChallengePost } from '../campus/playground/challenge';
import type { Batches } from '../hall';
import type { Pool } from '../lamplight';
import { ANCHORS, CHIMES, CHOIR, FIRE, GLASS_POST, STAGE } from './layout';
import { groundY } from './terrain';

const LOG = 0xa58763;
const DARK_LOG = 0x6f5338;
const CUT = 0xcbb089;

/** A round log lying on the ground between two points, at height y, with pale sawn ends. */
export function log(b: Batches, x0: number, z0: number, x1: number, z1: number, y: number, r: number, colour = LOG, sides = 9): void {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  const at = (g: THREE.BufferGeometry) => place(g, (x0 + x1) / 2, y, (z0 + z1) / 2, 0, yaw, 0);
  b.timber.add(at(new THREE.CylinderGeometry(r, r * 1.06, len, sides, 1, true).rotateX(Math.PI / 2)), colour);
  for (const s of [-1, 1]) b.timber.add(at(new THREE.CircleGeometry(r * (s < 0 ? 1.06 : 1), sides).rotateY(s < 0 ? Math.PI : 0).translate(0, 0, (s * len) / 2)), CUT);
}

export function buildFireside(b: Batches, near: Batches, colliders: THREE.BufferGeometry[], games: string[]): { lamps: Lamp[]; pools: Pool[] } {
  const R = rng(4471);
  const lamps: Lamp[] = [];
  const pools: Pool[] = [];

  /* ---- log benches round the fire, open on the side the station is worked from: whoever sits at the back of the ring still sees the Sun go down ---- */
  const BLANKETS = [0xb5523f, 0x3f6f7c, 0xd9a441];
  // the angle of the open side on the map, from east towards south
  const open = Math.PI / 2 - FIRE.yaw;
  [1.45, 2.19, 2.89, 3.39, 4.09, 4.83].forEach((turn, i) => {
    const a = open + turn;
    const [cx, cz] = [FIRE.x + Math.cos(a) * FIRE.benches, FIRE.z + Math.sin(a) * FIRE.benches];
    const y = groundY(cx, cz);
    const len = i === 2 || i === 3 ? 1.5 : 2.1;
    const [tx, tz] = [-Math.sin(a) * (len / 2), Math.cos(a) * (len / 2)];
    log(b, cx - tx, cz - tz, cx + tx, cz + tz, y + 0.33, 0.21);
    for (const s of [-0.6, 0.6]) b.timber.box(0.26, 0.24, 0.34, cx + tx * s, y + 0.07, cz + tz * s, DARK_LOG, -a);
    colliders.push(boxCollider(cx, y + 0.28, cz, 0.42, 0.56, len, -a));
    if (i % 2 === 0) b.paint.add(place(roundedBox(0.4, 0.09, 0.46, 0.04, 2), cx + tx * 0.45, y + 0.57, cz + tz * 0.45, 0, -a, 0), BLANKETS[(i / 2) % 3]);
  });

  /* ---- the woodpile and the chopping block, on the land side ---- */
  const W = { x: -43.9, z: 130.2 };
  const wy = groundY(W.x, W.z);
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 9 - (row % 2); i++) {
      const z = W.z - 0.98 + (i + (row % 2) * 0.5) * 0.245;
      const r = 0.105 + R() * 0.018;
      log(b, W.x - 0.42 - R() * 0.05, z, W.x + 0.42 + R() * 0.05, z, wy + 0.14 + row * 0.205, r, R() < 0.4 ? DARK_LOG : LOG, 9);
    }
  for (const s of [-1, 1]) for (const dx of [-0.3, 0.3]) b.timber.box(0.07, 1.15, 0.07, W.x + dx, wy + 0.5, W.z + s * 1.2, DARK_LOG);
  colliders.push(boxCollider(W.x, wy + 0.5, W.z, 1.0, 1.0, 2.5));
  const [cx, cz] = [-45.4, 131.6];
  const cy = groundY(cx, cz);
  b.timber.cyl(0.26, 0.28, 0.46, cx, cy - 0.04, cz, LOG, 11);
  b.timber.cyl(0.25, 0.25, 0.01, cx, cy + 0.42, cz, CUT, 11);
  colliders.push(cylinderCollider(cx, cz, 0.28, 0.5, cy));

  /* ---- the choir's stage ---- */
  const S = STAGE;
  const sw = S.maxX - S.minX;
  const [mx, mz] = [(S.minX + S.maxX) / 2, (S.minZ + S.maxZ) / 2];
  for (let i = 0; i < 14; i++) {
    const z = S.minZ + (i + 0.5) * ((S.maxZ - S.minZ) / 14);
    b.timber.box(sw, 0.05, (S.maxZ - S.minZ) / 14 - 0.012, mx, S.y - 0.025, z, new THREE.Color(0xb08a60).multiplyScalar(0.85 + R() * 0.3));
  }
  b.timber.box(sw - 0.1, 0.3, S.maxZ - S.minZ - 0.1, mx, 0, mz, 0x4a3826);
  colliders.push(boxCollider(mx, S.y / 2 - 0.1, mz, sw, S.y + 0.2, S.maxZ - S.minZ));

  /* ---- poles and fairy lights: along the back of the stage, and out over the sand in front of it ---- */
  const pole = (x: number, z: number, y: number): [number, number, number] => {
    b.timber.cyl(0.05, 0.065, y + 0.3, x, -0.18, z, DARK_LOG, 7);
    colliders.push(cylinderCollider(x, z, 0.08, 3));
    return [x, y, z];
  };
  const bulbs = (p: [number, number, number], q: [number, number, number], sag: number) => {
    const len = Math.hypot(q[0] - p[0], q[2] - p[2]);
    const n = Math.max(4, Math.round(len / 0.62));
    const at = (k: number): [number, number, number] => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k - sag * 4 * k * (1 - k), p[2] + (q[2] - p[2]) * k];
    const seg = Math.max(4, Math.round(n / 2));
    for (let i = 0; i < seg; i++) b.steel.beam(at(i / seg), at((i + 1) / seg), 0.012, 0x20242a);
    for (let i = 1; i < n; i++) {
      const [x, y, z] = at(i / n);
      b.lamp.add(place(new THREE.OctahedronGeometry(0.05), x, y - 0.06, z), [0xfff0cc, 0xffe2a4, 0xffd0a0][i % 3]);
    }
  };
  const back = [S.minX + 0.1, mx, S.maxX - 0.1].map((x) => pole(x, S.maxZ - 0.15, x === mx ? 3.9 : 3.4));
  const front = [pole(S.minX - 0.25, S.minZ - 3, 3.5), pole(S.maxX + 0.25, S.minZ - 3, 3.5)];
  bulbs(back[0], back[1], 0.35);
  bulbs(back[1], back[2], 0.35);
  bulbs(back[0], front[0], 0.4);
  bulbs(back[2], front[1], 0.4);
  bulbs(front[0], front[1], 0.7);
  lamps.push({ position: [CHIMES.x, 3.0, CHIMES.z - 2.4], colour: 0xffd9a0, intensity: 17, distance: 13 });
  pools.push({ x: mx, y: S.y + 0.04, z: mz - 0.3, r: 4.2, colour: 0xffc27a, strength: 0.1 }, { x: mx, y: 0.09, z: S.minZ - 2.2, r: 3.6, colour: 0xffc27a, strength: 0.07 });
  // and one light for the bench beside the stage
  const G = ANCHORS['beach-glass'];
  lamps.push({ position: [G.x, 2.9, G.z - 1.7], colour: 0xffe2b0, intensity: 9, distance: 8 });
  pools.push({ x: G.x, y: 0.09, z: G.z - 1.4, r: 2.4, colour: 0xffc27a, strength: 0.08 });

  for (const p of [CHOIR, GLASS_POST]) if (games.includes(p.id)) hallChallengePost(near.paint, colliders, p);
  return { lamps, pools };
}
