// Planting for a part of the museum with ground of its own: the campus's plants (hedges, palms, small flowering
// trees) with a leaf batch, a bark batch and the instanced leaves, fronds, flowers and grass that go with them.
import * as THREE from 'three';
import { place } from '../../core/geo';
import { rng, TAU } from '../../core/math';
import type { Quality } from '../../core/types';
import { Batch, instanced, makeNoise, type Kit } from '../campus/base/kit';
import { frondGeometry, tuftGeometry } from '../campus/base/plants';
import type { Batches, HallCtx } from '../hall';

export interface Green {
  /** what the campus's plant builders are handed */
  kit: Kit;
  /** make the meshes and put them in a group; call once, when everything is planted */
  into(group: THREE.Object3D): void;
  setQuality(q: Quality): void;
}

export function makeGreen(h: HallCtx, b: Batches, name: string, colliders: THREE.BufferGeometry[], posts: THREE.Vector3[], seed: number, cast = true): Green {
  const rnd = rng(seed);
  const kit: Kit = {
    ctx: h.ctx,
    rnd,
    noise: makeNoise(seed),
    heightAt: () => 0,
    colliders,
    stone: b.stone,
    timber: b.timber,
    steel: b.steel,
    paint: b.paint,
    glass: b.glass,
    // (nothing planted here writes on the campus's sign texture)
    signs: b.paint,
    leaf: new Batch(`${name}-leaves`, h.mats.leafSolid, { uvScale: 1.3, cast }),
    leafLow: new Batch(`${name}-leaves-low`, h.mats.leafSolid, { uvScale: 1.3, cast: false }),
    bark: new Batch(`${name}-bark`, h.mats.bark, { cast }),
    slabs: b.slabs,
    pavers: b.pavers,
    water: new Batch(`${name}-water`, h.mats.water, { cast: false, receive: false, uvScale: 3 }),
    lamp: b.lamp,
    posts,
    cards: [],
    fronds: [],
    grass: [],
    flowers: [],
  };
  const made: { mesh: THREE.InstancedMesh; least: number }[] = [];
  /** the shrubs and hedges, in full and with fewer faces: one of the two is drawn */
  const leaves: { mesh: THREE.Object3D; low: boolean }[] = [];
  const thin = (q: Quality): void => {
    for (const l of leaves) l.mesh.visible = l.low === (q.name === 'low');
    for (const { mesh, least } of made) mesh.count = Math.floor(mesh.userData.full * (least + (1 - least) * q.density));
  };
  return {
    kit,
    into(group) {
      for (const batch of [kit.leaf, kit.leafLow!, kit.bark, kit.water]) {
        const mesh = batch.build();
        if (!mesh) continue;
        group.add(mesh);
        if (batch === kit.leaf || batch === kit.leafLow) leaves.push({ mesh, low: batch === kit.leafLow });
      }
      const add = (part: string, geo: () => THREE.BufferGeometry, mat: THREE.Material, list: Kit['cards'], least: number, o: { cast?: boolean; normals?: boolean } = {}): void => {
        if (!list.length) return;
        const mesh = instanced(`${name}-${part}`, geo(), mat, list, rnd, o);
        // one small part of the grounds, not the whole campus: left out when it is off the screen
        mesh.computeBoundingSphere();
        mesh.frustumCulled = true;
        if (part === 'fronds') mesh.customDepthMaterial = h.mats.frondDepth;
        made.push({ mesh, least });
        group.add(mesh);
      };
      add('leaf-cards', () => new THREE.PlaneGeometry(1, 1), h.mats.cards, kit.cards, 0.5, { normals: true });
      add('fronds', frondGeometry, h.mats.fronds, kit.fronds, 0.7, { cast });
      add('grass', tuftGeometry, h.mats.grass, kit.grass, 0);
      add('flowers', () => new THREE.PlaneGeometry(1, 1), h.mats.flowers, kit.flowers, 0.4);
      thin(h.ctx.quality);
    },
    setQuality: thin,
  };
}

const _q = new THREE.Quaternion();
const _e = new THREE.Euler();

/** One flower head lying on a bed. */
export function bloom(k: Kit, x: number, y: number, z: number, size: number, colour: number): void {
  const R = k.rnd;
  const s = size * (0.75 + R() * 0.5);
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(-Math.PI / 2 + 0.25 + R() * 0.8, R() * TAU, 0, 'YXZ')), new THREE.Vector3(s, s, s));
  k.flowers.push({ m, c: new THREE.Color(colour).multiplyScalar(0.85 + R() * 0.3) });
}

/** One card of leaves in a low bed. */
export function sprig(k: Kit, x: number, y: number, z: number, size: number): void {
  const R = k.rnd;
  const s = size * (0.8 + R() * 0.5);
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(R() * TAU, R() * TAU, R() * TAU)), new THREE.Vector3(s, s, s));
  const t = 0.8 + R() * 0.4;
  k.cards.push({ m, c: new THREE.Color(t * 0.95, t, t * 0.8), n: new THREE.Vector3((R() - 0.5) * 0.6, 1, (R() - 0.5) * 0.6).normalize() });
}

/** A rounded shrub. */
export function shrub(k: Kit, x: number, y: number, z: number, r: number): void {
  const tone = 0.85 + k.rnd() * 0.3;
  const turn = k.rnd() * TAU;
  const ball = (to: Batch | undefined, round: number, up: number): void => {
    to?.add(place(new THREE.SphereGeometry(1, round, up), x, y + r * 0.55, z, 0, turn, 0, [r, r * 0.8, r]), 0xffffff, 'box', (v, c) => {
      c.setRGB(tone * 0.9, tone, tone * 0.8).multiplyScalar(0.5 + 0.5 * THREE.MathUtils.smoothstep(v.y, y, y + r * 1.2));
    });
  };
  ball(k.leaf, 10, 7);
  ball(k.leafLow, 7, 5);
  for (let i = 0; i < 14; i++) {
    const a = k.rnd() * TAU;
    const e = k.rnd() * 1.2;
    sprig(k, x + Math.cos(a) * Math.cos(e) * r, y + r * (0.5 + 0.8 * Math.sin(e)), z + Math.sin(a) * Math.cos(e) * r, 0.5);
  }
}

/** A tall, narrow tree, as they stand along many roads in Singapore. */
export function mast(k: Kit, x: number, z: number, size: number): void {
  const profile = [[0.05, 0.45], [0.75, 0.9], [1.08, 2.6], [1.02, 5.2], [0.74, 7.1], [0.32, 8.3], [0, 8.8]] as const;
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 9);
  const tone = 0.8 + k.rnd() * 0.25;
  place(g, x, 0, z, 0, k.rnd() * TAU, 0, size);
  for (const to of [k.leaf, k.leafLow])
    to?.add(g, 0xffffff, 'box', (v, c) => {
      c.setRGB(tone * 0.86, tone, tone * 0.82).multiplyScalar(0.55 + 0.45 * THREE.MathUtils.smoothstep(v.y, 0, 4));
    });
  k.bark.cyl(0.1, 0.15, 0.9, x, 0, z, 0x8a7460, 6);
}

/** Tufts of grass scattered over a lawn: `inside` says where the lawn is. */
export function tufts(k: Kit, area: { minX: number; maxX: number; minZ: number; maxZ: number }, inside: (x: number, z: number) => boolean, step = 0.45): void {
  const R = k.rnd;
  for (let z = area.minZ; z < area.maxZ; z += step)
    for (let x = area.minX; x < area.maxX; x += step) {
      const px = x + (R() - 0.5) * step;
      const pz = z + (R() - 0.5) * step;
      if (!inside(px, pz)) continue;
      const s = 0.9 + R() * 0.6;
      const m = new THREE.Matrix4().compose(new THREE.Vector3(px, -0.01, pz), _q.setFromEuler(_e.set((R() - 0.5) * 0.2, R() * TAU, (R() - 0.5) * 0.2)), new THREE.Vector3(s * 1.1, s, s * 1.1));
      const t = 0.85 + R() * 0.3;
      k.grass.push({ m, c: new THREE.Color(t, t, t * 0.92) });
    }
}
