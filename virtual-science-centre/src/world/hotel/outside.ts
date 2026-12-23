// The Infinity Hotel from outside: a white hotel of three floors in the manner of old Singapore hotels, with an arcade
// along its front, louvred shutters, a tiled roof and a tower over the door that carries its name in lights; and the
// garden court before it, with a fountain, palms and lamp-posts.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import { TAU, rng } from '../../core/math';
import { Batch, instanced, makeNoise, type Kit } from '../campus/base/kit';
import { frondGeometry, hedge, palm } from '../campus/base/plants';
import { FONT } from '../campus/base/signs';
import { lampPost, type Batches, type HallCtx } from '../hall';
import { NIGHT, glowAtNight } from '../night';
import { AREA, AXIS, FOUNTAIN, FRONT, GAP, HOTEL, SILL, WINDOWS } from './layout';
import { BRASS, CREAM, PLUM, PaintedWindows, TERRACOTTA, WHITE, arcade, wall } from './parts';

const H = HOTEL;
/** the outer faces of the walls */
const X0 = FRONT.face;
const X1 = H.maxX + H.wall;
const Z0 = H.minZ - H.wall;
const Z1 = H.maxZ + H.wall;
const MZ = (Z0 + Z1) / 2;
/** heights: the arcade's roof (the first floor's balcony), the string course, the eaves */
const F1 = 4.9;
const F2 = 8.5;
const EAVES = 12.2;
const TOWER = 15;
const T = FRONT.tower;
const PLINTH = 0xb9b1a6;
const DARK = 0x262a30;
const DUSK = new THREE.Color(0.1, 0.13, 0.2);
const flat = (w: number, d: number, x: number, z: number, y: number) => place(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), x, y, z);

export interface Outside {
  group: THREE.Group;
  posts: THREE.Vector3[];
  /** lit panes just behind the front's door and windows, for when the rooms themselves are not drawn */
  panes: THREE.Mesh;
  /** moves the fountain's water */
  update(t: number, near: boolean): void;
  dispose(): void;
}

export function buildOutside(h: HallCtx, out: Batches, colliders: THREE.BufferGeometry[]): Outside {
  const group = new THREE.Group();
  const posts: THREE.Vector3[] = [];
  const windows = new PaintedWindows();
  const rnd = rng(1729);
  const noise = makeNoise(88);
  const leaf = new Batch('hotel-leaf', h.mats.leafSolid, { uvScale: 1.3 });
  const bark = new Batch('hotel-bark', h.mats.bark, { uvScale: 1 });
  const petal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
  const petals = new Batch('hotel-petals', petal, { cast: false });
  const water = new Batch('hotel-water', h.mats.water, { cast: false, uvScale: 3 });
  // the campus's own plants, grown into this part's batches
  const k = { ...out, ctx: h.ctx, rnd, noise, heightAt: () => 0, colliders, leaf, bark, water, signs: out.paint, posts, cards: [], fronds: [], grass: [], flowers: [] } as unknown as Kit;

  building(out, colliders, windows);
  tower(out, windows);
  roof(out);
  court(k, out, colliders, posts, water, petals);

  const lights = letters();
  const fronds = instanced('hotel-fronds', frondGeometry(), h.mats.fronds, k.fronds, rnd, { cast: true });
  fronds.customDepthMaterial = h.mats.frondDepth;
  fronds.frustumCulled = true;
  fronds.computeBoundingSphere();
  const drops = jets();
  const panes = litPanes();
  group.add(windows.build('hotel-windows'), lights, fronds, drops.mesh, panes);
  for (const b of [leaf, bark, petals, water]) {
    const m = b.build();
    if (m) group.add(m);
  }
  return {
    group,
    posts,
    panes,
    update: drops.update,
    dispose() {
      fronds.geometry.dispose();
      petal.dispose();
      drops.dispose();
    },
  };
}

/* ------------------------------------------------------------------ walls */

/** the middles of the arches and of the windows over them, in each wing */
const BAYS = [33.7, 37, 40.3, 53.7, 57, 60.3];

function building(b: Batches, colliders: THREE.BufferGeometry[], windows: PaintedWindows): void {
  const { paint, stone, steel } = b;
  const t = H.wall;
  /* ---- the outer walls: the ground floor with its door and windows, and two closed floors above ---- */
  const holes = WINDOWS.map((w) => ({ from: w.from, to: w.to, sill: SILL.y, head: SILL.head }));
  wall(paint, colliders, 'z', X0 + t / 2, Z0, Z1, 0, EAVES, t, CREAM, [...holes, { from: H.door.from, to: H.door.to, head: H.door.height }]);
  wall(paint, colliders, 'z', X1 - t / 2, Z0, Z1, 0, EAVES, t, CREAM);
  for (const z of [Z0 + t / 2, Z1 - t / 2]) wall(paint, colliders, 'x', z, X0 + t, X1 - t, 0, EAVES, t, CREAM);
  // frames and sills of the ground floor's windows, and the door's surround
  for (const w of WINDOWS) {
    const mid = (w.from + w.to) / 2;
    const wide = w.to - w.from;
    paint.box(0.12, 0.09, wide + 0.3, X0 - 0.03, SILL.y - 0.03, mid, WHITE);
    paint.box(0.1, 0.16, wide + 0.36, X0 - 0.03, SILL.head + 0.08, mid, WHITE);
    for (const z of [w.from - 0.05, w.to + 0.05]) paint.box(0.08, SILL.head - SILL.y, 0.1, X0 - 0.02, (SILL.head + SILL.y) / 2, z, WHITE);
    windows.shutters(wide, SILL.head - SILL.y, X0 - 0.03, SILL.y, mid, -Math.PI / 2, 0.62);
    // a low rail across the opening
    for (const y of [SILL.y + 0.12, SILL.y + 0.42]) steel.beam([X0 + 0.06, y, w.from], [X0 + 0.06, y, w.to], 0.03, DARK);
    for (let z = w.from + 0.13; z < w.to; z += 0.145) steel.beam([X0 + 0.06, SILL.y, z], [X0 + 0.06, SILL.y + 0.42, z], 0.018, DARK);
  }
  // (the arches next to the tower have a closed window behind them)
  for (const z of [BAYS[2], BAYS[3]]) {
    windows.window(1.3, 2.25, X0 - 0.02, SILL.y, z, -Math.PI / 2);
    paint.box(0.12, 0.09, 1.6, X0 - 0.03, SILL.y - 0.03, z, WHITE);
  }
  for (const z of [H.door.from - 0.14, H.door.to + 0.14]) paint.box(t + 0.16, H.door.height + 0.1, 0.32, X0 + t / 2, (H.door.height + 0.1) / 2, z, PLUM);
  paint.box(t + 0.2, 0.36, H.door.to - H.door.from + 0.64, X0 + t / 2, H.door.height + 0.16, AXIS, PLUM);
  b.steel.box(t + 0.24, 0.05, H.door.to - H.door.from + 0.7, X0 + t / 2, H.door.height + 0.37, AXIS, BRASS);

  /* ---- the arcade ---- */
  const wing = (from: number, to: number, bays: number[]) => {
    arcade(paint, colliders, FRONT.arcade, 0.35, from, to, F1 - 0.35, bays.map((z) => ({ from: z - 1.25, to: z + 1.25, spring: 2.5 })), WHITE);
    for (const z of bays) {
      // a keystone over each arch, and capitals where it springs
      paint.box(0.44, 0.42, 0.3, FRONT.arcade + 0.17, 3.86, z, CREAM);
      for (const s of [-1, 1]) paint.box(0.46, 0.14, 0.34, FRONT.arcade + 0.17, 2.46, z + s * 1.42, CREAM);
      // a lantern under each arch
      b.steel.cyl(0.012, 0.012, 0.42, FRONT.arcade + 1.25, 3.9, z, DARK, 5);
      b.lamp.box(0.2, 0.26, 0.2, FRONT.arcade + 1.25, 3.74, z, 0xf2efe6);
      b.steel.box(0.26, 0.04, 0.26, FRONT.arcade + 1.25, 3.89, z, DARK);
    }
  };
  wing(Z0, T.from, BAYS.slice(0, 3));
  wing(T.to, Z1, BAYS.slice(3));
  arcade(paint, colliders, FRONT.arcade - 0.25, 0.6, T.from, T.to, F1 - 0.35, [{ from: 42.7, to: 44.5, spring: 2.5 }, { from: 45.05, to: 48.95, spring: 1.95 }, { from: 49.5, to: 51.3, spring: 2.5 }], WHITE);
  for (const z of [44.78, 49.22]) {
    paint.box(0.7, 0.16, 0.5, FRONT.arcade + 0.05, 2.0, z, CREAM);
    // the two big lanterns beside the door's arch
    b.steel.box(0.3, 0.05, 0.06, FRONT.arcade - 0.38, 3.35, z, DARK);
    b.lamp.box(0.24, 0.42, 0.24, FRONT.arcade - 0.5, 3.08, z, 0xf2efe6);
    b.steel.box(0.32, 0.06, 0.32, FRONT.arcade - 0.5, 3.32, z, DARK);
    b.steel.box(0.32, 0.05, 0.32, FRONT.arcade - 0.5, 2.85, z, DARK);
  }
  // the arcade's ends, its floor, and its roof, which is the balcony of the first floor
  for (const z of [Z0 + 0.16, Z1 - 0.16]) wall(paint, colliders, 'x', z, FRONT.arcade + 0.35, X0, 0, F1 - 0.35, 0.32, WHITE);
  paint.box(X0 - FRONT.arcade + 0.3, 0.35, Z1 - Z0 + 0.3, (X0 + FRONT.arcade) / 2 - 0.05, F1 - 0.175, MZ, WHITE);
  colliders.push(boxCollider((X0 + FRONT.arcade) / 2, F1 - 0.2, MZ, X0 - FRONT.arcade, 0.4, Z1 - Z0));
  for (const [a, c] of [[Z0, T.from], [T.to, Z1]] as const) {
    paint.box(0.2, 0.12, c - a, FRONT.arcade + 0.12, F1 + 0.95, (a + c) / 2, WHITE);
    paint.box(0.2, 0.1, c - a, FRONT.arcade + 0.12, F1 + 0.08, (a + c) / 2, WHITE);
    for (let z = a + 0.2; z < c; z += 0.34) paint.add(place(new THREE.CylinderGeometry(0.055, 0.075, 0.82, 5, 1, true), FRONT.arcade + 0.12, F1 + 0.5, z), WHITE);
  }

  /* ---- the front's two upper floors ---- */
  for (const z of BAYS) {
    windows.window(1.3, 2.55, X0 - 0.02, F1 + 0.02, z, -Math.PI / 2);
    windows.shutters(1.3, 2.55, X0 - 0.05, F1 + 0.02, z, -Math.PI / 2);
    paint.box(0.22, 0.14, 2.9, X0 - 0.08, F1 + 2.72, z, WHITE);
    windows.window(1.3, 1.9, X0 - 0.02, F2 + 0.85, z, -Math.PI / 2);
    windows.shutters(1.3, 1.9, X0 - 0.05, F2 + 0.85, z, -Math.PI / 2);
    paint.box(0.2, 0.12, 1.6, X0 - 0.08, F2 + 0.78, z, WHITE);
  }
  // flat pilasters between the bays, and mouldings that run right round
  for (const z of [Z0 + 0.3, 35.35, 38.65, 55.35, 58.65, Z1 - 0.3]) paint.box(0.14, EAVES - F1, 0.42, X0 - 0.05, (EAVES + F1) / 2, z, WHITE);
  const round = (y: number, tall: number, reach: number, colour: number) => {
    for (const x of [X0 - reach / 2, X1 + reach / 2]) paint.box(reach, tall, Z1 - Z0 + reach * 2, x, y, MZ, colour);
    for (const z of [Z0 - reach / 2, Z1 + reach / 2]) paint.box(X1 - X0, tall, reach, (X0 + X1) / 2, y, z, colour);
  };
  round(F2, 0.22, 0.16, WHITE);
  round(EAVES - 0.2, 0.4, 0.3, WHITE);
  round(EAVES - 0.62, 0.12, 0.1, PLUM);
  /* ---- the two sides, seen from the camp and past the hangar ---- */
  for (const [z, yaw] of [[Z0 - 0.02, Math.PI], [Z1 + 0.02, 0]] as const) {
    const s = yaw ? -1 : 1;
    for (const x of [93.2, 97.4, 101.6, 105.8, 110]) {
      for (const [y, tall] of [[0.95, 2.1], [F1 + 0.75, 1.9], [F2 + 0.85, 1.9]] as const) {
        windows.window(1.3, tall, x, y, z, yaw);
        windows.shutters(1.3, tall, x, y, z + s * 0.03, yaw);
        paint.box(1.6, 0.12, 0.16, x, y - 0.06, z + s * 0.05, WHITE);
      }
    }
    round(F1 - 0.1, 0.16, 0.12, WHITE);
    stone.box(X1 - X0, 0.5, 0.08, (X0 + X1) / 2, 0.25, z + s * 0.05, PLINTH);
  }
}

/** The tower over the door, stepped at the top. */
function tower(b: Batches, windows: PaintedWindows): void {
  const { paint, steel } = b;
  const face = FRONT.arcade - 0.25;
  const back = X0 + 3.4;
  const block = (z0: number, z1: number, y0: number, y1: number, inset: number, colour: number) => paint.box(back - face - inset, y1 - y0, z1 - z0, (back + face + inset) / 2, (y0 + y1) / 2, (z0 + z1) / 2, colour);
  block(T.from, T.to, F1, TOWER, 0, WHITE);
  block(43.4, 50.6, TOWER, TOWER + 1.1, 0.25, WHITE);
  block(45, 49, TOWER + 1.1, TOWER + 2, 0.5, WHITE);
  for (const [z0, z1, y, i] of [[T.from, T.to, TOWER, 0], [43.4, 50.6, TOWER + 1.1, 0.25], [45, 49, TOWER + 2, 0.5]] as const) paint.box(back - face - i + 0.2, 0.16, z1 - z0 + 0.2, (back + face + i) / 2, y, (z0 + z1) / 2, PLUM);
  // fins that rise between the windows and run on up past the roof line
  for (const [z, top] of [[42.35, TOWER - 0.4], [45.62, TOWER + 0.8], [48.38, TOWER + 0.8], [51.65, TOWER - 0.4]] as const) paint.box(0.3, top - 6.9, 0.36, face - 0.1, (top + 6.9) / 2, z, CREAM);
  for (const z of [44, AXIS, 50]) {
    windows.window(1.5, 2.3, face - 0.02, 7.1, z, -Math.PI / 2);
    windows.window(1.5, 2.1, face - 0.02, 9.95, z, -Math.PI / 2);
    paint.box(0.16, 0.5, 1.7, face - 0.04, 9.66, z, PLUM);
    for (const y of [9.55, 9.66, 9.77]) steel.box(0.05, 0.03, 1.7, face - 0.13, y, z, BRASS);
    paint.box(0.2, 0.1, 1.7, face - 0.06, 7.05, z, CREAM);
  }
  // the boards behind the name and behind the sign of infinity
  paint.box(0.16, 1.62, T.to - T.from - 0.5, face - 0.08, 5.86, AXIS, PLUM);
  for (const y of [5.03, 6.69]) steel.box(0.2, 0.05, T.to - T.from - 0.44, face - 0.1, y, AXIS, BRASS);
  paint.box(0.12, 2.0, 4.4, face - 0.06, 13.55, AXIS, PLUM);
  for (const y of [12.53, 14.57]) steel.box(0.16, 0.05, 4.46, face - 0.08, y, AXIS, BRASS);
}

/** A tiled roof with four slopes, in rows that step down like tiles. */
function roof(b: Batches): void {
  const reach = 0.55;
  const [x0, x1, z0, z1] = [X0 - reach, X1 + reach, Z0 - reach, Z1 + reach];
  const rows = 9;
  const top = 3.7;
  const run = (x1 - x0) / 2;
  for (let i = 0; i < rows; i++) {
    const u0 = (i / rows) * run;
    const y = EAVES + (i / rows) * top;
    const u1 = ((i + 1.12) / rows) * run;
    const up = ((i + 1.12) / rows) * top + EAVES - 0.05;
    const shade = new THREE.Color(TERRACOTTA).multiplyScalar(i % 2 ? 0.93 : 1.03);
    const ring = (u: number, h: number): [number, number, number][] => [[x0 + u, h, z0 + u], [x1 - u, h, z0 + u], [x1 - u, h, z1 - u], [x0 + u, h, z1 - u]];
    const lo = ring(u0, y);
    const hi = ring(Math.min(u1, run), Math.min(up, EAVES + top));
    const foot = ring(u0, y - 0.09);
    const pos: number[] = [];
    for (let s = 0; s < 4; s++) {
      const n = (s + 1) % 4;
      pos.push(...lo[s], ...hi[s], ...hi[n], ...lo[s], ...hi[n], ...lo[n]);
      pos.push(...foot[s], ...lo[s], ...lo[n], ...foot[s], ...lo[n], ...foot[n]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    b.stone.add(g, shade.getHex());
  }
  b.stone.box(0.34, 0.24, z1 - z0 - 2 * run + 0.4, (x0 + x1) / 2, EAVES + top + 0.02, MZ, 0x9a5230);
  // the soffit under the eaves
  b.paint.box(x1 - x0 - 0.05, 0.08, z1 - z0 - 0.05, (x0 + x1) / 2, EAVES + 0.02, MZ, WHITE);
}

/* ------------------------------------------------------------------ the name in lights */

function letters(): THREE.Mesh {
  const W = 1024;
  const NAME = 168;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = 512;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `800 ${NAME * 0.72}px ${FONT}`;
  const text = 'INFINITY HOTEL';
  // letters set wide apart, as on an old hotel
  const gap = 12;
  const wide = [...text].reduce((a, ch) => a + c.measureText(ch).width + gap, -gap);
  const s = Math.min(1, (W - 24) / wide);
  c.save();
  c.translate(W / 2, NAME / 2);
  c.scale(s, 1);
  let x = -wide / 2;
  c.textAlign = 'left';
  for (const ch of text) {
    c.fillText(ch, x, 6);
    x += c.measureText(ch).width + gap;
  }
  c.restore();
  // the sign of infinity, drawn as a lemniscate
  c.strokeStyle = '#fff';
  c.lineWidth = 34;
  c.lineJoin = 'round';
  c.beginPath();
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * TAU;
    const d = 1 + Math.sin(a) ** 2;
    const px = W / 2 + (300 * Math.cos(a)) / d;
    const py = 345 + (400 * Math.sin(a) * Math.cos(a)) / d;
    if (i) c.lineTo(px, py);
    else c.moveTo(px, py);
  }
  c.stroke();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const face = FRONT.arcade - 0.25;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const quad = (w: number, h: number, y: number, at: number, u0: number, u1: number, v0: number, v1: number) => {
    const g = new THREE.PlaneGeometry(w, h).toNonIndexed().rotateY(-Math.PI / 2).translate(at, y, AXIS);
    for (let i = 0; i < 6; i++) {
      pos.push(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i));
      nor.push(-1, 0, 0);
      uv.push(u0 + g.attributes.uv.getX(i) * (u1 - u0), v0 + g.attributes.uv.getY(i) * (v1 - v0));
    }
  };
  quad(8.9, 1.46, 5.87, face - 0.175, 0, 1, 1 - NAME / 512, 1);
  quad(3.9, 1.72, 13.55, face - 0.135, (W / 2 - 340) / W, (W / 2 + 340) / W, 1 - 495 / 512, 1 - 195 / 512);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const material = glowAtNight(new THREE.MeshStandardMaterial({ map, color: 0xf0cf86, emissive: 0xffc978, emissiveMap: map, alphaTest: 0.45, roughness: 0.4, metalness: 0.2 }), 0.12, 2.6);
  const mesh = new THREE.Mesh(g, material);
  mesh.name = 'hotel-name';
  return mesh;
}

/** What a lit room looks like from far away: brighter at the top, where the lamps hang. */
function litPanes(): THREE.Mesh {
  const pos: number[] = [];
  const col: number[] = [];
  for (const o of [...WINDOWS.map((w) => ({ ...w, lo: SILL.y, hi: SILL.head })), { from: H.door.from, to: H.door.to, lo: 0, hi: H.door.height }]) {
    const x = H.minX - 0.02;
    for (const [y, z] of [[o.lo, o.from], [o.lo, o.to], [o.hi, o.to], [o.lo, o.from], [o.hi, o.to], [o.hi, o.from]]) {
      pos.push(x, y, z);
      const k = y > 2 ? 1 : 0.42;
      col.push(1 * k, 0.72 * k, 0.4 * k);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(g, glowAtNight(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0.16, 0.62));
  mesh.name = 'hotel-panes';
  return mesh;
}

/**
 * What a student in the rooms sees over the court's wall at low quality, where the real campus is not drawn meanwhile:
 * lawn, the paving of the plaza, and a few plain trees.
 */
export function buildOutlook(h: HallCtx): { group: THREE.Group; show(on: boolean): void; dispose(): void } {
  const group = new THREE.Group();
  group.name = 'hotel-outlook';
  // materials of its own, darkened after sunset: the lamps of the rooms' own air do not reach out here
  const plain = h.mats.paint.clone();
  const leaf = h.mats.leafSolid.clone();
  const ground = new Batch('hotel-outlook-ground', plain, { cast: false, uvScale: 6 });
  const crowns = new Batch('hotel-outlook-crowns', leaf, { cast: false, uvScale: 1.3 });
  ground.add(flat(210, 230, -25, 55, -0.06), 0x5c7a45);
  ground.add(flat(46, 26, AREA.minX - 0.6 - 23, AXIS, -0.03), 0xb09c8a);
  // the far side of the plaza: plain white halls
  for (const [w, tall, d, x, z] of [[14, 7, 26, -6, 30], [12, 9, 18, -10, 62], [10, 5, 60, -18, 47]] as const) ground.box(w, tall, d, x, tall / 2, z, 0xd8d3c8);
  const r = rng(8);
  for (const [x, z] of [[70, 36], [66, 58], [58, 30], [57, 66], [47, 40], [46, 56], [38, 28], [36, 68], [71, 68], [72, 26], [24, 38], [22, 58], [30, 43], [12, 52], [8, 45], [14, 34], [10, 64]] as const) {
    const tall = 2.4 + r() * 1.2;
    ground.add(place(new THREE.CylinderGeometry(0.16, 0.24, tall, 6), x, tall / 2, z), 0x6b4c36);
    for (let i = 0; i < 3; i++) crowns.add(place(new THREE.IcosahedronGeometry(1.7 + r() * 0.6, 1), x + (r() - 0.5) * 2.4, tall + 0.9 + r() * 0.8, z + (r() - 0.5) * 2.4, r() * 3, r() * 3), i % 2 ? 0xa8c486 : 0x8fb070);
  }
  for (const x of [ground, crowns]) group.add(x.build()!);
  group.visible = false;
  return {
    group,
    show(on) {
      group.visible = on;
      if (on) for (const m of [plain, leaf]) m.color.setRGB(1, 1, 1).lerp(DUSK, NIGHT.value);
    },
    dispose() {
      plain.dispose();
      leaf.dispose();
    },
  };
}

/* ------------------------------------------------------------------ the court */

function court(k: Kit, b: Batches, colliders: THREE.BufferGeometry[], posts: THREE.Vector3[], water: Batch, petals: Batch): void {
  const A = AREA;
  const { stone, slabs, pavers, paint } = b;
  const F = FOUNTAIN;
  // (the ground of the court and the strips beside and behind the hotel: nothing under its floors)
  slabs.add(flat(X0 - A.minX, A.maxZ - A.minZ, (A.minX + X0) / 2, (A.minZ + A.maxZ) / 2, 0.012), 0xddd6ca);
  for (const [z0, z1] of [[A.minZ, Z0], [Z1, A.maxZ]] as const) slabs.add(flat(A.maxX - X0, z1 - z0, (A.maxX + X0) / 2, (z0 + z1) / 2, 0.012), 0xddd6ca);
  // the way in, through the opening and up to the arcade, with a round about the fountain
  pavers.add(flat(FRONT.arcade - A.minX + 1.25, GAP.to - GAP.from, (FRONT.arcade + A.minX - 1.25) / 2, AXIS, 0.018), 0xf0dcd2);
  pavers.add(place(new THREE.CircleGeometry(4.1, 40).rotateX(-Math.PI / 2), F.x, 0.022, F.z), 0xe7c8d0);
  pavers.add(flat(X0 - FRONT.arcade, Z1 - Z0, (X0 + FRONT.arcade) / 2, MZ, 0.02), 0xd9b9a6);

  /* ---- a low white wall along the plaza, with a hedge behind it, piers at the opening, and hedges on the two sides ---- */
  for (const [a, c] of [[A.minZ, GAP.from], [GAP.to, A.maxZ]] as const) {
    paint.box(0.3, 0.75, c - a, A.minX - 0.4, 0.375, (a + c) / 2, WHITE);
    paint.box(0.42, 0.1, c - a, A.minX - 0.4, 0.8, (a + c) / 2, CREAM);
    hedge(k, A.minX + 0.25, a, A.minX + 0.25, c, 1.15, 0.7, false, true);
    for (let z = a + 2.2; z < c - 1; z += 3.3) paint.box(0.44, 1.05, 0.44, A.minX - 0.4, 0.52, z, WHITE);
  }
  for (const z of [GAP.from - 0.35, GAP.to + 0.35]) {
    paint.box(0.8, 2.5, 0.8, A.minX - 0.3, 1.25, z, WHITE);
    paint.box(1, 0.16, 1, A.minX - 0.3, 2.56, z, PLUM);
    paint.box(0.9, 0.1, 0.9, A.minX - 0.3, 2.68, z, WHITE);
    b.lamp.add(place(new THREE.SphereGeometry(0.24, 12, 8), A.minX - 0.3, 2.98, z), 0xf2efe6);
    colliders.push(boxCollider(A.minX - 0.3, 1.3, z, 0.8, 2.6, 0.8));
  }
  hedge(k, A.minX, A.minZ + 0.1, FRONT.arcade - 0.2, A.minZ + 0.1, 1.5, 0.9, true, true);
  hedge(k, A.minX, A.maxZ - 0.1, FRONT.arcade - 0.2, A.maxZ - 0.1, 1.5, 0.9, true, true);

  /* ---- beds with palms and bougainvillea ---- */
  for (const s of [-1, 1]) {
    const z0 = AXIS + s * 4.8;
    const z1 = AXIS + s * 14.6;
    const mid = (z0 + z1) / 2;
    const [x0, x1] = [81.3, 86.2];
    stone.box(x1 - x0, 0.16, Math.abs(z1 - z0), (x0 + x1) / 2, 0.08, mid, 0xcfc8bb);
    leaf(k, x0 + 0.14, x1 - 0.14, Math.min(z0, z1) + 0.14, Math.max(z0, z1) - 0.14);
    colliders.push(boxCollider((x0 + x1) / 2, 0.6, mid, x1 - x0, 1.2, Math.abs(z1 - z0)));
    palm(k, 83.9, AXIS + s * 6.9, 7.2, true, s > 0 ? 2.6 : 3.6, 0.92);
    palm(k, 83.2, AXIS + s * 12.3, 8.1, true, s > 0 ? 3.4 : 2.8, 0.95);
    // bougainvillea: mounds of leaves under a cloud of papery bracts, three to a flower
    for (const [x, d, r] of [[85, 5.9, 0.62], [82.3, 5.8, 0.56], [84.9, 10.1, 0.78], [82.4, 9.4, 0.62], [85.1, 13.6, 0.7]] as const) {
      const z = AXIS + s * d;
      const heads: [number, number, number, number][] = [];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + d;
        const big = r * (0.66 + 0.2 * k.rnd());
        const at: [number, number, number, number] = [x + Math.cos(a) * r * 0.5, 0.2 + r * (0.45 + 0.45 * k.rnd()), z + Math.sin(a) * r * 0.5, big];
        heads.push(at);
        k.leaf.add(place(new THREE.IcosahedronGeometry(big, 1), at[0], at[1], at[2], k.rnd() * 3, k.rnd() * 3, 0, [1, 0.85, 1]), 0xe2efcf);
      }
      for (let i = 0; i < 120; i++) {
        const [hx, hy, hz, hr] = heads[i % heads.length];
        const a = k.rnd() * TAU;
        const up = k.rnd() * 1.1 - 0.12;
        const flatR = Math.sqrt(Math.max(0, 1 - up * up));
        const g = new THREE.CircleGeometry(0.055 + k.rnd() * 0.035, 3).rotateX(k.rnd() * 1.2 - 0.6);
        g.rotateX(-up).rotateY(Math.PI / 2 - a);
        g.translate(hx + Math.cos(a) * flatR * hr * 1.03, hy + up * hr * 0.88, hz + Math.sin(a) * flatR * hr * 1.03);
        petals.add(g, [0xe0308c, 0xf056a4, 0xd42a86, 0xf47cba][i % 4]);
      }
    }
  }
  /* ---- pots with clipped balls either side of the arches ---- */
  for (const z of [35.35, 38.65, 42.0, 44.78, 49.22, 52.0, 55.35, 58.65]) {
    const x = FRONT.arcade - 0.62;
    b.stone.add(place(new THREE.CylinderGeometry(0.3, 0.2, 0.46, 12), x, 0.23, z), 0x9d6f86);
    k.leaf.add(place(new THREE.IcosahedronGeometry(0.36, 2), x, 0.76, z), 0xdfeccc);
    colliders.push(cylinderCollider(x, z, 0.3, 1.1));
  }

  /* ---- the fountain ---- */
  const lathe = (pts: [number, number][], colour: number, sides = 28) => stone.add(place(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), sides), F.x, 0, F.z), colour);
  lathe([[1.62, 0], [1.62, 0.1], [1.5, 0.14], [1.46, 0.4], [1.6, 0.46], [1.6, 0.54], [1.36, 0.54], [1.32, 0.3], [0, 0.28]], 0xe9e2d4);
  lathe([[0.42, 0.28], [0.36, 0.44], [0.17, 0.6], [0.15, 1.02], [0.3, 1.14], [0.78, 1.3], [0.84, 1.42], [0.74, 1.42], [0.3, 1.3], [0.12, 1.32], [0.09, 1.62], [0.2, 1.74], [0.36, 1.82], [0.33, 1.86], [0.05, 1.84], [0, 1.95]], 0xf2ecdf, 20);
  water.add(place(new THREE.CircleGeometry(1.36, 28).rotateX(-Math.PI / 2), F.x, 0.46, F.z), 0x9fd0d8);
  water.add(place(new THREE.CircleGeometry(0.75, 20).rotateX(-Math.PI / 2), F.x, 1.39, F.z), 0x9fd0d8);
  colliders.push(cylinderCollider(F.x, F.z, 1.62, 1.6));

  /* ---- light ---- */
  lampPost(b, colliders, posts, 80.6, 42.2, Math.PI / 4);
  lampPost(b, colliders, posts, 80.6, 51.8, (Math.PI * 3) / 4);
  lampPost(b, colliders, posts, 87, 41.4, -Math.PI / 3);
  lampPost(b, colliders, posts, 87, 52.6, (-Math.PI * 2) / 3);
  lampPost(b, colliders, posts, 87, 33.4, -Math.PI / 2);
  lampPost(b, colliders, posts, 87, 60.6, -Math.PI / 2);
  // under the arcade, before the door
  posts.push(new THREE.Vector3(89.3, 3.5, AXIS));
}

/** Low planting that fills a bed: clipped leaves with a rough top. */
function leaf(k: Kit, x0: number, x1: number, z0: number, z1: number): void {
  const g = new THREE.BoxGeometry(x1 - x0, 0.22, z1 - z0, 8, 1, 14);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + (k.noise(p.getX(i) * 1.4 + 7, p.getZ(i) * 1.4, 2) - 0.5) * 0.24);
  g.computeVertexNormals();
  k.leaf.add(place(g, (x0 + x1) / 2, 0.2, (z0 + z1) / 2), 0xd3e4bd);
}

/** The fountain's water: drops that rise from the top and fall in arcs into the two bowls. */
function jets(): { mesh: THREE.InstancedMesh; update(t: number, near: boolean): void; dispose(): void } {
  const N = 132;
  const geometry = new THREE.OctahedronGeometry(0.02);
  const material = new THREE.MeshStandardMaterial({ color: 0xdff3f8, emissive: 0x9fc4d0, emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.1 });
  const mesh = new THREE.InstancedMesh(geometry, material, N);
  mesh.name = 'hotel-fountain';
  const m = new THREE.Matrix4();
  const R = rng(55);
  const list = Array.from({ length: N }, (_, i) => ({ phase: R(), a: (i % 12) * (TAU / 12), low: i % 2 === 0, s: 0.8 + R() * 0.7 }));
  const set = (t: number) => {
    list.forEach((d, i) => {
      // free fall: up at v0 from height y0, out at a steady speed
      const [y0, y1, v, out, r0] = d.low ? [1.42, 0.47, 1.2, 0.45, 0.78] : [1.88, 1.4, 1.9, 0.62, 0.06];
      const fall = (v + Math.sqrt(v * v + 2 * 10 * (y0 - y1))) / 10;
      const u = ((t / fall + d.phase) % 1) * fall;
      const r = r0 + out * u;
      m.makeScale(d.s, d.s * 1.5, d.s).setPosition(FOUNTAIN.x + Math.cos(d.a) * r, y0 + v * u - 5 * u * u, FOUNTAIN.z + Math.sin(d.a) * r);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  set(0);
  mesh.computeBoundingSphere();
  mesh.boundingSphere!.radius += 0.6;
  return {
    mesh,
    update(t, near) {
      mesh.visible = near;
      if (near) set(t);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

