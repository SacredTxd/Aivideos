// The ground: lawn that rises beyond the museum's edge, the sea to the west, paving, kerbs and the reflecting pool.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import { lerp, smooth } from '../../../core/math';
import { LAYOUT } from '../layout';
import { tiled } from '../../tiles';
import { buildShore } from '../../beach/ground';
import { LAP, SHAPED, sandAt, shaped, shoreX } from '../../beach/shore';
import type { Kit } from './kit';
import type { Materials } from './materials';

const L = LAYOUT;
/**
 * Flat land: the campus and the dock apron to the west, the ground of the hangar
 * with the main building, the arrival plaza, the hotel and the camp south of it, the oceanarium's strip of quay, the launch pad, then the north concourse with the first row of halls and the avenue, the fun fair, and east of the
 * hangar the dome theatre with the flying field; and south of the launch pad the beach walk and the land behind the beach.
 * Each reaches past the walls that close it by more than a cell of the terrain sheet (8 m round the halls, where
 * the sheet is coarse), so that the rise beyond starts out of reach and never creeps over a hall's paving.
 */
const FLATS = [
  { minX: -57, maxX: 40, minZ: -33, maxZ: 36 },
  { minX: 38, maxX: 121, minZ: -33, maxZ: 129 },
  { minX: -57, maxX: -30, minZ: 34, maxZ: 104 },
  { minX: -44, maxX: 46, minZ: 34, maxZ: 113 },
  { minX: -57, maxX: 121, minZ: -113, maxZ: -31 },
  { minX: -28, maxX: 80, minZ: -185, maxZ: -105 },
  { minX: 112, maxX: 178, minZ: -76, maxZ: 64 },
  { minX: -57, maxX: 46, minZ: 96, maxZ: 125 },
  { minX: -57, maxX: -38, minZ: 96, maxZ: 146 },
];
/** the quay edge; the sea lies west of it */
export const QUAY_X: number = L.quayX;
export const SEA_Y = -0.9;
/** the quay runs straight between these. North of it the shore falls away to the west; south of it lies the beach (see beach/shore.ts) */
const QUAY_NORTH = -107;
const QUAY_SOUTH = 96;
/** the paved ways north of the campus */
const WAYS = [L.north.concourse, L.north.avenue, ...L.north.paths, L.northWalk, L.beachWalk, L.beachPath];
/** True on the ground of a hall or on the paved ways to it (with a margin in metres): no campus grass or trees grow there. */
export function onHallGround(x: number, z: number, margin = 0): boolean {
  return [...L.halls.map((h) => h.area), ...WAYS].some((a) => x > a.minX - margin && x < a.maxX + margin && z > a.minZ - margin && z < a.maxZ + margin);
}
export const POOL = { minX: -11.2, maxX: -6.2, minZ: -13.2, maxZ: -7.2 };

/** Ground height. Zero everywhere the player can walk. */
export function makeHeight(noise: (x: number, z: number, oct?: number) => number): (x: number, z: number) => number {
  return (x, z) => {
    let d = Infinity;
    for (const f of FLATS) d = Math.min(d, Math.hypot(Math.max(f.minX - x, 0, x - f.maxX), Math.max(f.minZ - z, 0, z - f.maxZ)));
    let h = smooth(2, 75, d) * (2.4 + 6 * noise(x * 0.016 + 40, z * 0.016 + 40));
    // the drop to the sea bed is inside the quay wall's thickness, so no bank shows at its foot
    if (z < QUAY_SOUTH) {
      const coast = QUAY_X - Math.max(0, QUAY_NORTH - z) * 0.8;
      return lerp(h, -3.4, smooth(coast - 0.05, coast - 0.4, x));
    }
    // the headland that closes the beach, and the shore beyond it
    const coast = shoreX(z);
    h += 2.7 * smooth(150, 160, z) * smooth(coast - 2, coast + 14, x) * smooth(-30, -46, x) * smooth(235, 185, z);
    h = lerp(h, -3.4, smooth(coast - 1, coast - 9, x));
    const beach = shaped(x, z);
    return beach > 0 ? lerp(h, sandAt(x, z, noise), beach) : h;
  };
}

export function buildGround(k: Kit, mats: Materials, parent: THREE.Object3D): void {
  /* ---- terrain: one sheet, in fine steps across the campus, coarse ones under the halls (whose own floors cover it) and growing ones out to the horizon ---- */
  const even = (a: number, b: number, step: number): number[] => {
    const n = Math.round((b - a) / step);
    return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  };
  /** nine widening cells from an edge out to the horizon */
  const outward = (edge: number, far: number): number[] => Array.from({ length: 9 }, (_, i) => edge + (far - edge) * Math.pow((i + 1) / 9, 2.2));
  // two lines close together at the quay make the drop to the sea bed a step, hidden in the quay wall
  // (and seven more over the water, for the beach and its headland)
  const xs = [...outward(-112, -400).reverse(), ...even(-112, QUAY_X - 0.4, 7.8), ...even(QUAY_X - 0.05, 40, 3.6), ...even(40, 178, 7.3).slice(1), ...outward(178, 440)];
  const zs = [...outward(-183, -440).reverse(), ...even(-183, -40, 7.2), ...even(-40, 40, 3.6).slice(1), ...even(40, 128, 7.333).slice(1), ...even(128, 176, 6).slice(1), ...outward(176, 460)];
  // (and two close together along the land edges of the beach's sheet of sand, so that the terrain dips under it at once)
  xs.push(SHAPED.maxX - 0.6, SHAPED.maxX - LAP);
  zs.push(SHAPED.minZ + LAP, SHAPED.minZ + 0.6, SHAPED.maxZ - 0.6, SHAPED.maxZ - LAP);
  for (const list of [xs, zs]) list.sort((a, b) => a - b);
  const NX = xs.length - 1;
  const NZ = zs.length - 1;
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const c = new THREE.Color();
  // under the beach's own sheet of sand the terrain lies lower, wherever the cells round a corner are all covered
  const S = SHAPED;
  const under = (i: number, j: number): boolean =>
    zs[j] > S.minZ + LAP && zs[j + 1] <= S.maxZ && xs[i] > S.minX && (xs[i] < QUAY_X || (zs[j - 1] >= S.minZ && xs[i + 1] <= S.maxX));
  zs.forEach((z, j) =>
    xs.forEach((x, i) => {
      pos.push(x, k.heightAt(x, z) - (under(i, j) ? 0.4 : 0), z);
      uv.push(x / 5, z / 5);
      tintAt(k, x, z, c);
      col.push(c.r, c.g, c.b);
    }),
  );
  // cells that nobody can see are left out: those flat on the sea bed, under the solid sea, and those wholly under the sand
  const onBed = (i: number, j: number): boolean => pos[(j * (NX + 1) + i) * 3 + 1] < -3.39 && (xs[i] <= S.minX || zs[j] <= S.minZ || zs[j] >= S.maxZ);
  const hidden = (i: number, j: number): boolean => [onBed, under].some((f) => f(i, j) && f(i + 1, j) && f(i, j + 1) && f(i + 1, j + 1));
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      if (hidden(i, j)) continue;
      const a = j * (NX + 1) + i;
      idx.push(a, a + NX + 1, a + 1, a + 1, a + NX + 1, a + NX + 2);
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
  // (in tiles, so that the hills behind the camera are not sent to the graphics card)
  parent.add(tiled(terrain, 48).mesh);
  tg.dispose();
  // the walkable ground is one flat slab under the campus, every hall on land, the concourse, the avenue and the
  // fun fair. It stops at the quay: the dock and the mangrove build their own floors over the water, and the beach
  // slopes down into it.
  k.colliders.push(boxCollider(58.3, -0.5, -28, 231.4, 1, 306));
  const shore = buildShore(k.ctx, mats, k.noise, k.heightAt, (x, z, out) => tintAt(k, x, z, out));
  parent.add(shore.sand, shore.sea);
  k.colliders.push(...shore.colliders);

  /* ---- paving ---- */
  const flat = (b: Kit['slabs'], minX: number, maxX: number, minZ: number, maxZ: number, y: number, colour: number) => {
    const g = new THREE.PlaneGeometry(maxX - minX, maxZ - minZ);
    g.rotateX(-Math.PI / 2);
    b.add(place(g, (minX + maxX) / 2, y, (minZ + maxZ) / 2), colour);
  };
  const P = L.plaza;
  flat(k.slabs, P.minX, P.maxX, P.minZ, P.maxZ, 0.015, 0xffffff);
  // the broad walk north from it, under the arch to the concourse
  const nwk = L.northWalk;
  flat(k.slabs, nwk.minX, nwk.maxX, nwk.minZ, nwk.maxZ, 0.015, 0xffffff);
  // a darker border, open where that walk begins
  for (const [a, b2, c2, d] of [
    [P.minX, P.minX + 0.6, P.minZ, P.maxZ],
    [P.maxX - 0.6, P.maxX, P.minZ, P.maxZ],
    [P.minX + 0.6, P.maxX - 0.6, P.maxZ - 0.6, P.maxZ],
    [P.minX + 0.6, nwk.minX, P.minZ, P.minZ + 0.6],
    [nwk.maxX, P.maxX - 0.6, P.minZ, P.minZ + 0.6],
    [nwk.minX, nwk.minX + 0.5, nwk.minZ, P.minZ],
    [nwk.maxX - 0.5, nwk.maxX, nwk.minZ, P.minZ],
  ] as const)
    flat(k.slabs, a, b2, c2, d, 0.021, 0xb7b3ac);
  const pr = L.promenade;
  flat(k.pavers, -39.3, 39.3, pr.minZ, pr.maxZ, 0.015, 0xffffff);
  const mp = L.mainPath;
  flat(k.pavers, mp.minX, mp.maxX, mp.minZ, 35.3, 0.015, 0xffffff);
  flat(k.pavers, L.garden.maxX, mp.minX, L.linkZ - 1.2, L.linkZ + 1.2, 0.015, 0xf4efe6);
  flat(k.pavers, mp.maxX, L.playground.minX, L.linkZ - 1.2, L.linkZ + 1.2, 0.015, 0xf4efe6);
  // the way in from the main building's court
  const sw = L.southWalk;
  flat(k.pavers, sw.minX, 39.3, sw.minZ, sw.maxZ, 0.015, 0xf4efe6);
  // the court round the main building: the walk past its back doors, the paving before them, and the path round its west end
  const [cw, cs, cb] = [L.courtWalk, L.courtStep, L.courtPass];
  flat(k.pavers, cw.minX + 0.1, cw.maxX, cw.minZ, cw.maxZ, 0.015, 0xf4efe6);
  // …and on along the green to the hangar's side door
  const sd = L.shortcuts.hangar;
  flat(k.pavers, sd.minX, sd.maxX, sd.minZ, sd.maxZ, 0.014, 0xf4efe6);
  // …and from there to the dome theatre
  const dw = L.domeWalk;
  flat(k.pavers, dw.minX, dw.maxX, dw.minZ, dw.maxZ, 0.015, 0xf4efe6);
  flat(k.slabs, cs.minX, cs.maxX, cs.minZ, cs.maxZ, 0.013, 0xd8d4cb);
  flat(k.slabs, cb.minX, cb.maxX, cb.minZ, L.court.maxZ, 0.012, 0xd8d4cb);
  // the path to the Chinese medicine hall (its court is paved with the hall)
  const cp = L.courtPath;
  flat(k.pavers, cp.minX, cp.maxX, cp.minZ, cp.maxZ, 0.015, 0xf4efe6);
  // the two paths north (the concourse and the avenue are paved in north.ts)
  for (const r of L.north.paths) flat(k.pavers, r.minX, r.maxX, r.minZ, pr.minZ, 0.015, 0xffffff);

  /* ---- kerbs: a low granite edge along every path ---- */
  const KERB = 0x8f8b85;
  const kerbX = (x0: number, x1: number, z: number) => k.stone.box(x1 - x0, 0.06, 0.14, (x0 + x1) / 2, 0.03, z, KERB);
  const kerbZ = (z0: number, z1: number, x: number) => k.stone.box(0.14, 0.06, z1 - z0, x, 0.03, (z0 + z1) / 2, KERB);
  // (the north kerb of the promenade breaks where the two paths to the concourse leave it)
  const [nw, ne] = L.north.paths;
  kerbX(-39.3, nw.minX, pr.minZ);
  kerbX(nw.maxX, P.minX, pr.minZ);
  kerbX(P.maxX, ne.minX, pr.minZ);
  kerbX(ne.maxX, 39.3, pr.minZ);
  for (const r of L.north.paths) for (const x of [r.minX, r.maxX]) kerbZ(r.minZ, pr.minZ, x);
  kerbX(-39.3, mp.minX, pr.maxZ);
  kerbX(mp.maxX, 39.3, pr.maxZ);
  for (const s of [-1, 1]) {
    kerbZ(pr.maxZ, L.linkZ - 1.2, s * mp.maxX);
    if (s > 0) {
      kerbZ(L.linkZ + 1.2, sw.minZ, mp.maxX);
      kerbZ(sw.maxZ, 35.3, mp.maxX);
    } else {
      kerbZ(L.linkZ + 1.2, cp.minZ, mp.minX);
      kerbZ(cp.maxZ, 35.3, mp.minX);
    }
    kerbZ(P.minZ, P.maxZ, s * P.maxX);
    for (const z of [L.linkZ - 1.2, L.linkZ + 1.2]) kerbX(s > 0 ? mp.maxX : L.garden.maxX, s > 0 ? L.playground.minX : mp.minX, z);
  }

  for (const z of [cp.minZ, cp.maxZ]) kerbX(cp.minX, cp.maxX, z);
  for (const z of [sw.minZ, sw.maxZ]) kerbX(sw.minX, 39.3, z);
  // the court's paving
  kerbX(39.3, cw.maxX, cw.minZ);
  kerbX(39.3, cb.minX, cw.maxZ);
  kerbX(cb.maxX, cs.minX, cw.maxZ);
  kerbX(cs.maxX, cw.maxX, cw.maxZ);
  for (const z of [dw.minZ, dw.maxZ]) kerbX(dw.minX, dw.maxX, z);
  for (const x of [cs.minX, cs.maxX]) kerbZ(cs.minZ, cs.maxZ - 0.1, x);
  for (const x of [cb.minX, cb.maxX]) kerbZ(cb.minZ, L.court.maxZ, x);
  // the broad walk north
  for (const x of [nwk.minX, nwk.maxX]) kerbZ(nwk.minZ, nwk.maxZ, x);
  kerbX(P.minX, nwk.minX, P.minZ);
  kerbX(nwk.maxX, P.maxX, P.minZ);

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

  /* ---- the quay wall and the sea to the west; the dock itself belongs to the Deep sea dock hall ---- */
  // (it stands a kerb's height proud along the dock; north of the dock it is flush, where the concourse meets the mangrove deck)
  k.stone.box(0.7, 3.8, 128.4, QUAY_X - 0.1, -1.65, 32.2, 0x9c978d);
  k.stone.box(0.7, 3.55, 76, QUAY_X - 0.1, -1.78, -70, 0x9c978d);
  // the open sea, but for the bay of the beach, whose water is clear enough to see the sand through
  const [far, near, south] = [QUAY_X - 470, S.minX, S.maxZ - 1];
  for (const [x0, x1, z0, z1] of [[far, near, -448, 452], [near, QUAY_X, -448, S.minZ + 0.3], [near, QUAY_X, south, 452]])
    k.water.add(place(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), (x0 + x1) / 2, SEA_Y, (z0 + z1) / 2), 0x2f6474);
}

/** Lawn tint: broad patches of lighter, darker and drier grass, drier still on the rise beyond the museum's edge. */
export function tintAt(k: Kit, x: number, z: number, out: THREE.Color): THREE.Color {
  const a = k.noise(x * 0.045, z * 0.045, 3);
  const b = k.noise(x * 0.012 + 9, z * 0.012 + 3, 2);
  const B = L.bounds;
  const outside = smooth(2, 40, Math.max(B.minX - x, 0, x - B.maxX, B.minZ - z, z - B.maxZ));
  const v = 0.84 + a * 0.3;
  const dry = smooth(0.5, 0.8, b) * 0.35 + outside * 0.3;
  return out.setRGB(v * (1 + dry * 0.5), v * (1 + dry * 0.12), v * (1 - dry * 0.25));
}
