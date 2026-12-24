// The trees round the camp and on the rise beyond it, the bushes along the fence, and the grass between the paths.
// Every crown is the same lumpy mass of leaves, turned and stretched: a fine one inside the camp and a plain one beyond
// the fence. A gap to the south is left open: through it the singing station looks out at the rock face.
import * as THREE from 'three';
import { cylinderCollider, merge } from '../../core/geo';
import { clamp, rng, smooth, TAU } from '../../core/math';
import type { Quality } from '../../core/types';
import { makeHeight, tintAt } from '../campus/base/ground';
import { Batch, boxUV, instanced, scaleUV, type Inst, type Kit } from '../campus/base/kit';
import { frondGeometry, tuftGeometry } from '../campus/base/plants';
import { LAYOUT } from '../campus/layout';
import type { HallCtx } from '../hall';
import { ANCHORS, AREA, ECHO, HILL } from './layout';
import { groundAt, noise, offPath } from './land';

const UP = new THREE.Vector3(0, 1, 0);
const heightAt = makeHeight(noise);

/** One crown about 2 m across, round its own middle: a cluster of lumps, darker underneath. `fine` 2 is for near trees, 1 for far trees and bushes, and 0 for every tree at the lowest quality (560, 200 and 140 triangles). */
export function crownShape(R: () => number, fine: 0 | 1 | 2): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const lumps: [number, number, number, number][] = [[0, 0.12, 0, 0.78]];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + R() * 0.5;
    lumps.push([Math.cos(a) * 0.62, -0.16 + R() * 0.26, Math.sin(a) * 0.62, 0.44 + R() * 0.14]);
  }
  for (const [i, [x, y, z, r]] of lumps.entries()) {
    const g = new THREE.IcosahedronGeometry(1, fine === 2 || (fine === 1 && i === 0) ? 1 : 0);
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const v = new THREE.Vector3();
    for (let j = 0; j < p.count; j++) {
      v.fromBufferAttribute(p, j);
      const k = 0.82 + noise(v.x * 1.7 + x * 3 + 20, v.y * 1.7 + v.z * 1.9 + z * 3 + 20, 2) * 0.36;
      p.setXYZ(j, x + v.x * k * r, y + v.y * k * r * 0.8, z + v.z * k * r);
      // lit as one rounded mass
      v.set(p.getX(j), p.getY(j) * 1.3 + 0.25, p.getZ(j)).normalize();
      n.setXYZ(j, v.x, v.y, v.z);
    }
    parts.push(g);
  }
  const g = merge(parts);
  for (const x of parts) x.dispose();
  boxUV(g, 0.55);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const s = 0.4 + 0.6 * smooth(-0.55, 0.6, p.getY(i));
    col.set([s * 0.9, s, s * 0.8], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

export interface Trees {
  object: THREE.Group;
  /** the tufts of grass and the bushes, only drawn from inside the camp */
  low: THREE.Mesh[];
  setQuality(q: Quality): void;
  dispose(): void;
}

export function buildTrees(h: HallCtx, colliders: THREE.BufferGeometry[]): Trees {
  const R = rng(6120);
  const object = new THREE.Group();
  object.name = 'camp-trees';
  const bark = new Batch('camp-bark', h.mats.bark, { cast: false });
  const crowns: Inst[] = [];
  const farCrowns: Inst[] = [];
  const bushes: Inst[] = [];
  const cards: Inst[] = [];
  const fronds: Inst[] = [];
  const grass: Inst[] = [];
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();

  /** in the open gap to the south, with `pad` metres to spare */
  const inGap = (x: number, z: number, pad: number): boolean => z > 114 && Math.abs(x - ECHO.x) < 3 + ((z - 102) / 90) * 24 + pad;

  const limb = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, colour: THREE.ColorRepresentation, sides: number) => {
    const d = b.clone().sub(a);
    const len = d.length();
    const g = scaleUV(new THREE.CylinderGeometry(r1, r0, len, sides, 1, true), 2, len / 1.6);
    g.applyQuaternion(q.setFromUnitVectors(UP, d.normalize()));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    bark.add(g, colour, 'keep');
  };
  /** leaf cards over the surface of a crown, so that its outline is leafy */
  const leafy = (x: number, y: number, z: number, rx: number, ry: number, count: number, size: number, tone: number) => {
    for (let i = 0; i < count; i++) {
      const a = R() * TAU;
      const cy = 1 - R() * 1.5;
      const sr = Math.sqrt(Math.max(0, 1 - cy * cy));
      const dir = new THREE.Vector3(Math.cos(a) * sr, cy, Math.sin(a) * sr);
      const s = size * (0.75 + R() * 0.6);
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x + dir.x * rx, y + dir.y * ry, z + dir.z * rx), q.setFromEuler(e.set(R() * TAU, R() * TAU, R() * TAU)), new THREE.Vector3(s, s, s));
      const k = (0.6 + 0.4 * smooth(-0.6, 0.8, cy)) * (0.85 + R() * 0.3) * tone;
      cards.push({ m, c: new THREE.Color(k * (0.95 + R() * 0.2), k, k * (0.8 + R() * 0.15)), n: dir.clone().multiplyScalar(0.75).add(UP).normalize() });
    }
  };
  /** A forest tree: a straight trunk, two or three limbs and a crown of one or two masses. */
  const tree = (x: number, z: number, s: number, near: boolean) => {
    const y0 = Math.max(0, heightAt(x, z));
    const colour = new THREE.Color(0xa0958a).multiplyScalar(0.8 + R() * 0.3);
    const top = new THREE.Vector3(x + (R() - 0.5) * 0.8, y0 + 5.0 * s, z + (R() - 0.5) * 0.8);
    limb(new THREE.Vector3(x, y0 - 0.3, z), top, 0.34 * s, 0.2 * s, colour, near ? 8 : 5);
    const tone = 0.72 + R() * 0.34;
    const two = near || R() < 0.45;
    for (let i = 0; i < (two ? 2 : 1); i++) {
      const a = R() * TAU;
      const off = two ? 1.35 * s : 0;
      const c = new THREE.Vector3(top.x + Math.cos(a + i * 2.6) * off, y0 + (6.6 + i * 1.2 + R() * 0.5) * s, top.z + Math.sin(a + i * 2.6) * off);
      if (two) limb(top, c, 0.15 * s, 0.06 * s, colour, 5);
      const rx = (2.3 + R() * 0.7) * s;
      const ry = (1.75 + R() * 0.5) * s;
      const m = new THREE.Matrix4().compose(c, q.setFromEuler(e.set(0, R() * TAU, 0)), new THREE.Vector3(rx, ry, rx * (0.9 + R() * 0.2)));
      (near ? crowns : farCrowns).push({ m, c: new THREE.Color(tone * (0.95 + R() * 0.15), tone, tone * 0.92) });
      leafy(c.x, c.y, c.z, rx * 1.02, ry * 0.98, near ? 46 : 14, near ? 1.25 * s : 1.7 * s, tone * 1.1);
    }
    if (near) colliders.push(cylinderCollider(x, z, 0.36 * s, 3.2));
  };
  const palm = (x: number, z: number, height: number) => {
    const y0 = Math.max(0, heightAt(x, z));
    const lean = R() * TAU;
    const at = (t: number) => new THREE.Vector3(x + Math.cos(lean) * 0.9 * t * t, y0 + height * t, z + Math.sin(lean) * 0.9 * t * t);
    for (let i = 0; i < 3; i++) limb(at(i / 3), at((i + 1) / 3), 0.2 - i * 0.02, 0.18 - i * 0.02, 0xd3c8b6, 6);
    const top = at(1);
    top.y += 0.3;
    for (let i = 0; i < 13; i++) {
      const s = 0.9 + R() * 0.25;
      const m = new THREE.Matrix4().compose(top, q.setFromEuler(e.set(0.35 + (i / 13) * 1.5, (i / 13) * TAU * 2.4 + R() * 0.3, 0, 'YXZ')), new THREE.Vector3(s, s, s));
      const k = 0.8 + R() * 0.3 - (i / 13) * 0.16;
      fronds.push({ m, c: new THREE.Color(k, k, k * 0.9) });
    }
  };
  const bush = (x: number, z: number, s: number) => {
    const y = Math.max(0, heightAt(x, z));
    const tone = 0.7 + R() * 0.4;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y + s * 0.42, z), q.setFromEuler(e.set(0, R() * TAU, 0)), new THREE.Vector3(s, s * 0.8, s * (0.8 + R() * 0.4)));
    bushes.push({ m, c: new THREE.Color(tone * (0.9 + R() * 0.3), tone, tone * 0.85) });
  };

  /* ---- a few trees inside the camp, in its corners and between the tents: none near the hill, whose sky is kept open ---- */
  for (const [x, z, s] of [[41.6, 84.4, 0.95], [41.2, 98.2, 0.85], [43.4, 117.4, 1.0], [48.6, 117.6, 0.8], [58.6, 83.8, 0.75], [76.4, 118.4, 0.95], [82.2, 117.8, 0.8], [77.4, 84.0, 0.8]] as const) tree(x, z, s, true);

  /* ---- the wood beyond the fence, thinning out up the rise; the east side stays lower, where the stars come up ---- */
  let made = 0;
  for (let i = 0; i < 400 && made < 52; i++) {
    const a = -0.5 + R() * (Math.PI + 0.62);
    const d = 5 + Math.pow(R(), 1.4) * 40;
    // along the east side, the south side and the corner between them
    const ex = clamp(76 + Math.cos(a) * 200, AREA.minX, AREA.maxX);
    const ez = clamp(101 + Math.sin(a) * 200, AREA.minZ + 4, AREA.maxZ);
    const x = ex + Math.cos(a) * d + (R() - 0.5) * 14;
    const z = ez + Math.sin(a) * d + (R() - 0.5) * 14;
    if (x < AREA.maxX + 3 && z < AREA.maxZ + 3) continue;
    if (x < 36 || inGap(x, z, 4)) continue;
    const east = x > AREA.maxX + 2 && z < AREA.maxZ - 4;
    if (east && d < 14) continue;
    if (R() < 0.16) palm(x, z, 6 + R() * 2.5);
    else tree(x, z, (east ? 0.62 : 0.85) + R() * 0.4, false);
    made++;
  }

  /* ---- bushes along the fence ---- */
  const edge = (x: number, z: number) => {
    if (inGap(x, z, -4) && R() < 0.7) return;
    bush(x, z, 0.6 + R() * 0.75);
  };
  for (let x = AREA.minX - 0.5; x < AREA.maxX + 2; x += 1.9) edge(x + R(), AREA.maxZ + 0.9 + R() * 1.6);
  for (let z = AREA.minZ + 2; z < AREA.maxZ; z += 1.9) edge(AREA.maxX + 0.9 + R() * 1.6, z + R());
  for (let i = 0; i < 26; i++) {
    const [x, z] = i < 12 ? [AREA.minX + 1 + R() * 0.9, AREA.minZ + 3 + R() * 36] : [i < 18 ? AREA.minX + 2 + R() * 22 : 75 + R() * 36, AREA.minZ + 1 + R() * 0.8];
    // (clear of the paths, and of the beach walk's end)
    if (offPath(x, z) > 1 && !(x < AREA.minX + 2.5 && z > LAYOUT.beachWalk.minZ - 1)) bush(x, z, 0.4 + R() * 0.5);
  }

  /* ---- grass between the paths ---- */
  const c = new THREE.Color();
  const STEP = 0.72;
  for (let z = AREA.minZ + 0.6; z < AREA.maxZ; z += STEP)
    for (let x = AREA.minX + 0.6; x < AREA.maxX; x += STEP) {
      const px = x + (R() - 0.5) * STEP;
      const pz = z + (R() - 0.5) * STEP;
      if (offPath(px, pz) < 0.12) continue;
      const onHill = Math.hypot(px - HILL.x, pz - HILL.z);
      if (onHill < HILL.top) continue;
      if (Object.values(ANCHORS).some((a) => Math.hypot(px - a.x, pz - a.z) < 1.7)) continue;
      const tall = noise(px * 0.3, pz * 0.3, 2);
      if (tall < 0.34 && R() < 0.6) continue;
      const s = (1.0 + R() * 0.7) * (0.8 + tall * 0.7);
      const m = new THREE.Matrix4().compose(new THREE.Vector3(px, groundAt(px, pz) - 0.01, pz), q.setFromEuler(e.set((R() - 0.5) * 0.2, R() * TAU, (R() - 0.5) * 0.2)), new THREE.Vector3(s * 1.2, s, s * 1.2));
      tintAt({ noise } as Kit, px, pz, c).multiplyScalar(0.88 + R() * 0.3);
      grass.push({ m, c: c.clone() });
    }

  const full = crownShape(R, 2);
  const crownMesh = instanced('camp-crowns', full, h.mats.leafSolid, crowns, R, { receive: false });
  const plain = crownShape(R, 1);
  const least = crownShape(R, 0);
  const farMesh = instanced('camp-far-crowns', plain, h.mats.leafSolid, farCrowns, R, { receive: false });
  const bushMesh = instanced('camp-bushes', plain, h.mats.leafSolid, bushes, R, { receive: false });
  const cardMesh = instanced('camp-leaves', new THREE.PlaneGeometry(1, 1), h.mats.cards, cards, R, { normals: true });
  const frondMesh = instanced('camp-fronds', frondGeometry(), h.mats.fronds, fronds, R);
  const grassMesh = instanced('camp-grass', tuftGeometry(), h.mats.grass, grass, R);
  // the wood stands to one side of everything else: from most of the museum it is behind the camera
  for (const mesh of [crownMesh, farMesh, bushMesh, cardMesh, frondMesh, grassMesh]) mesh.frustumCulled = true;
  object.add(crownMesh, farMesh, cardMesh, frondMesh);
  const trunks = bark.build();
  if (trunks) object.add(trunks);

  return {
    object,
    low: [grassMesh, bushMesh],
    setQuality(quality) {
      const d = quality.density;
      const low = quality.name === 'low';
      crownMesh.geometry = low ? plain : full;
      farMesh.geometry = bushMesh.geometry = low ? least : plain;
      grassMesh.count = Math.floor(grass.length * d);
      cardMesh.count = Math.floor(cards.length * (0.25 + 0.75 * d));
      bushMesh.count = Math.floor(bushes.length * (low ? 0.15 : 0.4 + 0.6 * d));
      frondMesh.count = Math.floor(fronds.length * (low ? 0.6 : 0.7 + 0.3 * d));
    },
    dispose() {
      for (const g of [full, plain, least]) g.dispose();
    },
  };
}
