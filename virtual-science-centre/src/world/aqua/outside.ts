// The oceanarium from outside: a long hall under a roof that rolls like a swell, a front of upright fins that swell
// and shrink with it, the name over the door, the forecourt with a life-size whale's tail, and the sea terrace on piles
// that goes round the seaward side with the animals of the hall in life-size relief on the wall.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import { canvasTex } from '../../core/textures';
import { clamp, rng } from '../../core/math';
import type { Ctx } from '../../core/types';
import { Batch } from '../campus/base/kit';
import { FONT } from '../campus/base/signs';
import { lampPost, type Batches } from '../hall';
import { glowAtNight } from '../night';
import { swayMaterial } from '../wind';
import { AREA, FORECOURT, HALL, NAME, QUAY, TERRACE_NORTH, TERRACE_WEST } from './layout';
import { bench, crossing } from './rooms';
import { fin, tube } from './shape';
import { board } from './signs';

/** the underside of the roof at a place on the map: a swell that runs along the hall, dipping a little to the sides */
export const roofAt = (x: number, z: number): number => 8.75 + 0.95 * Math.sin((x + 40) * 0.2 + 1.1) + 0.22 * Math.sin((z - 46) * 0.16 + x * 0.05);

export interface Outside {
  posts: THREE.Vector3[];
  /** meshes with materials of their own, to go beside the batches */
  extra: THREE.Mesh[];
  dispose(): void;
}

export interface Relief {
  geometry: THREE.BufferGeometry;
  /** metres long, where its middle goes, and whether it is seen from above (the manta) */
  length: number;
  z: number;
  y: number;
  flat?: boolean;
}

export function buildOutside(ctx: Ctx, b: Batches, colliders: THREE.BufferGeometry[], reliefs: Relief[]): Outside {
  const H = HALL;
  const posts: THREE.Vector3[] = [];
  const extra: THREE.Mesh[] = [];
  const DARK = 0x0f4d62;

  /* ---- the walls: panels that follow the roof ---- */
  const panel = (along: 'x' | 'z', at: number, from: number, to: number, bottom = 0): void => {
    const n = Math.max(1, Math.round((to - from) / 2.2));
    for (let i = 0; i < n; i++) {
      const [u0, u1] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n];
      const u = (u0 + u1) / 2;
      const top = Math.max(roofAt(along === 'x' ? u0 : at, along === 'x' ? at : u0), roofAt(along === 'x' ? u1 : at, along === 'x' ? at : u1)) + 0.1;
      if (along === 'x') b.paint.box(u1 - u0, top - bottom, 0.3, u, (top + bottom) / 2, at, DARK);
      else b.paint.box(0.3, top - bottom, u1 - u0, at, (top + bottom) / 2, u, DARK);
    }
  };
  const D = H.door;
  panel('x', H.minZ + 0.15, H.minX, D.from);
  panel('x', H.minZ + 0.15, D.to, H.maxX);
  panel('x', H.minZ + 0.15, D.from, D.to, D.height);
  panel('x', H.maxZ - 0.15, H.minX, H.maxX);
  panel('z', H.minX + 0.15, H.minZ, H.maxZ);
  panel('z', H.maxX - 0.15, H.minZ, H.maxZ);
  colliders.push(
    boxCollider((H.minX + D.from) / 2, 4, H.minZ + 0.15, D.from - H.minX, 8, 0.3),
    boxCollider((H.maxX + D.to) / 2, 4, H.minZ + 0.15, H.maxX - D.to, 8, 0.3),
    boxCollider((D.from + D.to) / 2, (D.height + 8) / 2, H.minZ + 0.15, D.to - D.from, 8 - D.height, 0.3),
    boxCollider(H.minX + 0.15, 4, (H.minZ + H.maxZ) / 2, 0.3, 8, H.maxZ - H.minZ),
    boxCollider(H.maxX - 0.15, 4, (H.minZ + H.maxZ) / 2, 0.3, 8, H.maxZ - H.minZ),
    boxCollider((H.minX + H.maxX) / 2, 4, H.maxZ - 0.15, H.maxX - H.minX, 8, 0.3),
  );

  /* ---- the fins: they stand further out where the swell is high, and go from deep blue to white ---- */
  const c = new THREE.Color();
  const [deep, pale] = [new THREE.Color(0x0d6f8c), new THREE.Color(0xe6f4f5)];
  const finAt = (along: 'x' | 'z', at: number, u: number, side: number, bottom: number): void => {
    const s = 0.5 + 0.5 * Math.sin(u * 0.42 + (along === 'x' ? 0 : 1.7));
    const deepness = 0.18 + 0.42 * s;
    const [x, z] = along === 'x' ? [u, at] : [at, u];
    const top = roofAt(x, z) - 0.05;
    c.copy(deep).lerp(pale, s * s);
    if (along === 'x') b.paint.box(0.09, top - bottom, deepness, x, (top + bottom) / 2, at + (side * deepness) / 2, c.getHex());
    else b.paint.box(deepness, top - bottom, 0.09, at + (side * deepness) / 2, (top + bottom) / 2, z, c.getHex());
  };
  for (let x = H.minX + 0.3; x < H.maxX; x += 0.72) {
    const overDoor = x > D.from - 3.4 && x < D.to + 3.4;
    if (!overDoor) finAt('x', H.minZ, x, -1, 0.02);
  }
  for (let z = H.minZ + 0.5; z < H.maxZ; z += 0.95) finAt('z', H.maxX, z, 1, 0.02);

  /* ---- the roof ---- */
  const [x0, x1, z0, z1] = [H.minX - 1.1, H.maxX + 1.1, H.minZ - 3.4, H.maxZ + 0.9];
  const [nx, nz] = [48, 10];
  const sheet = (dy: number, up: boolean): THREE.BufferGeometry => {
    const g = new THREE.PlaneGeometry(1, 1, nx, nz);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = x0 + (x1 - x0) * (p.getX(i) + 0.5);
      const z = z0 + (z1 - z0) * (0.5 - p.getY(i));
      p.setXYZ(i, x, roofAt(x, z) + dy, z);
    }
    if (!up) {
      const ix = g.index!;
      for (let i = 0; i < ix.count; i += 3) {
        const a = ix.getX(i);
        ix.setX(i, ix.getX(i + 1));
        ix.setX(i + 1, a);
      }
    }
    g.computeVertexNormals();
    return g;
  };
  const crest = (q: THREE.Vector3, k: THREE.Color): void => void k.set(0xb9d6dd).lerp(pale, clamp((roofAt(q.x, q.z) - 8) / 1.6, 0, 1));
  b.paint.add(sheet(0.34, true), 0xffffff, 'box', crest);
  b.timber.add(sheet(0, false), 0xc9a06a);
  // its edges
  for (const [ax, az, bx, bz, n] of [[x0, z0, x1, z0, nx], [x1, z1, x0, z1, nx], [x0, z1, x0, z0, nz], [x1, z0, x1, z1, nz]] as const) {
    const g = new THREE.PlaneGeometry(1, 1, n, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = 0.5 - p.getX(i);
      const [x, z] = [ax + (bx - ax) * u, az + (bz - az) * u];
      p.setXYZ(i, x, roofAt(x, z) + (p.getY(i) > 0 ? 0.34 : 0), z);
    }
    g.computeVertexNormals();
    b.paint.add(g, 0xf4fbfb);
  }
  // slim columns hold up the front of it
  for (const x of [-79.5, -72.6, -65.7, -58.6, -44.1, -40.6]) {
    b.steel.cyl(0.11, 0.13, roofAt(x, 43.4), x, 0, 43.4, 0xe4eef0, 12);
    colliders.push(cylinderCollider(x, 43.4, 0.16, 4));
  }

  /* ---- the front door: a frame, two big glass leaves slid open, a mat ---- */
  for (const x of [D.from, D.to]) b.steel.box(0.16, D.height + 0.1, 0.5, x, D.height / 2, H.minZ + 0.05, 0xe4eef0);
  b.steel.box(D.to - D.from + 0.16, 0.18, 0.5, (D.from + D.to) / 2, D.height + 0.08, H.minZ + 0.05, 0xe4eef0);
  for (const s of [-1, 1]) {
    const x = (D.from + D.to) / 2 + s * ((D.to - D.from) / 2 + 0.72);
    b.glass.box(1.3, D.height - 0.1, 0.04, x, D.height / 2, H.minZ - 0.12, 0x9cc4cf);
    for (const e of [-0.66, 0.66]) b.steel.box(0.07, D.height - 0.05, 0.08, x + e, D.height / 2, H.minZ - 0.12, 0xe4eef0);
    colliders.push(boxCollider(x, 1.7, H.minZ - 0.12, 1.4, 3.4, 0.12));
  }
  b.slabs.box(6.2, 0.012, 2.2, (D.from + D.to) / 2, 0.036, H.minZ - 1.3, 0x4a6a74);

  /* ---- the name, lit at night ---- */
  const letters = canvasTex(1024, 128, (k, w, h) => {
    k.clearRect(0, 0, w, h);
    k.fillStyle = '#ffffff';
    k.font = `800 ${h * 0.86}px ${FONT}`;
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    const text = NAME.toUpperCase();
    // set wide, letter by letter
    const gap = h * 0.13;
    const widths = [...text].map((ch) => k.measureText(ch).width);
    const total = widths.reduce((a, v) => a + v, 0) + gap * (text.length - 1);
    const f = Math.min(1, (w * 0.98) / total);
    let x = w / 2 - (total * f) / 2;
    k.textAlign = 'left';
    k.font = `800 ${h * 0.86 * f}px ${FONT}`;
    [...text].forEach((ch, i) => {
      k.fillText(ch, x, h * 0.54);
      x += (widths[i] + gap) * f;
    });
  });
  const nameMat = glowAtNight(new THREE.MeshStandardMaterial({ map: letters, emissiveMap: letters, emissive: 0x9fe8ff, alphaTest: 0.45, roughness: 0.5 }), 0.15, 1.7);
  const name = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 1.4).rotateY(Math.PI).translate((D.from + D.to) / 2, 5.6, H.minZ - 0.04), nameMat);
  name.name = 'aqua-name';
  extra.push(name);
  // a line of light runs along the foot of the walls and under the edge of the roof
  for (let x = H.minX + 0.8; x < H.maxX; x += 2.9) if (x < D.from - 0.5 || x > D.to + 0.5) b.lamp.box(0.5, 0.05, 0.14, x, 0.05, H.minZ - 0.95, 0xf2efe6);
  for (let z = H.minZ + 2; z < H.maxZ - 1; z += 4.4) b.lamp.box(0.14, 0.05, 0.5, H.minX - 0.6, 0.05, z, 0xf2efe6);
  for (const x of [-56.6, -53.4, -49, -45.8]) b.lamp.cyl(0.16, 0.16, 0.04, x, roofAt(x, 44.6) - 0.05, 44.6, 0xf2efe6, 14);

  /* ---- the forecourt ---- */
  const F = FORECOURT;
  b.slabs.box(F.maxX - F.minX, 0.03, F.maxZ - F.minZ, (F.minX + F.maxX) / 2, 0.015, (F.minZ + F.maxZ) / 2, 0xe3e6e2);
  // three waves of coloured paving run from the gate to the door
  const ribbon = (off: number, wide: number, colour: number): void => {
    const g = new THREE.PlaneGeometry(wide, F.maxZ - F.minZ, 1, 48).rotateX(-Math.PI / 2).translate(-51.2 + off, 0.036, (F.minZ + F.maxZ) / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.75 * Math.sin((p.getZ(i) - F.minZ) * 0.56));
    b.stone.add(g, colour);
  };
  ribbon(0, 1.5, 0x2f7f96);
  ribbon(-1.25, 0.42, 0x8fc4d0);
  ribbon(1.15, 0.24, 0x8fc4d0);

  /* ---- the whale's tail, life-size, rising from a round bed of pebbles ---- */
  const [tx, tz] = [-43.2, 39.6];
  const L = 14;
  b.stone.cyl(2.35, 2.45, 0.42, tx, 0, tz, 0xcfd6d2, 36);
  b.stone.cyl(2.1, 2.1, 0.02, tx, 0.42, tz, 0x5a7f8c, 36);
  colliders.push(cylinderCollider(tx, tz, 2.45, 3.2));
  const r = rng(40);
  for (let i = 0; i < 46; i++) {
    const [a, d] = [r() * 6.28, 0.8 + 1.15 * Math.sqrt(r())];
    const s = 0.07 + 0.1 * r();
    b.stone.add(new THREE.IcosahedronGeometry(s, 1).scale(1.3, 0.7, 1).translate(tx + Math.cos(a) * d, 0.44 + s * 0.3, tz + Math.sin(a) * d), [0xe9eeea, 0x8fb3bd, 0x4f7683][i % 3]);
  }
  const skin = (q: THREE.Vector3, k: THREE.Color): void => void k.set(0x2f5e70).lerp(new THREE.Color(0x9fc3cc), clamp((q.y - 2.7) / 1.7, 0, 1) * 0.55);
  const stock = tube([[0, 0.1, 0.5], [0, 1.1, 0.28], [0, 2.1, 0.08], [0, 3.05, -0.02], [0, 3.5, -0.06]], (t) => 0.78 * Math.pow(1 - t, 0.85) + 0.17, 14, undefined, 0.7);
  // the same outline as the whale's own tail (see big.ts), at the size of a 14 m animal, tipped back a little
  const flukes = fin({ at: [0, 3.0, -0.02], out: [1, 0.12, -0.05], back: [0, 1, -0.12], sections: [[0, -0.02, 0.066, 0.026], [0.018, -0.012, 0.088, 0.022], [0.06, 0.008, 0.088, 0.014], [0.11, 0.045, 0.092, 0.008], [0.165, 0.1, 0.112, 0.003]].map(([s, a, e, h]) => [s * L, a * L, e * L, Math.max(h * L, 0.05)] as [number, number, number, number]), cell: 0, chord: 6 }, true);
  for (const g of [stock, flukes]) b.steel.add(g.rotateY(0.5).translate(tx, 0.3, tz), 0xffffff, 'box', skin);
  b.stone.box(1.6, 0.72, 0.16, tx - 1.75, 0.36, tz - 2.05, 0xcfd6d2, 0.62);
  b.plates.add(1.5, 0.6, [tx - 1.75 - Math.sin(0.62) * 0.09, 0.37, tz - 2.05 - Math.cos(0.62) * 0.09], board('A humpback’s tail, life-size', ['A humpback 14 m long has a tail about 4.6 m wide.'], { paper: '#0c3b4c' }), { ry: Math.PI + 0.62, px: 380 });

  /* ---- flags ---- */
  const cloth = swayMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }), ctx, { amount: 0.55, from: 3.2, to: 6.6, flutter: 0.09 });
  const flags = new Batch('aqua-flags', cloth, { cast: false });
  [-58.4, -61.6, -64.8, -68].forEach((x, i) => {
    b.steel.cyl(0.035, 0.05, 6.8, x, 0, 35.5, 0xe4eef0, 8);
    b.steel.add(new THREE.SphereGeometry(0.07, 8, 6).translate(x, 6.84, 35.5), 0xffc857);
    const g = new THREE.PlaneGeometry(0.75, 2.7, 4, 10).translate(x + 0.42, 5.3, 35.5);
    const [p, q] = [new THREE.Color([0x0d6f8c, 0x2fa6cc, 0xffc857, 0xe4572e][i]), new THREE.Color(0xffffff)];
    flags.add(g, 0xffffff, 'keep', (v, k) => k.copy(Math.abs(v.y - 5.2 - 0.16 * Math.sin((v.x - x) * 8)) < 0.3 || Math.abs(v.y - 6.15 - 0.16 * Math.sin((v.x - x) * 8)) < 0.12 ? q : p));
    colliders.push(cylinderCollider(x, 35.5, 0.08, 3));
  });
  const cl = flags.build();
  if (cl) extra.push(cl);

  /* ---- the sea terrace: a timber deck on piles, with a rail along the water ---- */
  const [N, W] = [TERRACE_NORTH, TERRACE_WEST];
  const deck = (a: typeof N): void => {
    b.timber.box(a.maxX - a.minX, 0.12, a.maxZ - a.minZ, (a.minX + a.maxX) / 2, -0.04, (a.minZ + a.maxZ) / 2, 0xcaa878, 0, a === W ? 'turn' : 'box');
    colliders.push(boxCollider((a.minX + a.maxX) / 2, -0.13, (a.minZ + a.maxZ) / 2, a.maxX - a.minX, 0.3, a.maxZ - a.minZ));
  };
  deck(N);
  deck(W);
  // where the deck meets the land, a low crossing goes over the quay's kerb
  crossing(b.timber, colliders, N.minZ, N.maxZ, 0xbf9a68, b.steel, 0xdfe8ea);
  // joints between the boards' lengths, the edge beams, and the piles
  for (let x = N.minX + 4; x < N.maxX; x += 4) b.timber.box(0.03, 0.004, N.maxZ - N.minZ, x, 0.022, (N.minZ + N.maxZ) / 2, 0x6d5638);
  for (let z = W.minZ + 4; z < W.maxZ; z += 4) b.timber.box(W.maxX - W.minX, 0.004, 0.03, (W.minX + W.maxX) / 2, 0.022, z, 0x6d5638);
  b.stone.box(N.maxX - N.minX, 0.34, 0.3, (N.minX + N.maxX) / 2, -0.26, N.minZ + 0.15, 0x9fb0b0);
  b.stone.box(0.3, 0.34, W.maxZ - N.minZ, N.minX + 0.15, -0.26, (N.minZ + W.maxZ) / 2, 0x9fb0b0);
  b.stone.box(H.maxX - W.minX - (H.maxX - QUAY), 0.34, 0.3, (W.minX + QUAY) / 2, -0.26, H.maxZ - 0.15, 0x9fb0b0);
  for (let x = N.minX + 0.5; x < N.maxX - 1; x += 5) b.stone.cyl(0.22, 0.22, 1.4, x, -1.6, N.minZ + 0.3, 0x8a9a9a, 9);
  for (let z = N.minZ + 5; z < W.maxZ; z += 5) b.stone.cyl(0.22, 0.22, 1.4, N.minX + 0.3, -1.6, z, 0x8a9a9a, 9);
  const railing = (ax: number, az: number, bx: number, bz: number): void => {
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.round(len / 2);
    for (let i = 0; i <= n; i++) b.steel.box(0.05, 1.05, 0.05, ax + ((bx - ax) * i) / n, 0.53, az + ((bz - az) * i) / n, 0xdfe8ea);
    for (const [y, t] of [[1.08, 0.07], [0.72, 0.025], [0.42, 0.025], [0.14, 0.025]]) (t > 0.05 ? b.timber : b.steel).beam([ax, y, az], [bx, y, bz], t, t > 0.05 ? 0xb98d55 : 0xdfe8ea);
    const alongX = Math.abs(bx - ax) > Math.abs(bz - az);
    colliders.push(boxCollider((ax + bx) / 2, 0.75, (az + bz) / 2, alongX ? len : 0.12, 1.5, alongX ? 0.12 : len));
  };
  railing(N.minX + 0.2, N.minZ + 0.2, N.maxX - 0.1, N.minZ + 0.2);
  railing(N.minX + 0.2, N.minZ + 0.2, N.minX + 0.2, W.maxZ - 0.2);
  railing(N.minX + 0.2, W.maxZ - 0.2, W.maxX, W.maxZ - 0.2);
  // …and between the forecourt's west edge and the water north of the deck
  railing(QUAY - 0.05, AREA.minZ - 0.4, QUAY - 0.05, N.minZ + 0.2);

  const seat = { b, glow: b.lamp, colliders };
  for (const x of [-86.5, -76, -70]) bench(seat, x, 36.6, Math.PI);
  for (const z of [52, 61, 70, 79]) bench(seat, -90.4, z, -Math.PI / 2);
  for (const [x, z, yaw] of [[-55.6, 36.2, 0], [-40.4, 44.2, Math.PI], [-46.6, 35.4, 0], [-73, 36, 0], [-88, 40, Math.PI / 2], [-90.6, 56.5, Math.PI / 2], [-90.6, 74.5, Math.PI / 2], [-88, 88.6, Math.PI]] as const) lampPost(b, colliders, posts, x, z, yaw);

  /* ---- life-size animals in relief along the seaward wall ---- */
  for (const f of reliefs) {
    const g = f.geometry.clone();
    for (const key of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(key)) g.deleteAttribute(key);
    // the nose points north; the body is pressed to a tenth of its width
    if (f.flat) g.rotateZ(Math.PI / 2);
    g.scale(f.length * 0.12, f.length, f.length).rotateY(Math.PI).translate(H.minX - 0.02, f.y, f.z);
    b.paint.add(g, 0x7fc4d4, 'keep');
  }
  // someone to compare them with
  const person = place(new THREE.CapsuleGeometry(0.17, 0.62, 3, 8), H.minX - 0.02, 1.08, 47.9, 0, 0, 0, [0.35, 1, 1.15]);
  b.paint.add(person, 0xffc857);
  b.paint.add(place(new THREE.SphereGeometry(0.12, 10, 8), H.minX - 0.02, 1.58, 47.9, 0, 0, 0, [0.45, 1, 1]), 0xffc857);
  for (const s of [-1, 1]) b.paint.box(0.05, 0.75, 0.13, H.minX - 0.02, 0.4, 47.9 + s * 0.09, 0xffc857);
  b.plates.add(3.4, 0.9, [H.minX - 0.04, 1.5, 51.2], board('Life-size', ['The animals on this wall are as long as the ones you meet inside. The yellow student is 1.7 m tall.'], { paper: '#0c3b4c' }), { ry: -Math.PI / 2, px: 260 });

  return {
    posts,
    extra,
    dispose() {
      letters.dispose();
      nameMat.dispose();
      cloth.dispose();
    },
  };
}
