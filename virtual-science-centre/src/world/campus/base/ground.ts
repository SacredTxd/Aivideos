// The ground: lawn that rises beyond the hedge, the sea to the west, paving, kerbs and the reflecting pool.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import { lerp, smooth } from '../../../core/math';
import { LAYOUT } from '../layout';
import type { Kit } from './kit';
import type { Materials } from './materials';

const L = LAYOUT;
/** flat land: the campus, the building's footprint and the dock apron to the west */
const FLAT = { minX: -57, maxX: 40, minZ: -33, maxZ: 36 };
/** the quay edge; the sea lies west of it */
export const QUAY_X = -57;
export const SEA_Y = -0.9;
/** The aircraft and its hangar stand at an angle beyond the east hedge: tail at the pivot, nose along the yaw. */
export const HANGAR = { x: 48, z: 1, yaw: 0.7 };
/** A point in the hangar's own frame: x runs from the tail towards the hangar, z across. */
export function hangarLocal(x: number, z: number): [number, number] {
  const c = Math.cos(HANGAR.yaw);
  const s = Math.sin(HANGAR.yaw);
  const dx = x - HANGAR.x;
  const dz = z - HANGAR.z;
  return [dx * c - dz * s, dx * s + dz * c];
}
export const POOL = { minX: -11.2, maxX: -6.2, minZ: -13.2, maxZ: -7.2 };

/** Ground height. Zero everywhere the player can walk. */
export function makeHeight(noise: (x: number, z: number, oct?: number) => number): (x: number, z: number) => number {
  return (x, z) => {
    const dx = Math.max(FLAT.minX - x, 0, x - FLAT.maxX);
    const dz = Math.max(FLAT.minZ - z, 0, z - FLAT.maxZ);
    const d = Math.hypot(dx, dz);
    let h = smooth(2, 75, d) * (2.4 + 6 * noise(x * 0.016 + 40, z * 0.016 + 40));
    // level ground for the hangar and its apron
    const [hx, hz] = hangarLocal(x, z);
    h *= smooth(4, 16, Math.hypot(Math.max(-8 - hx, 0, hx - 62), Math.max(0, Math.abs(hz) - 17)));
    const coast = QUAY_X - Math.max(0, Math.abs(z - 2) - 42) * 0.8;
    h = lerp(h, -3.4, smooth(coast - 0.3, coast - 2.2, x));
    return h;
  };
}

export function buildGround(k: Kit, mats: Materials, parent: THREE.Object3D): void {
  /* ---- terrain: one sheet, finer near the campus ---- */
  const SEG = 88;
  const warp = (u: number) => Math.sign(u) * (Math.abs(u) * 70 + Math.pow(Math.abs(u), 3.2) * 300);
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const c = new THREE.Color();
  for (let j = 0; j <= SEG; j++)
    for (let i = 0; i <= SEG; i++) {
      const x = warp((i / SEG) * 2 - 1);
      const z = warp((j / SEG) * 2 - 1) + 6;
      pos.push(x, k.heightAt(x, z), z);
      uv.push(x / 5, z / 5);
      tintAt(k, x, z, c);
      col.push(c.r, c.g, c.b);
    }
  for (let j = 0; j < SEG; j++)
    for (let i = 0; i < SEG; i++) {
      const a = j * (SEG + 1) + i;
      idx.push(a, a + SEG + 1, a + 1, a + 1, a + SEG + 1, a + SEG + 2);
    }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  tg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  tg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  tg.setIndex(idx);
  tg.computeVertexNormals();
  const terrain = new THREE.Mesh(tg, mats.terrain);
  terrain.name = 'terrain';
  terrain.receiveShadow = true;
  parent.add(terrain);
  // the walkable ground is one flat slab
  k.colliders.push(boxCollider(0, -0.5, 8, 160, 1, 140));

  /* ---- paving ---- */
  const flat = (b: Kit['slabs'], minX: number, maxX: number, minZ: number, maxZ: number, y: number, colour: number) => {
    const g = new THREE.PlaneGeometry(maxX - minX, maxZ - minZ);
    g.rotateX(-Math.PI / 2);
    b.add(place(g, (minX + maxX) / 2, y, (minZ + maxZ) / 2), colour);
  };
  const P = L.plaza;
  flat(k.slabs, P.minX, P.maxX, P.minZ, P.maxZ, 0.015, 0xffffff);
  // a darker border and a threshold at the doors
  for (const [a, b2, c2, d] of [
    [P.minX, P.minX + 0.6, P.minZ, P.maxZ],
    [P.maxX - 0.6, P.maxX, P.minZ, P.maxZ],
    [P.minX + 0.6, P.maxX - 0.6, P.maxZ - 0.6, P.maxZ],
    [-3.4, 3.4, P.minZ, P.minZ + 1.5],
  ] as const)
    flat(k.slabs, a, b2, c2, d, 0.021, 0xb7b3ac);
  const pr = L.promenade;
  flat(k.pavers, -39.6, 39.6, pr.minZ, pr.maxZ, 0.015, 0xffffff);
  const mp = L.mainPath;
  flat(k.pavers, mp.minX, mp.maxX, mp.minZ, 36.2, 0.015, 0xffffff);
  flat(k.pavers, L.garden.maxX, mp.minX, L.linkZ - 1.2, L.linkZ + 1.2, 0.015, 0xf4efe6);
  flat(k.pavers, mp.maxX, L.playground.minX, L.linkZ - 1.2, L.linkZ + 1.2, 0.015, 0xf4efe6);

  /* ---- kerbs: a low granite edge along every path ---- */
  const KERB = 0x8f8b85;
  const kerbX = (x0: number, x1: number, z: number) => k.stone.box(x1 - x0, 0.06, 0.14, (x0 + x1) / 2, 0.03, z, KERB);
  const kerbZ = (z0: number, z1: number, x: number) => k.stone.box(0.14, 0.06, z1 - z0, x, 0.03, (z0 + z1) / 2, KERB);
  kerbX(-39.6, P.minX, pr.minZ);
  kerbX(P.maxX, 39.6, pr.minZ);
  kerbX(-39.6, mp.minX, pr.maxZ);
  kerbX(mp.maxX, 39.6, pr.maxZ);
  for (const s of [-1, 1]) {
    kerbZ(pr.maxZ, L.linkZ - 1.2, s * mp.maxX);
    kerbZ(L.linkZ + 1.2, 36.2, s * mp.maxX);
    kerbZ(P.minZ, P.maxZ, s * P.maxX);
    for (const z of [L.linkZ - 1.2, L.linkZ + 1.2]) kerbX(s > 0 ? mp.maxX : L.garden.maxX, s > 0 ? L.playground.minX : mp.minX, z);
  }

  /* ---- reflecting pool on the plaza, with a small armillary sphere ---- */
  const pw = POOL.maxX - POOL.minX;
  const pd = POOL.maxZ - POOL.minZ;
  const pcx = (POOL.minX + POOL.maxX) / 2;
  const pcz = (POOL.minZ + POOL.maxZ) / 2;
  const RIM = 0xcdc8bc;
  k.stone.box(pw, 0.3, 0.34, pcx, 0.15, POOL.minZ + 0.17, RIM);
  k.stone.box(pw, 0.3, 0.34, pcx, 0.15, POOL.maxZ - 0.17, RIM);
  k.stone.box(0.34, 0.3, pd - 0.68, POOL.minX + 0.17, 0.15, pcz, RIM);
  k.stone.box(0.34, 0.3, pd - 0.68, POOL.maxX - 0.17, 0.15, pcz, RIM);
  flat(k.stone, POOL.minX + 0.3, POOL.maxX - 0.3, POOL.minZ + 0.3, POOL.maxZ - 0.3, 0.05, 0x4c5560);
  flat(k.water, POOL.minX + 0.3, POOL.maxX - 0.3, POOL.minZ + 0.3, POOL.maxZ - 0.3, 0.2, 0x3f6f7c);
  k.colliders.push(boxCollider(pcx, 0.45, pcz, pw, 0.9, pd));
  k.stone.box(0.7, 0.55, 0.7, pcx, 0.275, pcz, 0xb9b4a8);
  const BRASS = 0xc9a25a;
  for (const [rx, rz] of [[0, 0], [Math.PI / 2, 0], [Math.PI / 2 - 0.41, 0.3]] as const) {
    const ring = new THREE.TorusGeometry(0.62, 0.022, 6, 40);
    k.steel.add(place(ring, pcx, 1.32, pcz, rx, 0, rz), BRASS);
  }
  k.steel.add(place(new THREE.SphereGeometry(0.11, 12, 8), pcx, 1.32, pcz), BRASS);
  k.steel.beam([pcx, 0.55, pcz], [pcx, 0.72, pcz], 0.07, BRASS);
  k.steel.beam([pcx - 0.25, 0.68, pcz + 0.6], [pcx + 0.25, 1.96, pcz - 0.6], 0.025, BRASS);

  /* ---- the dock to the west: apron, quay wall and the sea ---- */
  k.stone.box(15, 0.3, 30, -49.5, -0.11, 2, 0xb6b1a6);
  k.stone.box(0.7, 3.8, 110, QUAY_X - 0.1, -1.65, 2, 0x9c978d);
  const sea = new THREE.PlaneGeometry(470, 900, 1, 1);
  sea.rotateX(-Math.PI / 2);
  k.water.add(place(sea, QUAY_X - 235, SEA_Y, 2), 0x2f6474);
}

/** Lawn tint: broad patches of lighter, darker and drier grass, drier still on the rise beyond the hedge. */
export function tintAt(k: Kit, x: number, z: number, out: THREE.Color): THREE.Color {
  const a = k.noise(x * 0.045, z * 0.045, 3);
  const b = k.noise(x * 0.012 + 9, z * 0.012 + 3, 2);
  const B = L.bounds;
  const outside = smooth(2, 40, Math.max(B.minX - x, 0, x - B.maxX, B.minZ - 12 - z, z - B.maxZ));
  const v = 0.84 + a * 0.3;
  const dry = smooth(0.5, 0.8, b) * 0.35 + outside * 0.3;
  return out.setRGB(v * (1 + dry * 0.5), v * (1 + dry * 0.12), v * (1 - dry * 0.25));
}
