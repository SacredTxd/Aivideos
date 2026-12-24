// Everything that grows on the beach: coconut palms that lean to the sea, sea almonds with their branches in tiers, low
// sea lettuce and creeping beach morning glory where the sand ends, grass on the dunes, and the wood behind it all.
// The palms' fronds, the leaves and the grass blow in the beach's own wind (see breeze.ts).
import * as THREE from 'three';
import { cylinderCollider, place } from '../../core/geo';
import { clamp, rng, smooth, TAU } from '../../core/math';
import type { Quality } from '../../core/types';
import { crownShape } from '../camp/trees';
import { tintAt } from '../campus/base/ground';
import { Batch, foliageMaterial, instanced, scaleUV, type Inst, type Kit } from '../campus/base/kit';
import { frondGeometry, tuftGeometry } from '../campus/base/plants';
import type { HallCtx } from '../hall';
import { blowMaterial } from './breeze';
import { AREA, WALK } from './layout';
import { bareSand, shoreX } from './shore';
import { groundY, noise } from './terrain';
import { offTrack } from './walk';

const UP = new THREE.Vector3(0, 1, 0);

export interface Plants {
  /** seen from afar */
  tall: THREE.Group;
  /** the low growth, only drawn from nearby */
  low: THREE.Group;
  setQuality(q: Quality): void;
  /** from far off, plainer crowns with fewer leaves */
  setFar(far: boolean): void;
  dispose(): void;
}

/** the coconut palms: x, z, height, which way the trunk leans (degrees from west, positive to the south) and how far */
export const PALMS: [number, number, number, number, number][] = [
  // by the end of the boardwalk and the groyne
  [-42.4, 101.2, 7.6, 12, 2.4],
  [-43.9, 100.0, 6.2, -20, 2.0],
  [-53.4, 99.0, 7.0, 10, 2.8],
  // where the beach walk comes out on the sand
  [-41.6, 109.2, 8.2, 8, 2.3],
  [-42.6, 122.6, 7.6, -10, 2.0],
  // two that stand by themselves, far out on the sand, and lean over the water
  [-54.6, 115.4, 6.6, -14, 3.6],
  [-56.8, 136.2, 7.4, 16, 4.0],
  [-56.2, 133.6, 5.6, -6, 2.8],
  // the grove at the south end
  [-52.0, 146.2, 7.8, 4, 3.2],
  [-55.6, 147.4, 6.4, 18, 3.4],
  [-47.2, 145.6, 8.4, -6, 2.4],
  [-42.6, 144.0, 7.2, 10, 1.8],
];
/** the hammock hangs between these two */
export const HAMMOCK = [10, 11] as const;

export function buildPlants(h: HallCtx, colliders: THREE.BufferGeometry[]): Plants {
  const { ctx, mats } = h;
  const R = rng(19019);
  const tall = new THREE.Group();
  tall.name = 'beach-plants';
  const low = new THREE.Group();
  low.name = 'beach-low-plants';
  const bark = new Batch('beach-bark', mats.bark);
  const leaf = new Batch('beach-leaves', mats.leafSolid, { uvScale: 1.3 });
  const fronds: Inst[] = [];
  const cards: Inst[] = [];
  /** the leaves of the shrubs and creepers: only seen from nearby */
  const lowCards: Inst[] = [];
  const crowns: Inst[] = [];
  const grass: Inst[] = [];
  const flowers: Inst[] = [];
  const creepers: Inst[] = [];
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  const limb = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, colour: THREE.ColorRepresentation, sides = 7): void => {
    const d = b.clone().sub(a);
    const len = d.length();
    const g = scaleUV(new THREE.CylinderGeometry(r1, r0, len, sides, 1, true), 2, len / 1.6);
    g.applyQuaternion(q.setFromUnitVectors(UP, d.normalize()));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    bark.add(g, colour, 'keep');
  };
  /** a smooth, lumpy mass of leaves, darker underneath */
  const mass = (x: number, y: number, z: number, rx: number, ry: number, rz: number, round: number, up: number, colour: THREE.Color): void => {
    const g = new THREE.SphereGeometry(1, round, up);
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = 0.78 + noise(v.x * 1.7 + x * 0.37 + 20, v.y * 1.7 + v.z * 1.9 + z * 0.37 + 20, 2) * 0.44;
      p.setXYZ(i, v.x * k * rx, v.y * k * ry, v.z * k * rz);
      v.set(v.x / rx, v.y / ry, v.z / rz).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
    leaf.add(g.translate(x, y, z), 0xffffff, 'box', (at, c) => c.copy(colour).multiplyScalar(0.42 + 0.58 * smooth(-0.9, 0.7, (at.y - y) / ry)));
  };
  const card = (at: THREE.Vector3, size: number, c: THREE.Color, n: THREE.Vector3, into = cards): void => {
    into.push({ m: new THREE.Matrix4().compose(at, q.setFromEuler(e.set(R() * TAU, R() * TAU, R() * TAU)), v3(size, size, size)), c, n });
  };

  /* ---- coconut palms ---- */
  const coconut = (x: number, z: number, height: number, degrees: number, lean: number, near: boolean): THREE.Vector3 => {
    const y0 = groundY(x, z);
    const a = Math.PI + (degrees * Math.PI) / 180;
    // the trunk leaves the ground at a slant and straightens as it climbs
    const at = (t: number) => v3(x + Math.cos(a) * lean * Math.pow(t, 0.8), y0 - 0.15 + height * Math.pow(t, 1.12), z - Math.sin(a) * lean * Math.pow(t, 0.8));
    const SEG = near ? 11 : 4;
    for (let i = 0; i < SEG; i++) {
      const r = (t: number) => 0.15 + 0.13 * Math.pow(1 - t, 6) - 0.035 * t;
      // rings where old fronds have dropped off: each piece a little wider at its top than the next at its foot
      limb(at(i / SEG), at((i + 1) / SEG), r(i / SEG), r((i + 1) / SEG) + 0.012, [0xb9ab97, 0xa4957f, 0xc4b7a3][i % 3], near ? 9 : 5);
    }
    const top = at(1);
    const n = near ? 19 : 12;
    for (let i = 0; i < n; i++) {
      const k = i / n;
      const s = (1.02 + R() * 0.24) * (0.9 + height * 0.02);
      const m = new THREE.Matrix4().compose(v3(top.x, top.y + 0.12, top.z), q.setFromEuler(e.set(0.18 + k * 1.75 + (R() - 0.5) * 0.18, k * TAU * 2.4 + R() * 0.35, 0, 'YXZ')), v3(s, s * (1 + R() * 0.12), s));
      const t = 0.86 + R() * 0.3 - k * 0.2;
      // the oldest, lowest fronds are turning brown
      const old = near && k > 0.9 ? 1 : 0;
      fronds.push({ m, c: old ? new THREE.Color(1.25, 0.86, 0.42).multiplyScalar(0.8) : new THREE.Color(t * 1.02, t, t * 0.72) });
    }
    mass(top.x, top.y + 0.12, top.z, 0.26, 0.42, 0.26, 6, 4, new THREE.Color(0.75, 0.8, 0.4));
    if (near) {
      for (let i = 0; i < 7; i++) {
        const b = R() * TAU;
        bark.add(place(new THREE.SphereGeometry(0.14, 7, 5), top.x + Math.cos(b) * 0.27, top.y - 0.12 - R() * 0.2, top.z + Math.sin(b) * 0.27, 0, 0, 0, [1, 1.2, 1]), [0x9fae52, 0xb7a45a, 0x8a6b3c][i % 3]);
      }
      // (as far up as anyone can bump into it, the trunk leans: three short posts)
      for (const t of [0.02, 0.16, 0.3]) colliders.push(cylinderCollider(at(t).x, at(t).z, 0.24, 1.7, at(t).y));
    }
    return top;
  };
  for (const [x, z, height, a, lean] of PALMS) coconut(x, z, height, a, lean, true);

  /* ---- sea almonds: storeys of wide, nearly level branches ---- */
  const almond = (x: number, z: number, s: number): void => {
    const y0 = groundY(x, z);
    const BARK = 0x9b8d7c;
    const top = v3(x + 0.25 * s, y0 + 6.3 * s, z - 0.1 * s);
    limb(v3(x, y0 - 0.2, z), v3(x + 0.1, y0 + 0.5 * s, z), 0.36 * s, 0.25 * s, BARK, 9);
    limb(v3(x + 0.1, y0 + 0.4 * s, z), top, 0.25 * s, 0.07 * s, BARK, 8);
    for (const [i, [y, r, n]] of ([[2.7, 3.5, 7], [4.15, 2.9, 6], [5.4, 2.0, 5], [6.3, 0.9, 3]] as const).entries()) {
      const a0 = R() * TAU;
      for (let j = 0; j < n; j++) {
        const a = a0 + (j / n) * TAU + (R() - 0.5) * 0.4;
        const rr = r * s * (0.86 + R() * 0.28);
        const k = y / 6.3;
        const from = v3(x + 0.1 + 0.15 * k * s, y0 + (y - 0.25) * s, z - 0.1 * k * s);
        const tip = v3(from.x + Math.cos(a) * rr, y0 + (y + 0.12 + R() * 0.2) * s, from.z + Math.sin(a) * rr);
        limb(from, tip, 0.075 * s, 0.02 * s, BARK, 5);
        // some leaves have turned red, as they do before they fall
        const red = R() < 0.16;
        const tone = 0.86 + R() * 0.26;
        const colour = red ? new THREE.Color(1.7, 0.62, 0.3) : new THREE.Color(tone * 1.02, tone * 1.06, tone * 0.7);
        for (const [d, w] of [[0.94, 0.95], [0.56, 0.9]] as const) {
          if (i === 3 && d < 0.6) continue;
          const c = from.clone().lerp(tip, d);
          mass(c.x, c.y + 0.14 * s, c.z, w * 0.7 * s, 0.24 * s, w * 0.7 * s, 7, 4, (red && d < 0.6 ? new THREE.Color(tone, tone * 1.05, tone * 0.72) : colour.clone()).multiplyScalar(1.25));
          for (let m = 0; m < 17; m++) {
            // over the top, round the rim and hanging a little below it, so that no smooth outline is left
            const b = R() * TAU;
            const out = m < 8 ? Math.sqrt(R()) * 0.75 : 0.72 + R() * 0.5;
            const d2 = out * w * s;
            const shade = (0.78 + R() * 0.4) * (m < 8 ? 1.05 : 0.9);
            const lift = m < 8 ? 0.2 + R() * 0.24 : -0.08 + R() * 0.3;
            card(v3(c.x + Math.cos(b) * d2, c.y + lift * s, c.z + Math.sin(b) * d2), (0.7 + R() * 0.45) * s, colour.clone().multiplyScalar(shade), v3(Math.cos(b) * out * 0.6, 1, Math.sin(b) * out * 0.6).normalize());
          }
        }
      }
    }
    colliders.push(cylinderCollider(x, z, 0.36 * s, 3, y0));
  };
  almond(-41.2, 130.6, 1.0);
  almond(-40.6, 150.0, 1.1);
  // (well to the side of the boardwalk, so that its leaves do not hang before the camera of whoever comes down it)
  almond(-52.8, 98.5, 0.8);

  /* ---- the wood behind the beach walk and on the headland ---- */
  const tree = (x: number, z: number, s: number): void => {
    const y0 = groundY(x, z);
    const top = v3(x + (R() - 0.5) * 0.8, y0 + 4.6 * s, z + (R() - 0.5) * 0.8);
    limb(v3(x, y0 - 0.3, z), top, 0.32 * s, 0.18 * s, new THREE.Color(0xa0958a).multiplyScalar(0.8 + R() * 0.3), 5);
    const tone = 0.74 + R() * 0.32;
    const two = R() < 0.5;
    for (let i = 0; i < (two ? 2 : 1); i++) {
      const a = R() * TAU;
      const rx = (2.3 + R() * 0.8) * s;
      crowns.push({ m: new THREE.Matrix4().compose(v3(top.x + Math.cos(a) * i * 1.8 * s, y0 + (6.2 + i * 1.1) * s, top.z + Math.sin(a) * i * 1.8 * s), q.setFromEuler(e.set(0, R() * TAU, 0)), v3(rx, (1.8 + R() * 0.5) * s, rx)), c: new THREE.Color(tone, tone, tone * 0.86) });
      const at = v3(top.x + Math.cos(a) * i * 1.8 * s, y0 + (6.2 + i * 1.1) * s, top.z + Math.sin(a) * i * 1.8 * s);
      for (let m = 0; m < 20; m++) {
        const [b, up] = [R() * TAU, 1 - R() * 1.45];
        const flat = Math.sqrt(Math.max(0, 1 - up * up));
        const dir = v3(Math.cos(b) * flat, up, Math.sin(b) * flat);
        const k = (0.62 + 0.4 * smooth(-0.6, 0.8, up)) * tone * (0.95 + R() * 0.3);
        card(v3(at.x + dir.x * rx, at.y + dir.y * 2 * s, at.z + dir.z * rx), 1.5 * s, new THREE.Color(k, k * 1.04, k * 0.8), dir.multiplyScalar(0.7).add(UP).normalize());
      }
    }
  };
  const bush = (x: number, z: number, s: number, tone = 0.8 + R() * 0.3): void => {
    crowns.push({ m: new THREE.Matrix4().compose(v3(x, groundY(x, z) + s * 0.34, z), q.setFromEuler(e.set(0, R() * TAU, 0)), v3(s, s * 0.72, s * (0.85 + R() * 0.3))), c: new THREE.Color(tone, tone * 1.03, tone * 0.72) });
  };
  for (let i = 0, made = 0; i < 300 && made < 27; i++) {
    const x = -31 + R() * 66;
    const z = 126.5 + Math.pow(R(), 1.3) * 36;
    if (R() < 0.3) coconut(x, z, 7 + R() * 2.4, R() * 360, 0.8 + R(), false);
    else tree(x, z, 0.85 + R() * 0.4);
    made++;
  }
  for (const [x, z, s] of [[-52, 160, 0.9], [-62, 163, 0.75], [-44, 157, 1.0], [-34, 160, 1.0], [-71, 169, 0.7]] as const) tree(x, z, s);
  for (const [x, z] of [[-58, 157], [-48.5, 163], [-39, 156]] as const) coconut(x, z, 7.5 + R() * 1.5, -10 + R() * 40, 2.2, false);
  for (let i = 0; i < 30; i++) {
    const x = -78 + R() * 44;
    const z = 154.6 + R() * 14;
    if (x > shoreX(z) + 12) bush(x, z, 0.6 + R() * 0.9);
  }

  /* ---- sea lettuce: low, light green shrubs along the back of the beach and beside the walk ---- */
  const lettuce = (x: number, z: number, s: number): void => {
    const y = groundY(x, z);
    const tone = 0.95 + R() * 0.3;
    const c = new THREE.Color(tone * 1.12, tone * 1.18, tone * 0.62);
    mass(x, y + s * 0.34, z, s * 0.8, s * 0.5, s * (0.68 + R() * 0.24), 6, 4, c.clone().multiplyScalar(1.15));
    for (let i = 0; i < 20; i++) {
      // over the top and down the sides to the ground
      const a = R() * TAU;
      const d = Math.sqrt(R());
      card(v3(x + Math.cos(a) * s * 0.95 * d, y + s * (0.12 + 0.8 * Math.sqrt(1 - 0.92 * d * d)), z + Math.sin(a) * s * 0.95 * d), (0.4 + R() * 0.3) * (0.6 + 0.6 * s), c.clone().multiplyScalar(0.8 + R() * 0.3), v3(Math.cos(a) * d * 0.6, 1, Math.sin(a) * d * 0.6).normalize(), lowCards);
    }
  };
  // (along the outer edge they grow close, in front of the rope fence that closes it)
  for (let z = 122.6; z < 151.6; z += 1.15) lettuce(AREA.maxX - 0.75 + (R() - 0.5) * 0.7, z, 0.62 + R() * 0.42);
  for (let x = -55; x < -38; x += 1.3) lettuce(x, AREA.maxZ - 0.6 + (R() - 0.5) * 0.7, 0.55 + R() * 0.45);
  for (const [x, z, s] of [[-40.4, 124.6, 0.7], [-41.0, 126.2, 0.55], [-40.2, 134.8, 0.8], [-41.3, 137.6, 0.6], [-40.5, 140.9, 0.75], [-41.1, 104.0, 0.5], [-40.6, 105.5, 0.62], [-49.4, 149.4, 0.6], [-53.4, 149.9, 0.7], [-45.3, 148.6, 0.55]] as const) lettuce(x, z, s);
  for (let x = -33; x < 37; x += 3.1) {
    // both sides of the beach walk, with gaps
    if (R() < 0.62) lettuce(x + R() * 1.4, WALK.maxZ - 0.9 - R() * 0.7, 0.45 + R() * 0.45);
    if (R() < 0.4) lettuce(x + R() * 1.4, WALK.minZ + 0.7 + R() * 0.5, 0.4 + R() * 0.3);
  }

  /* ---- grass on the dunes and where the lawn runs out on the sand ---- */
  const c = new THREE.Color();
  const bed = { noise } as Kit;
  for (let z = 96.9; z < 153.5; z += 0.46)
    for (let x = -58; x < -33.4; x += 0.46) {
      const px = x + (R() - 0.5) * 0.5;
      const pz = z + (R() - 0.5) * 0.5;
      const bare = bareSand(px, pz, noise);
      const path = Math.max(smooth(3.3, 2.5, Math.abs(pz - 113) + Math.max(0, -44 - px)), px > -39.2 && px < -36.2 && pz < 101.4 ? 1 : 0);
      if (bare > 0.86 || path > 0.4 || px < shoreX(pz) + 9.5) continue;
      // thick on the crest, thinner on the lawn and far out on the sand
      const want = bare > 0.12 ? 0.5 * smooth(0.86, 0.4, bare) + 0.12 : 0.34;
      if (R() > want) continue;
      const dune = smooth(0.25, 0.75, groundY(px, pz)) + (bare > 0.2 ? 0.55 : 0);
      const s = (0.95 + R() * 0.7) * (1 + dune * 0.55);
      const m = new THREE.Matrix4().compose(v3(px, groundY(px, pz) - 0.02, pz), q.setFromEuler(e.set((R() - 0.5) * 0.25, R() * TAU, (R() - 0.5) * 0.25)), v3(s, s * (1 + dune * 0.6), s));
      tintAt(bed, px, pz, c).multiplyScalar(0.9 + R() * 0.3);
      // paler and drier than the lawn's
      c.lerp(new THREE.Color(1.75, 1.5, 0.95), clamp(dune * 0.45, 0, 0.6));
      grass.push({ m, c: c.clone() });
    }

  // tufts along both edges of the track behind the launch pad
  for (let x = -34; x < 38.5; x += 0.17) {
    const z = 113 + (R() < 0.5 ? -1 : 1) * (0.9 + R() * 1.6);
    const d = offTrack(x, z);
    if (d < -0.12 || d > 0.5 + R() * 0.5) continue;
    const s = 0.7 + R() * 0.7;
    tintAt(bed, x, z, c).multiplyScalar(0.92 + R() * 0.3);
    c.lerp(new THREE.Color(1.75, 1.5, 0.95), 0.25 * smooth(20, -30, x));
    grass.push({ m: new THREE.Matrix4().compose(v3(x, groundY(x, z) - 0.02, z), q.setFromEuler(e.set((R() - 0.5) * 0.25, R() * TAU, (R() - 0.5) * 0.25)), v3(s, s, s)), c: c.clone() });
  }

  /* ---- beach morning glory: creepers with round leaves and pink flowers that run out over the sand ---- */
  for (const [cx, cz, r] of [[-42.6, 123.4, 1.7], [-42.8, 128.2, 1.5], [-42.2, 135.2, 1.8], [-43.0, 147.6, 1.9], [-49.4, 147.9, 1.6], [-42.9, 103.7, 1.3], [-56.4, 149.6, 1.7], [-44.6, 98.2, 1.4], [-50.8, 97.8, 1.2]] as const) {
    for (let i = 0; i < 46 * r; i++) {
      // runners from the middle outwards
      const a = Math.floor(R() * 7) * (TAU / 7) + R() * 0.24 + cx;
      const d = Math.pow(R(), 0.75) * r * (0.8 + 0.4 * noise(a * 2, cz, 1));
      const [x, z] = [cx + Math.cos(a) * d, cz + Math.sin(a) * d];
      const s = 0.3 + R() * 0.22;
      const y = groundY(x, z);
      const t = 0.95 + R() * 0.4;
      creepers.push({ m: new THREE.Matrix4().compose(v3(x, y + 0.05 + R() * 0.07, z), q.setFromEuler(e.set(-Math.PI / 2 + (R() - 0.5) * 0.7, R() * TAU, 0, 'YXZ')), v3(s, s, s)), c: new THREE.Color(t * 0.9, t * 1.06, t * 0.72), n: UP });
      if (R() < 0.13) flowers.push({ m: new THREE.Matrix4().compose(v3(x, y + 0.17, z), q.setFromEuler(e.set(-Math.PI / 2 + (R() - 0.5) * 0.8, R() * TAU, 0, 'YXZ')), v3(0.15, 0.15, 0.15)), c: new THREE.Color(1.0, 0.42, 0.86) });
    }
  }
  lowCards.push(...creepers);

  /* ---- meshes: the leaves blow in the beach's wind, so their materials are its own ---- */
  const std = (m: THREE.MeshStandardMaterial) => m.map!;
  const frondMat = blowMaterial(foliageMaterial(ctx, std(mats.fronds), { normal: 'up', alphaTest: 0.35, roughness: 0.8 }), ctx, { amount: 1.0, from: -0.6, to: 3.6, flutter: 0.03 });
  const grassMat = blowMaterial(foliageMaterial(ctx, std(mats.grass), { normal: 'up', alphaTest: 0.35, roughness: 0.9 }), ctx, { amount: 0.14, from: 0.02, to: 0.24 });
  const frondMesh = instanced('beach-fronds', frondGeometry(), frondMat, fronds, R, { cast: true });
  frondMesh.customDepthMaterial = mats.frondDepth;
  const cardMesh = instanced('beach-leaf-cards', new THREE.PlaneGeometry(1, 1), mats.cards, cards, R, { normals: true });
  const lowCardMesh = instanced('beach-low-leaf-cards', new THREE.PlaneGeometry(1, 1), mats.cards, lowCards, R, { normals: true });
  const [fine, plain] = [crownShape(R, 1), crownShape(R, 0)];
  const crownMesh = instanced('beach-crowns', fine, mats.leafSolid, crowns, R, { receive: false });
  const grassMesh = instanced('beach-grass', tuftGeometry(), grassMat, grass, R);
  const flowerMesh = instanced('beach-flowers', new THREE.PlaneGeometry(1, 1), mats.flowers, flowers, R);
  for (const m of [frondMesh, cardMesh, lowCardMesh, crownMesh, grassMesh, flowerMesh]) {
    m.computeBoundingSphere();
    m.frustumCulled = true;
  }
  let masses: THREE.Mesh | null = null;
  for (const b of [bark, leaf]) {
    const mesh = b.build();
    if (mesh) tall.add(mesh);
    if (mesh && b === leaf) masses = mesh;
  }
  tall.add(frondMesh, crownMesh, cardMesh);
  low.add(lowCardMesh, grassMesh, flowerMesh);

  let now: Quality | null = null;
  let distant = false;
  const show = (): void => {
    if (!now) return;
    const d = now.density;
    const least = now.name === 'low';
    crownMesh.geometry = least || distant ? plain : fine;
    // (at low the trunks, branches and fronds are shade enough)
    if (masses) masses.castShadow = !least;
    frondMesh.count = Math.floor(fronds.length * (least ? 0.7 : 0.8 + 0.2 * d));
    cardMesh.count = Math.floor(cards.length * (0.45 + 0.55 * d) * (distant ? 0.5 : 1));
    lowCardMesh.count = Math.floor(lowCards.length * (0.3 + 0.7 * d));
    grassMesh.count = Math.floor(grass.length * (0.15 + 0.85 * d));
  };

  return {
    tall,
    low,
    setQuality(quality) {
      now = quality;
      show();
    },
    setFar(far) {
      distant = far;
      show();
    },
    dispose() {
      fine.dispose();
      plain.dispose();
      frondMat.dispose();
      grassMat.dispose();
    },
  };
}
