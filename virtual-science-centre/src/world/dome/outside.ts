// The dome theatre from outside: a white dome of three-cornered panels, the porch with the theatre's name over it, the paved
// forecourt with planting on both sides, and the board with the posters of the films.
import * as THREE from 'three';
import { boxCollider, place } from '../../core/geo';
import { rng, TAU } from '../../core/math';
import { drawPoster } from '../../films/posters';
import { PROGRAMME } from '../../films/programme';
import { FONT } from '../campus/base/signs';
import type { Batches } from '../hall';
import { lampPost } from '../hall';
import { glowAtNight } from '../night';
import type { Green } from '../gate/green';
import { bloom, mast, shrub } from '../gate/green';
import { AREA, DOME, DOOR, POSTERS } from './layout';

const WHITE = 0xf4f1ea;
const RED = 0x8c2f3c;
const DARK = 0x2a1a1f;
const BRASS = 0xd2a245;

/** The dome's skin: panels each of a slightly different white, a rib along every seam and a small lamp at every joint. */
export function buildSkin(b: Batches): void {
  const R = DOME.outer;
  const g = new THREE.IcosahedronGeometry(R, 6);
  const p = g.attributes.position;
  const rnd = rng(4021);
  const [A, B, C] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const middle = new THREE.Vector3();
  const porch = (v: THREE.Vector3): boolean => v.x < -11 && Math.abs(v.z) < DOOR.half + 0.75 && v.y < DOOR.height + 0.85;
  const at = (v: THREE.Vector3): [number, number, number] => [DOME.x + v.x, Math.max(0, v.y), DOME.z + v.z];
  const seams = new Map<string, [THREE.Vector3, THREE.Vector3]>();
  const key = (v: THREE.Vector3): string => `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`;
  const joints = new Map<string, THREE.Vector3>();
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    A.fromBufferAttribute(p, i);
    B.fromBufferAttribute(p, i + 1);
    C.fromBufferAttribute(p, i + 2);
    middle.copy(A).add(B).add(C).divideScalar(3);
    if (Math.max(A.y, B.y, C.y) <= 0.02 || porch(middle)) continue;
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([...at(A), ...at(B), ...at(C)], 3));
    b.paint.add(tri, c.set(WHITE).multiplyScalar(0.9 + 0.1 * rnd()).getHex());
    for (const [u, v] of [[A, B], [B, C], [C, A]] as const) {
      if (u.y < -0.02 && v.y < -0.02) continue;
      const k = [key(u), key(v)].sort().join('|');
      if (!seams.has(k)) seams.set(k, [u.clone(), v.clone()]);
    }
    for (const v of [A, B, C]) if (v.y > 0.4) joints.set(key(v), v.clone());
  }
  // a rib is a flat strip just off the skin
  const [along, side, out] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const strip = (u: THREE.Vector3, v: THREE.Vector3, wide: number, lift: number): THREE.BufferGeometry => {
    along.subVectors(v, u);
    out.addVectors(u, v).normalize();
    side.crossVectors(along, out).setLength(wide / 2);
    const q = [u.clone().sub(side), v.clone().sub(side), v.clone().add(side), u.clone().add(side)].map((w) => at(w.addScaledVector(out, lift)));
    const s = new THREE.BufferGeometry();
    s.setAttribute('position', new THREE.Float32BufferAttribute([...q[0], ...q[2], ...q[1], ...q[0], ...q[3], ...q[2]], 3));
    return s;
  };
  for (const [u, v] of seams.values()) b.steel.add(strip(u, v, 0.09, 0.03), 0xb9b5ae);
  for (const v of joints.values()) {
    out.copy(v).normalize();
    side.set(-out.z, 0, out.x).setLength(0.09);
    if (side.lengthSq() < 1e-6) continue;
    b.lamp.add(strip(v.clone().sub(side), v.clone().add(side), 0.18, 0.05), 0xfff4e0);
  }
  g.dispose();
  // the foot of the dome: a dark ring that hides the cut
  for (let i = 0; i < 72; i++) {
    const a = ((i + 0.5) / 72) * TAU;
    const x = Math.cos(a) * (R + 0.02);
    const z = Math.sin(a) * (R + 0.02);
    if (x < -11 && Math.abs(z) < DOOR.half + 0.7) continue;
    b.stone.box(0.3, 0.42, ((R + 0.1) * TAU) / 72 + 0.03, DOME.x + x, 0.21, DOME.z + z, 0x4a3a3c, -a);
  }
}

/** The porch: two thick side walls and a deep head over the doors, with a passage into the hall. */
export function buildPorch(b: Batches, colliders: THREE.BufferGeometry[]): void {
  const { half, height, porch, wall } = DOOR;
  const Z = DOME.z;
  const long = wall - porch;
  const mid = (wall + porch) / 2;
  for (const s of [-1, 1]) {
    b.paint.box(long, height, 0.62, mid, height / 2, Z + s * (half + 0.31), RED);
    b.steel.box(0.08, height, 0.7, porch - 0.02, height / 2, Z + s * (half + 0.31), BRASS);
    colliders.push(boxCollider(mid, 2.4, Z + s * (half + 0.31), long, 4.8, 0.62));
    // a warm strip of light along the foot and the head of each wall
    b.lamp.box(long - 0.2, 0.05, 0.03, mid, height - 0.12, Z + s * (half - 0.02), 0xffe2b0);
    b.lamp.box(long - 0.2, 0.04, 0.03, mid, 0.14, Z + s * (half - 0.02), 0xffe2b0);
  }
  b.paint.box(long + 0.5, 1.15, half * 2 + 1.7, mid - 0.25, height + 0.575, Z, RED);
  b.steel.box(long + 0.6, 0.08, half * 2 + 1.8, mid - 0.25, height + 1.17, Z, BRASS);
  b.steel.box(0.06, 0.07, half * 2 + 1.72, porch - 0.52, height + 0.04, Z, BRASS);
  colliders.push(boxCollider(mid - 0.25, height + 0.6, Z, long + 0.5, 1.2, half * 2 + 1.7));
  // the floor of the passage, on into the hall, and the carpet that leads in
  b.paint.box(wall + 0.6 - porch, 0.03, half * 2 + 0.1, (wall + 0.6 + porch) / 2, 0.04, Z, 0x4a1a24);
  b.paint.box(wall - 118.6, 0.02, 2.1, (wall + 118.6) / 2, 0.055, Z, 0x7d2432);
  for (const s of [-1, 1]) b.paint.box(wall - 118.6, 0.022, 0.09, (wall + 118.6) / 2, 0.056, Z + s * 0.98, BRASS);
  // brass posts with a rope on each side of the last few metres
  for (const s of [-1, 1]) {
    for (const x of [120.2, 121.7, 123.2]) {
      b.steel.cyl(0.13, 0.15, 0.04, x, 0.04, Z + s * 1.5, BRASS, 14);
      b.steel.cyl(0.025, 0.025, 0.9, x, 0.06, Z + s * 1.5, BRASS, 8);
      b.steel.add(place(new THREE.SphereGeometry(0.05, 10, 8), x, 0.99, Z + s * 1.5), BRASS);
    }
    for (const x of [120.2, 121.7]) {
      const curve = new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map((k) => new THREE.Vector3(x + k * 1.5, 0.88 - 0.2 * 4 * k * (1 - k), Z + s * 1.5)));
      b.paint.add(new THREE.TubeGeometry(curve, 10, 0.024, 6), 0x7d2432);
    }
    colliders.push(boxCollider(121.7, 0.5, Z + s * 1.5, 3.1, 1, 0.1));
  }
}

/** The theatre's name in lights, over the doors. */
export function buildName(): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 168;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `800 128px ${FONT}`;
  const text = 'DOME THEATRE';
  const k = Math.min(1, 980 / c.measureText(text).width);
  c.translate(512, 90);
  c.scale(k, 1);
  c.fillText(text, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  // (they stand clear of the board: from afar on a phone it is drawn from fewer points, and its face lies up to 8 cm off)
  const g = new THREE.PlaneGeometry(4.5, 0.74).rotateY(-Math.PI / 2).translate(DOOR.porch - 0.62, DOOR.height + 0.6, DOME.z);
  const m = glowAtNight(new THREE.MeshStandardMaterial({ map, color: 0xffe6ad, emissive: 0xffcf80, emissiveMap: map, alphaTest: 0.45, roughness: 0.4, metalness: 0.1 }), 0.55, 2.8);
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'dome-name';
  return mesh;
}

/** The board with the posters of all the films, lit from its frame. */
export function buildPosters(b: Batches, colliders: THREE.BufferGeometry[]): void {
  const xf = new THREE.Matrix4().makeRotationY(POSTERS.yaw).setPosition(POSTERS.x, 0, POSTERS.z);
  for (const x of [b.paint, b.steel, b.stone, b.lamp, b.plates]) x.xf = xf;
  const W = POSTERS.wide;
  b.stone.box(W + 0.2, 0.16, 0.7, 0, 0.12, 0, 0x4a3a3c);
  b.paint.box(W, 2.55, 0.16, 0, 1.5, 0, DARK);
  b.steel.box(W + 0.1, 0.07, 0.24, 0, 2.8, 0, BRASS);
  b.steel.box(W + 0.1, 0.07, 0.24, 0, 0.24, 0, BRASS);
  b.lamp.box(W - 0.1, 0.04, 0.05, 0, 2.7, 0.1, 0xfff0d0);
  PROGRAMME.forEach(({ id }, i, all) => {
    b.plates.add(1.4, 2.1, [(i - (all.length - 1) / 2) * 1.52, 1.52, 0.09], (c, w, h) => drawPoster(id, c, w, h), { px: 470 });
  });
  for (const x of [b.paint, b.steel, b.stone, b.lamp, b.plates]) x.xf = null;
  colliders.push(boxCollider(POSTERS.x, 1.4, POSTERS.z, W + 0.2, 2.8, 0.4, POSTERS.yaw));
}

/** The forecourt and the planting round the dome. */
export function buildForecourt(b: Batches, green: Green, colliders: THREE.BufferGeometry[], posts: THREE.Vector3[]): void {
  const k = green.kit;
  const Z = DOME.z;
  // paving from the walk to the doors, wider before the doors, and a path all the way round the dome
  b.slabs.box(127 - AREA.minX, 0.05, 13, (127 + AREA.minX) / 2, 0.02, Z, 0xffffff);
  const ring = new THREE.RingGeometry(DOME.outer - 0.2, DOME.outer + 2.1, 72, 1).rotateX(-Math.PI / 2).translate(DOME.x, 0.035, Z);
  b.pavers.add(ring, 0xffffff);
  const inPaving = (x: number, z: number): boolean => (x < 127.4 && Math.abs(z - Z) < 6.9) || Math.hypot(x - DOME.x, z - Z) < DOME.outer + 2.6;
  const R = k.rnd;
  // beds along the forecourt's two sides
  for (const s of [-1, 1]) {
    const z = Z + s * 7.5;
    b.stone.box(10.4, 0.34, 1.5, 119.2, 0.17, z, 0xd9d2c4);
    b.stone.box(10.1, 0.06, 1.2, 119.2, 0.33, z, 0x5a4636);
    colliders.push(boxCollider(119.2, 0.17, z, 10.4, 0.34, 1.5));
    for (let i = 0; i < 9; i++) shrub(k, 114.9 + i * 1.08 + (R() - 0.5) * 0.3, 0.3, z + (R() - 0.5) * 0.3, 0.42 + R() * 0.16);
    for (let i = 0; i < 26; i++) bloom(k, 114.6 + R() * 9.3, 0.62 + R() * 0.25, z + (R() - 0.5) * 1.1, 0.2 + R() * 0.12, [0xf6d6da, 0xe05a70, 0xffffff][i % 3]);
  }
  // tall trees in the four corners, where the round dome leaves room
  for (const [x, z] of [[128.6, 13.4], [132.6, 12], [150.6, 12.2], [154.8, 14.2], [157.6, 18.6], [157.8, 45.8], [154.6, 50], [150.4, 52], [132.8, 52], [128.4, 50.6], [124.6, 47.6], [124.4, 16.8], [117, 14.4], [116.6, 49.8]] as const) {
    if (inPaving(x, z)) continue;
    mast(k, x + (R() - 0.5) * 0.6, z + (R() - 0.5) * 0.6, 0.85 + R() * 0.35);
    colliders.push(boxCollider(x, 1.4, z, 0.4, 2.8, 0.4));
  }
  lampPost(b, colliders, posts, 115.4, Z - 3.2, 0.2);
  lampPost(b, colliders, posts, 115.4, Z + 3.2, Math.PI - 0.2);
  lampPost(b, colliders, posts, 124, Z - 6.2, -Math.PI / 4);
  lampPost(b, colliders, posts, 124, Z + 6.2, -Math.PI * 0.75);
}
