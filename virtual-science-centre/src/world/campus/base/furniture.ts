// Street furniture: lamp posts, benches, finger signposts and bins.
import * as THREE from 'three';
import { boxCollider, cylinderCollider } from '../../../core/geo';
import { LAYOUT } from '../layout';
import type { Kit } from './kit';
import { signQuad, type Patch } from './signs';

const DARK = 0x262a30;
const SLAT = 0xa67c50;

export function lamp(k: Kit, x: number, z: number, yaw: number): void {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  k.steel.cyl(0.09, 0.11, 0.35, x, 0, z, DARK, 10);
  k.steel.cyl(0.045, 0.06, 4.3, x, 0.3, z, DARK, 8);
  k.steel.beam([x, 4.55, z], [x + sin * 0.85, 4.72, z + cos * 0.85], 0.05, DARK);
  k.steel.box(0.2, 0.07, 0.56, x + sin * 0.95, 4.7, z + cos * 0.95, DARK, yaw);
  k.lamp.box(0.15, 0.02, 0.44, x + sin * 0.95, 4.66, z + cos * 0.95, 0xf2efe6, yaw);
  k.posts.push(new THREE.Vector3(x + sin * 0.95, 4.4, z + cos * 0.95));
  k.colliders.push(cylinderCollider(x, z, 0.1, 3));
}

/** A slatted bench. It faces +z before the turn. */
export function bench(k: Kit, x: number, z: number, yaw: number): void {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const at = (lx: number, lz: number): [number, number] => [x + lx * cos + lz * sin, z - lx * sin + lz * cos];
  const grain = Math.abs(sin) > 0.7 ? 'turn' : 'box';
  for (let i = 0; i < 4; i++) {
    const [sx, sz] = at(0, -0.17 + i * 0.115);
    k.timber.box(1.7, 0.035, 0.095, sx, 0.45, sz, SLAT, yaw, grain);
  }
  for (let i = 0; i < 3; i++) {
    const [sx, sz] = at(0, -0.27 - i * 0.025);
    k.timber.box(1.7, 0.095, 0.03, sx, 0.6 + i * 0.125, sz, SLAT, yaw, grain);
  }
  for (const s of [-1, 1]) {
    const [fx, fz] = at(s * 0.72, -0.02);
    k.steel.box(0.05, 0.43, 0.46, fx, 0.215, fz, DARK, yaw);
    const [bx, bz] = at(s * 0.72, -0.3);
    k.steel.box(0.05, 0.5, 0.05, bx, 0.66, bz, DARK, yaw);
    const [ax, az] = at(s * 0.82, -0.03);
    k.steel.box(0.05, 0.04, 0.44, ax, 0.66, az, DARK, yaw);
    const [px, pz] = at(s * 0.82, 0.17);
    k.steel.box(0.05, 0.22, 0.04, px, 0.55, pz, DARK, yaw);
  }
  k.colliders.push(boxCollider(x, 0.45, z, 1.8, 0.9, 0.6, yaw));
}

export function bin(k: Kit, x: number, z: number): void {
  k.steel.cyl(0.26, 0.24, 0.82, x, 0.04, z, DARK, 14);
  k.steel.cyl(0.29, 0.29, 0.05, x, 0.86, z, 0x8d949b, 14);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    k.timber.box(0.1, 0.62, 0.02, x + Math.sin(a) * 0.265, 0.45, z + Math.cos(a) * 0.265, SLAT, a, 'turn');
  }
  k.colliders.push(cylinderCollider(x, z, 0.3, 0.9));
}

/** A post with fingers. Each finger: the label's patch and the direction it points, radians about y (0 = south). */
export function signpost(k: Kit, x: number, z: number, fingers: { patch: Patch; dir: number }[]): void {
  // (a ninth finger makes the post taller, so that the lowest one stays at eye height)
  const more = Math.max(0, fingers.length - 8) * 0.25;
  k.steel.cyl(0.05, 0.06, 3.15 + more, x, 0, z, DARK, 10);
  k.steel.cyl(0.1, 0.12, 0.06, x, 0, z, DARK, 10);
  k.steel.cyl(0.075, 0.075, 0.06, x, 3.15 + more, z, 0xe2a91a, 10);
  fingers.forEach((f, i) => {
    const y = 2.95 + more - i * 0.25;
    const sin = Math.sin(f.dir);
    const cos = Math.cos(f.dir);
    // the board lies along the pointing direction; its faces look to either side
    const yaw = f.dir - Math.PI / 2;
    const cx = x + sin * 0.62;
    const cz = z + cos * 0.62;
    k.paint.box(1.08, 0.21, 0.03, cx, y, cz, 0x17384a, yaw);
    // arrow tip
    k.paint.box(0.15, 0.15, 0.03, x + sin * 1.16, y, z + cos * 1.16, 0x17384a, yaw);
    for (const s of [-1, 1]) signQuad(k.signs, f.patch, 1.04, 0.195, cx + Math.sin(yaw) * 0.017 * s, y, cz + Math.cos(yaw) * 0.017 * s, yaw + (s < 0 ? Math.PI : 0));
  });
  k.colliders.push(cylinderCollider(x, z, 0.1, 3));
}

export function buildFurniture(k: Kit, labels: Record<string, Patch>): void {
  const P = LAYOUT.plaza;
  // plaza lamps lean in from the edges; promenade and path lamps lean over the paving
  for (const z of [-15.8, -4.4]) {
    lamp(k, P.minX + 0.45, z, Math.PI / 2);
    lamp(k, P.maxX - 0.45, z - 2.6, -Math.PI / 2);
  }
  // (nothing tall stands north of the playground, where the seesaw camera looks)
  for (const x of [-31, -19.5, 31]) lamp(k, x, -1.45, 0);
  lamp(k, 2.6, 9.3, -Math.PI / 2);
  lamp(k, -2.6, 20.9, Math.PI / 2);
  lamp(k, 2.6, 26.2, -Math.PI / 2);
  // the way in from the gate
  const W = LAYOUT.southWalk;
  for (const x of [11, 22, 33]) lamp(k, x, W.minZ - 0.35, 0);

  // benches face the promenade from its south side, and one sits under the big tree
  for (const x of [-23, -10, 31.5]) bench(k, x, 4.0, Math.PI);
  bench(k, -29.5, -6.6, 0.25);
  bench(k, 31, -6.4, -0.5);
  bin(k, -24.6, 4.0);
  bin(k, 33.2, 4.0);
  bin(k, -12.2, -1.5);

  signpost(k, -2.75, 3.75, [
    { patch: labels.plane, dir: Math.PI / 2 },
    { patch: labels.ocean, dir: -Math.PI / 2 },
    { patch: labels.aqua, dir: -Math.PI / 2 },
    { patch: labels.beach, dir: -Math.PI / 2 },
    { patch: labels.rocket, dir: 0 },
    { patch: labels.garden, dir: -0.9 },
    { patch: labels.tcm, dir: -0.4 },
    { patch: labels.playground, dir: 1.0 },
    { patch: labels.main, dir: 0 },
  ]);
  signpost(k, 2.75, 17, [
    { patch: labels.garden, dir: -Math.PI / 2 },
    { patch: labels.tcm, dir: -0.5 },
    { patch: labels.playground, dir: Math.PI / 2 },
    { patch: labels.rocket, dir: 0 },
    { patch: labels.main, dir: 0 },
    { patch: labels.gate, dir: 0 },
  ]);
  // where the walk to the main building meets the main path
  signpost(k, 2.75, 29.7, [
    { patch: labels.main, dir: Math.PI / 2 },
    { patch: labels.rocket, dir: 0 },
    { patch: labels.gate, dir: Math.PI / 2 },
    { patch: labels.hotel, dir: Math.PI / 2 },
    { patch: labels.camp, dir: Math.PI / 2 },
  ]);
  // and at the main building's back doors, for those who have just walked through it
  const { courtStep: step, courtWalk: walk } = LAYOUT;
  signpost(k, step.minX - 1.1, walk.maxZ + 0.7, [
    { patch: labels.campus, dir: -Math.PI / 2 },
    { patch: labels.concourse, dir: -Math.PI / 2 },
    { patch: labels.rocket, dir: -Math.PI / 2 },
    { patch: labels.plane, dir: Math.PI / 2 },
    { patch: labels.dome, dir: Math.PI / 2 },
    { patch: labels.hotel, dir: Math.PI / 2 },
    { patch: labels.gate, dir: 0 },
  ]);
  // the way down to the beach: at the dock's quay, where the boardwalk begins, and where the beach walk leaves the camp
  signpost(k, -39.7, 34.1, [
    { patch: labels.beach, dir: 0 },
    { patch: labels.aqua, dir: -Math.PI / 2 },
    { patch: labels.ocean, dir: Math.PI },
    { patch: labels.campus, dir: Math.PI / 2 },
  ]);
  signpost(k, 38.4, 110.2, [
    { patch: labels.beach, dir: -Math.PI / 2 },
    { patch: labels.camp, dir: Math.PI / 2 },
    { patch: labels.gate, dir: Math.PI * 0.75 },
  ]);
  // where the path to the Chinese medicine hall leaves the main path
  signpost(k, -2.7, 24.1, [{ patch: labels.tcm, dir: -Math.PI / 2 }]);
}
