// Inside the Infinity Hotel: the tall lobby with its reception desk and a staircase that climbs for ever, the student's
// own room, the lounge, the pantry and the laundry, and the room where the mattresses are tried. The endless corridor
// is the exhibit of the station on Hilbert's hotel, and the television, the fridge and the washing machine are exhibits too.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, merge, place, roundedBox } from '../../core/geo';
import { TAU, rng } from '../../core/math';
import { Batch, type Colour } from '../campus/base/kit';
import { BODY, FONT } from '../campus/base/signs';
import { Plates, makeBatches, type Batches, type HallCtx } from '../hall';
import { AXIS, BED, DESK, HOTEL, LOBBY, ROOMS, STAIR, WINDOWS } from './layout';
import { BRASS, CREAM, DARK_WOOD, PLUM, WHITE, WOOD, between, wall, warmFromOutside, type Opening } from './parts';

type C2D = CanvasRenderingContext2D;
const H = HOTEL;
const R = ROOMS;
const L = LOBBY;
const T = H.wall;
const SAGE = 0x7f9c86;
const TEAL = 0x2f6f73;
const LINEN = 0xf6f1e6;

export interface Inside {
  meshes: THREE.Object3D[];
  /** the furniture of the rooms at the back: the pantry, the laundry and the mattress room */
  rear: THREE.Group;
  dispose(): void;
}

export function buildInside(h: HallCtx, b: Batches, colliders: THREE.BufferGeometry[]): Inside {
  const back: Batches = { ...makeBatches(h.mats, 'hotel-rear', { cast: false }), paint: new Batch('hotel-rear-paint', b.paint.material, { uvScale: 2.6, cast: false }), plates: b.plates };
  const tileMap = cementTiles();
  const tileMat = warmFromOutside(new THREE.MeshStandardMaterial({ map: tileMap, vertexColors: true, roughness: 0.42, metalness: 0.02 }));
  const tiles = new Batch('hotel-tiles', tileMat, { cast: false, uvScale: 1.6 });
  const leaf = new Batch('hotel-pots', h.mats.leafSolid, { cast: false, uvScale: 1.3 });
  const lit = new THREE.MeshBasicMaterial({ color: 0xffe9c4, toneMapped: false });
  const glow: THREE.BufferGeometry[] = [];
  const pictures = new Plates('hotel-pictures');
  const k: Rooms = { b, tiles, leaf, glow, pictures, colliders };

  walls(k);
  lobby(k);
  staircase(k);
  guestRoom(k);
  lounge(k);
  service({ ...k, b: back });
  mattressRoom({ ...k, b: back });

  const lamps = new THREE.Mesh(merge(glow), lit);
  lamps.name = 'hotel-lamps';
  const meshes: THREE.Object3D[] = [lamps];
  for (const x of [tiles, leaf, pictures]) {
    const m = x.build();
    if (m) meshes.push(m);
  }
  const rear = new THREE.Group();
  rear.name = 'hotel-rear';
  for (const x of [back.stone, back.timber, back.steel, back.paint]) {
    const m = x.build();
    if (m) rear.add(m);
  }
  return {
    meshes,
    rear,
    dispose() {
      tileMat.dispose();
      tileMap.dispose();
      lit.dispose();
    },
  };
}

interface Rooms {
  b: Batches;
  tiles: Batch;
  leaf: Batch;
  glow: THREE.BufferGeometry[];
  pictures: Plates;
  colliders: THREE.BufferGeometry[];
}

const flat = (x0: number, x1: number, z0: number, z1: number, y: number) => place(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), (x0 + x1) / 2, y, (z0 + z1) / 2);

/** Encaustic floor tiles, one tile 0.4 m wide, four to the texture: a star in each corner, a ring in the middle. */
function cementTiles(): THREE.CanvasTexture {
  const N = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = N;
  const c = canvas.getContext('2d')!;
  const s = N / 4;
  const r = rng(12);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      c.save();
      c.translate((i + 0.5) * s, (j + 0.5) * s);
      const t = 0.96 + r() * 0.06;
      c.fillStyle = `rgb(${236 * t}, ${229 * t}, ${214 * t})`;
      c.fillRect(-s / 2, -s / 2, s, s);
      for (let q = 0; q < 4; q++) {
        c.rotate(Math.PI / 2);
        c.fillStyle = '#8a6f9e';
        c.beginPath();
        c.moveTo(-s / 2, -s / 2);
        c.lineTo(-s / 2 + s * 0.34, -s / 2);
        c.quadraticCurveTo(-s / 2 + s * 0.12, -s / 2 + s * 0.12, -s / 2, -s / 2 + s * 0.34);
        c.fill();
        c.fillStyle = '#7f9c86';
        c.beginPath();
        c.ellipse(0, -s * 0.24, s * 0.07, s * 0.15, 0, 0, TAU);
        c.fill();
      }
      c.strokeStyle = '#8a6f9e';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, s * 0.1, 0, TAU);
      c.stroke();
      c.strokeStyle = 'rgba(90, 80, 70, 0.55)';
      c.lineWidth = 1.6;
      c.strokeRect(-s / 2, -s / 2, s, s);
      c.restore();
    }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/* ------------------------------------------------------------------ walls, floors and ceilings */

/** Panelling along a wall's face: a skirting, a painted dado and a rail. `face` is the wall's face, `out` the way it looks. */
function dado(k: Rooms, along: 'x' | 'z', face: number, out: 1 | -1, a: number, b: number, openings: Opening[], colour: Colour, tall = 1.02): void {
  for (const [p, q] of between(a, b, openings.filter((o) => (o.sill ?? 0) < tall - 0.3).map((o) => ({ from: o.from - 0.15, to: o.to + 0.15 })))) {
    const mid = (p + q) / 2;
    const bar = (d: number, h: number, y: number, c: Colour) => {
      if (along === 'x') k.b.paint.box(q - p, h, d, mid, y, face + (out * d) / 2, c);
      else k.b.paint.box(d, h, q - p, face + (out * d) / 2, y, mid, c);
    };
    bar(0.03, tall, tall / 2, colour);
    bar(0.055, 0.16, 0.08, WHITE);
    bar(0.06, 0.07, tall, WHITE);
  }
}

/** A white surround to a doorway or an arch, on both faces of its wall. */
function surround(k: Rooms, along: 'x' | 'z', at: number, o: Opening, thick = T, colour: Colour = WHITE): void {
  const put = (w: number, h: number, u: number, y: number) => {
    if (along === 'x') k.b.paint.box(w, h, thick + 0.1, u, y, at, colour);
    else k.b.paint.box(thick + 0.1, h, w, at, y, u, colour);
  };
  for (const u of [o.from - 0.06, o.to + 0.06]) put(0.18, o.head + 0.1, u, (o.head + 0.1) / 2);
  put(o.to - o.from + 0.36, 0.22, (o.from + o.to) / 2, o.head + 0.1);
}

function walls(k: Rooms): void {
  const { paint, timber, slabs } = k.b;
  const C = H.ceiling;
  const c = k.colliders;
  const mid = (a: number, b: number) => (a + b) / 2;
  const gd: Opening = { from: L.guestDoor.from, to: L.guestDoor.to, head: L.guestDoor.height };
  const la: Opening = { from: L.loungeArch.from, to: L.loungeArch.to, head: L.loungeArch.height };
  const sa: Opening = { from: L.serviceArch.from, to: L.serviceArch.to, head: L.serviceArch.height };
  const co: Opening = { from: L.corridor.from, to: L.corridor.to, head: L.corridor.height };
  const ma: Opening = { from: L.mattressArch.from, to: L.mattressArch.to, head: L.mattressArch.height };

  // the lobby's four walls run up two floors (its west wall is the hotel's own front)
  const back = L.maxX + T / 2;
  const north = L.minZ - T / 2;
  const south = L.maxZ + T / 2;
  wall(paint, c, 'x', north, H.minX, L.maxX + T, 0, L.ceiling, T, CREAM, [gd]);
  wall(paint, c, 'x', south, H.minX, L.maxX + T, 0, L.ceiling, T, CREAM, [la]);
  wall(paint, c, 'z', back, L.minZ, L.maxZ, 0, L.ceiling, T, CREAM, [sa, co, ma]);
  // the back wall goes on between the front rooms and the back ones
  for (const [a, b] of [[H.minZ, north - T / 2], [south + T / 2, H.maxZ]] as const) wall(paint, c, 'z', back, a, b, 0, C, T, CREAM);
  // the student's room ends here: behind this wall is its bathroom
  wall(paint, c, 'z', R.guest.maxX + T / 2, H.minZ, R.guest.maxZ, 0, C, T, CREAM);
  // between the pantry and the laundry, and the passage's south side
  wall(paint, c, 'z', mid(R.pantry.maxX, R.laundry.minX), H.minZ, R.pantry.maxZ, 0, C, T, CREAM);
  wall(paint, c, 'x', R.service.maxZ + T / 2, R.service.minX, H.maxX, 0, C, T, CREAM);
  surround(k, 'x', north, gd);
  surround(k, 'x', south, la);
  surround(k, 'z', back, sa);
  surround(k, 'z', back, co, T, PLUM);
  surround(k, 'z', back, ma);

  /* ---- floors ---- */
  k.tiles.add(flat(L.minX, L.maxX, L.minZ, L.maxZ, 0.03), 0xffffff);
  k.tiles.add(flat(R.service.minX, R.service.maxX, R.service.minZ, R.service.maxZ, 0.03), 0xdfeae2);
  for (const r of [R.guest, R.lounge, R.mattress]) timber.add(flat(r.minX, r.maxX, r.minZ, r.maxZ, 0.03), r === R.lounge ? 0x9a6a44 : 0xb98a5c);
  // under and beside the corridor, which has a floor of its own: seen only when the camera of its station looks in
  timber.add(flat(R.mattress.minX, R.mattress.maxX, R.service.maxZ + T, R.mattress.minZ, 0.004), 0x6d4a30);
  slabs.add(flat(H.minX - T, H.minX, H.door.from, H.door.to, 0.03), 0xc9bfb0);
  for (const [z0, z1] of [[L.guestDoor.from, L.guestDoor.to]] as const) slabs.add(flat(z0, z1, north - T / 2, north + T / 2, 0.031), 0xc9bfb0);
  slabs.add(flat(la.from, la.to, south - T / 2, south + T / 2, 0.031), 0xc9bfb0);
  for (const o of [sa, ma]) slabs.add(flat(back - T / 2, back + T / 2, o.from, o.to, 0.031), 0xc9bfb0);

  /* ---- ceilings: solid to the camera, with beams ---- */
  const lid = (r: { minX: number; maxX: number; minZ: number; maxZ: number }, y: number, beams: number) => {
    paint.box(r.maxX - r.minX, 0.12, r.maxZ - r.minZ, mid(r.minX, r.maxX), y + 0.06, mid(r.minZ, r.maxZ), WHITE);
    c.push(boxCollider(mid(r.minX, r.maxX), y + 0.15, mid(r.minZ, r.maxZ), r.maxX - r.minX, 0.3, r.maxZ - r.minZ));
    for (let i = 1; i <= beams; i++) paint.box(0.18, 0.2, r.maxZ - r.minZ, r.minX + ((r.maxX - r.minX) * i) / (beams + 1), y - 0.1, mid(r.minZ, r.maxZ), WHITE);
    // a cornice round the top of the walls
    for (const x of [r.minX + 0.07, r.maxX - 0.07]) paint.box(0.14, 0.14, r.maxZ - r.minZ, x, y - 0.07, mid(r.minZ, r.maxZ), WHITE);
    for (const z of [r.minZ + 0.07, r.maxZ - 0.07]) paint.box(r.maxX - r.minX, 0.14, 0.14, mid(r.minX, r.maxX), y - 0.07, z, WHITE);
  };
  lid(R.guest, C, 3);
  lid(R.lounge, C, 4);
  lid(R.service, C, 4);
  // (over the corridor and the mattress room: one ceiling, as the corridor has its own below it)
  lid({ minX: R.mattress.minX, maxX: H.maxX, minZ: R.service.maxZ + T, maxZ: H.maxZ }, C, 4);
  lid(L, L.ceiling, 4);

  /* ---- panelling ---- */
  const front = (from: number, to: number): Opening[] => [...WINDOWS, H.door].filter((w) => w.from > from && w.to < to).map((w) => ({ from: w.from, to: w.to, head: 3 }));
  dado(k, 'x', L.minZ, 1, L.minX, L.maxX, [gd], PLUM, 1.1);
  dado(k, 'x', L.maxZ, -1, L.minX, L.maxX, [la], PLUM, 1.1);
  dado(k, 'z', L.minX, 1, L.minZ, L.maxZ, front(L.minZ, L.maxZ), PLUM, 1.1);
  dado(k, 'z', L.maxX, -1, L.minZ, L.maxZ, [sa, co, ma], PLUM, 1.1);
  const room = (r: { minX: number; maxX: number; minZ: number; maxZ: number }, colour: Colour, o: { n?: Opening[]; s?: Opening[]; w?: Opening[]; e?: Opening[] } = {}) => {
    dado(k, 'x', r.minZ, 1, r.minX, r.maxX, o.n ?? [], colour);
    dado(k, 'x', r.maxZ, -1, r.minX, r.maxX, o.s ?? [], colour);
    dado(k, 'z', r.minX, 1, r.minZ, r.maxZ, o.w ?? [], colour);
    dado(k, 'z', r.maxX, -1, r.minZ, r.maxZ, o.e ?? [], colour);
  };
  room(R.guest, SAGE, { s: [gd], w: front(R.guest.minZ, R.guest.maxZ) });
  room(R.lounge, TEAL, { n: [la], w: front(R.lounge.minZ, R.lounge.maxZ) });
}

/* ------------------------------------------------------------------ furniture */

/** A potted plant: long leaves from a glazed pot. */
function plant(k: Rooms, x: number, z: number, tall = 1.5, pot: Colour = TEAL): void {
  k.b.paint.add(place(new THREE.CylinderGeometry(0.24, 0.17, 0.42, 14), x, 0.24, z), pot);
  k.b.paint.add(place(new THREE.TorusGeometry(0.235, 0.025, 5, 16).rotateX(Math.PI / 2), x, 0.44, z), pot);
  const n = 13;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4;
    const lean = 0.18 + (i / n) * 0.75;
    const len = tall * (0.62 + 0.38 * (((i * 7) % 5) / 5));
    // a leaf is a flat diamond, folded along its rib
    const g = new THREE.ConeGeometry(0.11, len, 4, 1).scale(1, 1, 0.16).translate(0, len / 2, 0);
    g.rotateX(lean).rotateY(a).translate(x, 0.42, z);
    k.leaf.add(g, i % 3 ? 0xd6f0b8 : 0xb4d698);
  }
  k.colliders.push(cylinderCollider(x, z, 0.26, 1.2));
}

const pic = (k: Rooms, w: number, h: number, at: [number, number, number], ry: number, paint: (c: C2D, w: number, h: number) => void, frame: Colour = BRASS, px = 260) => {
  const [s, c] = [Math.sin(ry), Math.cos(ry)];
  k.b.paint.add(place(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.04), at[0], at[1], at[2], 0, ry, 0), frame);
  k.pictures.add(w, h, [at[0] + s * 0.026, at[1], at[2] + c * 0.026], paint, { ry, px });
};

/** A hanging lamp: a cord and a glass globe that glows. */
function pendant(k: Rooms, x: number, z: number, ceiling: number, drop: number, r = 0.2): void {
  k.b.steel.cyl(0.012, 0.012, drop, x, ceiling - drop, z, BRASS, 6);
  k.b.steel.cyl(0.05, 0.09, 0.09, x, ceiling - drop - 0.05, z, BRASS, 10);
  k.glow.push(place(new THREE.SphereGeometry(r, 12, 8).toNonIndexed(), x, ceiling - drop - 0.04 - r, z));
}

/** A lamp for a table: a brass stem and a glowing shade. */
function tableLamp(k: Rooms, x: number, y: number, z: number): void {
  k.b.steel.cyl(0.07, 0.09, 0.03, x, y, z, BRASS, 12);
  k.b.steel.cyl(0.012, 0.012, 0.26, x, y, z, BRASS, 6);
  k.glow.push(place(new THREE.CylinderGeometry(0.085, 0.15, 0.18, 16, 1, true).toNonIndexed(), x, y + 0.33, z));
}

function sofa(k: Rooms, x: number, z: number, yaw: number, w: number, colour: Colour): void {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  const add = (g: THREE.BufferGeometry, c: Colour = colour) => k.b.paint.add(g.applyMatrix4(m), c);
  add(place(roundedBox(w, 0.22, 0.82, 0.06, 3), 0, 0.27, 0));
  const seats = Math.max(1, Math.round(w / 0.75));
  for (let i = 0; i < seats; i++) add(place(roundedBox((w - 0.36) / seats - 0.02, 0.16, 0.62, 0.06, 3), -w / 2 + 0.18 + ((i + 0.5) * (w - 0.36)) / seats, 0.44, 0.08), new THREE.Color(colour).offsetHSL(0, 0, 0.05).getHex());
  add(place(roundedBox(w, 0.5, 0.2, 0.08, 3), 0, 0.6, -0.34, -0.12));
  for (const s of [-1, 1]) {
    add(place(roundedBox(0.19, 0.42, 0.8, 0.08, 3), s * (w / 2 - 0.08), 0.44, 0.02));
    for (const d of [-0.32, 0.32]) add(place(new THREE.CylinderGeometry(0.025, 0.018, 0.17, 8), s * (w / 2 - 0.12), 0.085, d), DARK_WOOD);
  }
  k.colliders.push(boxCollider(x, 0.45, z, w, 0.9, 0.86, yaw));
}

/* ------------------------------------------------------------------ the lobby */

function lobby(k: Rooms): void {
  const { paint, timber, steel, plates } = k.b;
  /* ---- a long carpet on the axis ---- */
  plates.add(8.0, 2.9, [95.1, 0.034, AXIS], (c, w, h) => {
    c.fillStyle = '#4a3160';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#d2a245';
    c.lineWidth = h * 0.018;
    c.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
    c.lineWidth = h * 0.007;
    c.strokeRect(h * 0.1, h * 0.1, w - h * 0.2, h * 0.8);
    // a row of the sign for infinity
    c.lineWidth = h * 0.03;
    const step = h * 0.42;
    const n = Math.floor((w - h * 0.3) / step);
    for (let i = 0; i < n; i++) {
      const cx = w / 2 + (i - (n - 1) / 2) * step;
      c.beginPath();
      for (let j = 0; j <= 60; j++) {
        const a = (j / 60) * TAU;
        const d = 1 + Math.sin(a) ** 2;
        const px = cx + (step * 0.92 * Math.sin(a) * Math.cos(a)) / d;
        const py = h / 2 + (h * 0.3 * Math.cos(a)) / d;
        if (j) c.lineTo(px, py);
        else c.moveTo(px, py);
      }
      c.stroke();
    }
  }, { rx: -Math.PI / 2, px: 110 });

  /* ---- reception ---- */
  const D = DESK;
  timber.box(D.w, 1.02, D.d, D.x, 0.51, D.z, WOOD, 0, 'turn');
  timber.box(D.w + 0.12, 0.05, D.d + 0.14, D.x, 1.05, D.z, DARK_WOOD, 0, 'turn');
  for (let i = 0; i < 4; i++) paint.box(D.w / 4 - 0.12, 0.7, 0.02, D.x - D.w / 2 + ((i + 0.5) * D.w) / 4, 0.52, D.z - D.d / 2 - 0.012, PLUM);
  steel.box(D.w + 0.02, 0.06, 0.04, D.x, 0.1, D.z - D.d / 2 - 0.02, BRASS);
  k.colliders.push(boxCollider(D.x, 0.8, D.z, D.w + 0.1, 1.6, D.d + 0.1));
  plates.add(1.5, 0.26, [D.x, 0.9, D.z - D.d / 2 - 0.03], plaque('RECEPTION'), { ry: Math.PI, px: 300 });
  tableLamp(k, D.x + 1.3, 1.075, D.z);
  // the guest book, a pen, a bell
  paint.add(place(new THREE.BoxGeometry(0.42, 0.03, 0.3), D.x + 0.55, 1.09, D.z - 0.06, 0, 0.1, 0), LINEN);
  paint.add(place(new THREE.BoxGeometry(0.44, 0.02, 0.32), D.x + 0.55, 1.08, D.z - 0.06, 0, 0.1, 0), 0x6b2430);
  steel.add(place(new THREE.SphereGeometry(0.06, 14, 7, 0, TAU, 0, Math.PI / 2), D.x - 0.9, 1.08, D.z - 0.12), BRASS);
  // the rack of keys behind it: a hook for every room, and it never ends either
  const rackZ = L.maxZ - 0.05;
  timber.box(3.2, 1.7, 0.08, D.x, 2.05, rackZ, DARK_WOOD, 0, 'turn');
  plates.add(3.0, 1.5, [D.x, 2.05, rackZ - 0.045], (c, w, h) => {
    c.fillStyle = '#7a4a2c';
    c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    // each row holds more keys than the one above, each smaller
    let n = 1;
    let y = 0;
    let rowH = h * 0.3;
    for (let row = 0; row < 9; row++) {
      const cols = 6 + row * 3;
      const cw = w / cols;
      for (let i = 0; i < cols; i++, n++) {
        const x = (i + 0.5) * cw;
        c.strokeStyle = '#5a3322';
        c.lineWidth = Math.max(1, rowH * 0.03);
        c.strokeRect(i * cw + 1, y + 1, cw - 2, rowH - 2);
        c.fillStyle = '#e4bb5c';
        c.beginPath();
        c.arc(x, y + rowH * 0.36, rowH * 0.12, 0, TAU);
        c.fill();
        c.fillRect(x - rowH * 0.03, y + rowH * 0.4, rowH * 0.06, rowH * 0.34);
        if (rowH > 26) {
          c.fillStyle = '#fff3d8';
          c.font = `700 ${rowH * 0.2}px ${BODY}`;
          c.fillText(String(n), x, y + rowH * 0.87);
        }
      }
      y += rowH;
      rowH *= 0.7;
    }
  }, { ry: Math.PI, px: 230 });
  clockFace(k, D.x, 3.6, rackZ - 0.02, Math.PI, 0.42);

  /* ---- seats by the front windows, plants in the corners ---- */
  sofa(k, 92.0, 50.9, Math.PI / 2 + 0.25, 0.95, 0x6f4b8b);
  timber.cyl(0.32, 0.32, 0.04, 93.0, 0.5, 49.7, WOOD, 20);
  timber.cyl(0.04, 0.05, 0.48, 93.0, 0.02, 49.7, DARK_WOOD, 8);
  k.colliders.push(cylinderCollider(93, 49.7, 0.32, 0.8));
  sofa(k, 91.75, 43.3, Math.PI / 2 - 0.1, 0.95, 0x6f4b8b);
  plant(k, 91.2, 41.75, 1.5);
  plant(k, 91.25, 52.25, 1.2);
  plant(k, 100.75, 49.75, 1.5, PLUM);
  plant(k, 100.75, 44.25, 1.5, PLUM);

  /* ---- the upper floor's gallery, for the eye only: a balcony round three sides with doors behind it ---- */
  const y = 4.75;
  const rail = (along: 'x' | 'z', a: number, b2: number, at: number) => {
    const len = b2 - a;
    const m = (a + b2) / 2;
    if (along === 'x') {
      paint.box(len, 0.24, 0.7, m, y, at < AXIS ? L.minZ + 0.35 : L.maxZ - 0.35, WHITE);
      timber.box(len, 0.07, 0.09, m, y + 1.02, at, WOOD);
    } else {
      paint.box(0.7, 0.24, len, L.maxX - 0.35, y, m, WHITE);
      timber.box(0.09, 0.07, len, at, y + 1.02, m, WOOD, 0, 'turn');
    }
    for (let u = a + 0.12; u < b2; u += 0.2) {
      if (along === 'x') steel.box(0.022, 0.9, 0.022, u, y + 0.56, at, 0x2f2a33);
      else steel.box(0.022, 0.9, 0.022, at, y + 0.56, u, 0x2f2a33);
    }
  };
  rail('x', L.minX, L.maxX - 0.7, L.minZ + 0.66);
  rail('x', L.minX, L.maxX - 0.7, L.maxZ - 0.66);
  rail('z', L.minZ + 0.7, L.maxZ - 0.7, L.maxX - 0.66);
  for (const x of [92.6, 95.4, 98.2])
    for (const [z, ry] of [[L.minZ + 0.02, 0], [L.maxZ - 0.02, Math.PI]] as const) {
      timber.add(place(new THREE.BoxGeometry(1.0, 2.2, 0.05), x, y + 1.22, z, 0, ry, 0), WOOD, 'turn');
      paint.box(1.24, 0.12, 0.08, x, y + 2.4, z, WHITE);
      for (const s of [-1, 1]) paint.box(0.12, 2.3, 0.08, x + s * 0.56, y + 1.2, z, WHITE);
    }

  /* ---- the sign of infinity over the corridor, in lights ---- */
  const eight = new THREE.CatmullRomCurve3(
    Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * TAU;
      const d = 1 + Math.sin(a) ** 2;
      return new THREE.Vector3(L.maxX - 0.16 - 0.05 * Math.sin(a), 6.98 + (1.85 * Math.sin(a) * Math.cos(a)) / d, AXIS + (1.5 * Math.cos(a)) / d);
    }),
    true,
  );
  k.glow.push(new THREE.TubeGeometry(eight, 90, 0.045, 6, true).toNonIndexed());
  paint.box(0.1, 1.9, 3.8, L.maxX - 0.04, 6.98, AXIS, PLUM);
  steel.box(0.12, 0.05, 3.86, L.maxX - 0.06, 7.94, AXIS, BRASS);
  steel.box(0.12, 0.05, 3.86, L.maxX - 0.06, 6.02, AXIS, BRASS);

  /* ---- the chandelier: three rings of globes ---- */
  const cx = 94.7;
  steel.cyl(0.02, 0.02, 1.6, cx, 7.2, AXIS, BRASS, 8);
  for (const [r, cy, n] of [[1.15, 6.55, 14], [0.78, 6.95, 9], [0.4, 7.3, 5]] as const) {
    steel.add(place(new THREE.TorusGeometry(r, 0.025, 6, 40).rotateX(Math.PI / 2), cx, cy, AXIS), BRASS);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      k.glow.push(place(new THREE.SphereGeometry(0.075, 7, 5).toNonIndexed(), cx + Math.cos(a) * r, cy - 0.09, AXIS + Math.sin(a) * r));
      if (i % 3 === 0) steel.beam([cx + Math.cos(a) * r, cy, AXIS + Math.sin(a) * r], [cx, 7.75, AXIS], 0.012, BRASS);
    }
  }
  // wall lamps beside the arches at the back
  for (const z of [44.25, 49.75]) {
    steel.box(0.06, 0.3, 0.1, L.maxX - 0.03, 2.75, z, BRASS);
    k.glow.push(place(new THREE.CylinderGeometry(0.1, 0.07, 0.24, 12).toNonIndexed(), L.maxX - 0.17, 2.85, z));
  }
  // signs over the ways out
  const sign = (text: string, at: [number, number, number], ry: number, w = 1.5) => plates.add(w, 0.3, at, plaque(text), { ry, px: 280 });
  sign('YOUR ROOM', [(L.guestDoor.from + L.guestDoor.to) / 2, 3.12, L.minZ + 0.02], 0);
  sign('LOUNGE', [(L.loungeArch.from + L.loungeArch.to) / 2, 3.66, L.maxZ - 0.02], Math.PI);
  sign('PANTRY AND LAUNDRY', [L.maxX - 0.02, 3.66, (L.serviceArch.from + L.serviceArch.to) / 2], -Math.PI / 2, 2.3);
  sign('MATTRESS ROOM', [L.maxX - 0.02, 3.66, (L.mattressArch.from + L.mattressArch.to) / 2], -Math.PI / 2, 2.1);
}

const plaque = (text: string) => (c: C2D, w: number, h: number) => {
  c.fillStyle = '#412858';
  c.fillRect(0, 0, w, h);
  c.strokeStyle = '#d2a245';
  c.lineWidth = h * 0.05;
  c.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84);
  c.fillStyle = '#fff3d8';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  let size = h * 0.54;
  c.font = `800 ${size}px ${FONT}`;
  const wide = c.measureText(text).width;
  if (wide > w * 0.88) size *= (w * 0.88) / wide;
  c.font = `800 ${size}px ${FONT}`;
  c.fillText(text, w / 2, h * 0.54);
};

/** A clock with no hands that could be wrong: the hotel's own, stopped at ten past ten as in every catalogue. */
function clockFace(k: Rooms, x: number, y: number, z: number, ry: number, r: number): void {
  k.b.steel.add(place(new THREE.CylinderGeometry(r + 0.04, r + 0.04, 0.05, 32).rotateX(Math.PI / 2), x, y, z), BRASS);
  k.b.plates.add(r * 2, r * 2, [x, y, z + Math.cos(ry) * 0.03], (c, w) => {
    c.translate(w / 2, w / 2);
    c.fillStyle = '#fbf6ea';
    c.beginPath();
    c.arc(0, 0, w * 0.49, 0, TAU);
    c.fill();
    c.fillStyle = '#2a2030';
    for (let i = 0; i < 12; i++) {
      c.save();
      c.rotate((i / 12) * TAU);
      c.fillRect(-w * 0.012, -w * 0.45, w * 0.024, w * (i % 3 ? 0.05 : 0.09));
      c.restore();
    }
    for (const [a, len, t] of [[(10 + 1 / 6) / 12, 0.24, 0.035], [10 / 60, 0.36, 0.022]] as const) {
      c.save();
      c.rotate(a * TAU);
      c.fillRect((-w * t) / 2, -w * len, w * t, w * (len + 0.04));
      c.restore();
    }
  }, { ry, px: 300 });
}

/**
 * The staircase that climbs for ever: every step is the one before it made 0.98 times as large, turned by 20°, so the
 * steps get as near as you like to a point under the lobby's ceiling and never reach it.
 */
function staircase(k: Rooms): void {
  const { paint, steel, timber } = k.b;
  const S = STAIR;
  const q = 0.98;
  const turn = Math.PI / 9;
  const start = -Math.PI * 0.62;
  const at = (i: number, r: number, up: number): [number, number, number] => {
    const s = q ** i;
    const a = start - i * turn;
    return [S.x + Math.cos(a) * r * s, S.top * (1 - s) + up * s, S.z + Math.sin(a) * r * s];
  };
  const N = 180;
  for (let i = 0; i < N; i++) {
    const s = q ** i;
    const a = start - i * turn;
    const [x, y, z] = at(i, 0.94, 0.1);
    paint.add(place(new THREE.BoxGeometry(1.42, 0.09, 0.62), x, y + 0.04 * s, z, 0, -a, 0, s), i % 2 ? 0xfaf5ea : 0xeadfcd);
    if (i < 120) {
      const p = at(i, 1.58, 0.14);
      steel.beam(p, [p[0], p[1] + 0.92 * s, p[2]], 0.022 * s, 0x2f2a33);
    }
    const [p0, p1] = [at(i, 1.58, 1.08), at(i + 1, 1.58, 1.08)];
    timber.beam(p0, p1, 0.06 * s, WOOD);
  }
  // the post in the middle narrows with it
  steel.add(place(new THREE.CylinderGeometry(0.004, 0.11, S.top, 10), S.x, S.top / 2, S.z), BRASS);
  k.glow.push(place(new THREE.SphereGeometry(0.05, 8, 6).toNonIndexed(), S.x, S.top + 0.02, S.z));
  k.colliders.push(cylinderCollider(S.x, S.z, S.r, 3.4));
  // a rope across the foot of it
  const foot = [at(-1.4, 0.5, 0), at(-1.4, 1.62, 0)];
  for (const [x, , z] of foot) {
    steel.cyl(0.025, 0.025, 0.9, x, 0, z, BRASS, 8);
    steel.cyl(0.13, 0.13, 0.03, x, 0, z, BRASS, 14);
    steel.add(place(new THREE.SphereGeometry(0.045, 8, 6), x, 0.92, z), BRASS);
  }
  const rope = new THREE.QuadraticBezierCurve3(new THREE.Vector3(foot[0][0], 0.84, foot[0][2]), new THREE.Vector3((foot[0][0] + foot[1][0]) / 2, 0.52, (foot[0][2] + foot[1][2]) / 2), new THREE.Vector3(foot[1][0], 0.84, foot[1][2]));
  k.b.paint.add(new THREE.TubeGeometry(rope, 10, 0.022, 6), 0x8c2140);
}

/* ------------------------------------------------------------------ the student's room */

function guestRoom(k: Rooms): void {
  const { paint, timber, steel, plates } = k.b;
  const r = R.guest;
  const C = H.ceiling;
  /* ---- the bed: four slim posts, white linen, a plum throw ---- */
  const x1 = r.maxX;
  const bx = BED.x;
  const [w, l] = [BED.w, BED.l];
  timber.box(l, 0.24, w, bx, 0.3, BED.z, WOOD);
  timber.box(0.08, 1.25, w + 0.1, x1 - 0.06, 0.72, BED.z, WOOD, 0, 'turn');
  paint.add(place(roundedBox(l - 0.08, 0.26, w - 0.06, 0.08, 3), bx, 0.54, BED.z), LINEN);
  paint.add(place(roundedBox(l * 0.66, 0.09, w + 0.05, 0.04, 3), bx - l * 0.15, 0.645, BED.z), 0xece2f2);
  paint.add(place(roundedBox(0.62, 0.05, w + 0.09, 0.02, 2), bx - l * 0.29, 0.695, BED.z), PLUM);
  for (const s of [-1, 1]) {
    paint.add(place(roundedBox(0.42, 0.17, 0.66, 0.08, 3), x1 - 0.38, 0.75, BED.z + s * 0.4, 0, 0, -0.25), 0xffffff);
    for (const x of [bx - l / 2 + 0.05, x1 - 0.1]) {
      timber.box(0.075, 2.3, 0.075, x, 1.15, BED.z + s * (w / 2 - 0.02), DARK_WOOD);
      timber.add(place(new THREE.SphereGeometry(0.06, 8, 6), x, 2.33, BED.z + s * (w / 2 - 0.02)), DARK_WOOD);
    }
    timber.box(l - 0.1, 0.05, 0.05, (bx - l / 2 + x1) / 2, 2.24, BED.z + s * (w / 2 - 0.02), DARK_WOOD);
    // a table at each side, with a lamp
    const z = BED.z + s * (w / 2 + 0.42);
    timber.box(0.42, 0.5, 0.44, x1 - 0.26, 0.28, z, WOOD);
    steel.add(place(new THREE.SphereGeometry(0.02, 6, 5), x1 - 0.48, 0.38, z), BRASS);
    tableLamp(k, x1 - 0.26, 0.53, z);
    k.colliders.push(boxCollider(x1 - 0.26, 0.4, z, 0.46, 0.8, 0.5));
    // a curtain gathered at each post by the wall
    paint.add(place(new THREE.CylinderGeometry(0.07, 0.11, 1.7, 7), x1 - 0.2, 1.38, BED.z + s * (w / 2 + 0.02)), 0xf3edf7);
  }
  timber.box(0.05, 0.05, w, bx - l / 2 + 0.05, 2.24, BED.z, DARK_WOOD, 0, 'turn');
  paint.add(place(new THREE.BoxGeometry(l - 0.1, 0.012, w), (bx - l / 2 + x1) / 2, 2.28, BED.z), 0xf3edf7);
  k.colliders.push(boxCollider((bx - l / 2 + x1) / 2, 0.5, BED.z, x1 - bx + l / 2, 1, w));
  // a rug beside it
  plates.add(2.6, 1.8, [94.6, 0.036, 36.6], rug('#4f6f5a', '#efe6d2'), { rx: -Math.PI / 2, px: 130 });

  /* ---- the desk under the north wall, with a chair, a lamp and a globe ---- */
  const dx = 92.9;
  const dz = r.minZ + 0.42;
  timber.box(1.7, 0.05, 0.68, dx, 0.76, dz, WOOD, 0, 'turn');
  for (const s of [-1, 1]) timber.box(0.42, 0.72, 0.6, dx + s * 0.6, 0.38, dz, WOOD, 0, 'turn');
  for (const s of [-1, 1]) for (const y of [0.2, 0.42, 0.62]) steel.box(0.12, 0.02, 0.02, dx + s * 0.6, y, dz + 0.31, BRASS);
  tableLamp(k, dx - 0.62, 0.785, dz - 0.08);
  paint.add(place(new THREE.SphereGeometry(0.15, 16, 12), dx + 0.6, 1.0, dz - 0.08), 0x3f7fa6);
  steel.add(place(new THREE.TorusGeometry(0.175, 0.01, 5, 20, Math.PI), dx + 0.6, 1.0, dz - 0.08, 0, 0, -0.4 - Math.PI / 2), BRASS);
  steel.cyl(0.02, 0.08, 0.07, dx + 0.6, 0.785, dz - 0.08, BRASS, 10);
  paint.box(0.34, 0.02, 0.25, dx, 0.8, dz + 0.06, 0xffffff);
  k.colliders.push(boxCollider(dx, 0.5, dz, 1.74, 1, 0.7));
  timber.box(0.46, 0.05, 0.44, dx, 0.46, dz + 0.72, WOOD);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) timber.box(0.04, 0.44, 0.04, dx + sx * 0.2, 0.22, dz + 0.72 + sz * 0.18, DARK_WOOD);
  timber.box(0.44, 0.42, 0.04, dx, 0.74, dz + 0.93, WOOD, 0, 'turn');
  k.colliders.push(boxCollider(dx, 0.45, dz + 0.74, 0.46, 0.9, 0.46));

  /* ---- a wardrobe and the door of the bathroom on the east wall, pictures, a fan ---- */
  timber.box(0.62, 2.3, 1.5, x1 - 0.32, 1.17, 39.7, WOOD);
  paint.box(0.03, 2.0, 0.02, x1 - 0.64, 1.2, 39.7, DARK_WOOD);
  for (const s of [-1, 1]) steel.box(0.03, 0.2, 0.025, x1 - 0.65, 1.15, 39.7 + s * 0.07, BRASS);
  k.colliders.push(boxCollider(x1 - 0.32, 1.2, 39.7, 0.64, 2.4, 1.52));
  pic(k, 1.5, 0.95, [x1 - 0.03, 3.05, BED.z], -Math.PI / 2, seaside);
  pic(k, 0.7, 0.9, [94.9, 2.0, r.minZ + 0.03], 0, palmPrint);
  pic(k, 0.7, 0.9, [96.4, 2.0, r.maxZ - 0.03], Math.PI, palmPrint);
  sofa(k, 91.9, 39.7, Math.PI * 0.72, 0.95, SAGE);
  plant(k, 91.2, 35.4, 1.3, 0xb0623f);
  fan(k, 94.8, 36.6, C);
  for (const [x, z] of [[93, 34.4], [97.2, 38.9]] as const) pendant(k, x, z, C, 0.7, 0.17);
}

/** A ceiling fan with four blades (it hangs still: the nights are cool enough). */
function fan(k: Rooms, x: number, z: number, ceiling: number): void {
  k.b.steel.cyl(0.02, 0.02, 0.55, x, ceiling - 0.55, z, BRASS, 8);
  k.b.steel.cyl(0.1, 0.12, 0.14, x, ceiling - 0.68, z, BRASS, 14);
  for (let i = 0; i < 4; i++) k.b.timber.add(place(new THREE.BoxGeometry(0.72, 0.015, 0.15).translate(0.5, 0, 0), x, ceiling - 0.6, z, 0.12, (i * Math.PI) / 2 + 0.3, 0), WOOD);
}

const rug = (ground: string, line: string) => (c: C2D, w: number, h: number) => {
  c.fillStyle = ground;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = line;
  for (const [d, t] of [[0.05, 0.02], [0.1, 0.008]]) {
    c.lineWidth = h * t;
    c.strokeRect(h * d, h * d, w - 2 * h * d, h * (1 - 2 * d));
  }
  c.fillStyle = line;
  c.globalAlpha = 0.5;
  for (let x = h * 0.24; x < w - h * 0.2; x += h * 0.15)
    for (let y = h * 0.24; y < h * 0.8; y += h * 0.13) {
      c.save();
      c.translate(x, y);
      c.rotate(Math.PI / 4);
      c.fillRect(-h * 0.02, -h * 0.02, h * 0.04, h * 0.04);
      c.restore();
    }
  c.globalAlpha = 1;
};

/** Pictures for the walls, painted here: a beach with a boat, palms, and a night sky. */
function seaside(c: C2D, w: number, h: number): void {
  const sky = c.createLinearGradient(0, 0, 0, h * 0.6);
  sky.addColorStop(0, '#6fa6c9');
  sky.addColorStop(1, '#f4d9b4');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#2f7f8f';
  c.fillRect(0, h * 0.55, w, h * 0.25);
  c.fillStyle = '#e9d2a2';
  c.beginPath();
  c.moveTo(0, h);
  c.lineTo(0, h * 0.8);
  c.quadraticCurveTo(w * 0.5, h * 0.66, w, h * 0.78);
  c.lineTo(w, h);
  c.fill();
  c.fillStyle = '#6b2430';
  c.beginPath();
  c.moveTo(w * 0.58, h * 0.6);
  c.quadraticCurveTo(w * 0.7, h * 0.7, w * 0.84, h * 0.6);
  c.fill();
  c.fillStyle = '#f7efe0';
  c.beginPath();
  c.moveTo(w * 0.7, h * 0.24);
  c.lineTo(w * 0.7, h * 0.58);
  c.lineTo(w * 0.83, h * 0.56);
  c.fill();
}
function palmPrint(c: C2D, w: number, h: number): void {
  c.fillStyle = '#f7f0df';
  c.fillRect(0, 0, w, h);
  c.strokeStyle = '#7b5a3c';
  c.lineWidth = w * 0.035;
  c.beginPath();
  c.moveTo(w * 0.42, h * 0.95);
  c.quadraticCurveTo(w * 0.46, h * 0.6, w * 0.56, h * 0.38);
  c.stroke();
  c.strokeStyle = '#3f7a50';
  c.lineWidth = w * 0.03;
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * (0.02 + i * 0.12);
    c.beginPath();
    c.moveTo(w * 0.56, h * 0.38);
    c.quadraticCurveTo(w * 0.56 + Math.cos(a) * w * 0.26, h * 0.34 + Math.sin(a) * h * 0.24, w * 0.56 + Math.cos(a) * w * 0.4, h * 0.44 + Math.sin(a) * h * 0.16);
    c.stroke();
  }
}

/* ------------------------------------------------------------------ the lounge */

function lounge(k: Rooms): void {
  const { timber, plates, paint, steel } = k.b;
  const r = R.lounge;
  const C = H.ceiling;
  plates.add(4.2, 2.9, [96.2, 0.036, 57.4], rug('#274f55', '#e8d9b0'), { rx: -Math.PI / 2, px: 110 });
  sofa(k, 97.2, 54.55, 0, 2.5, 0x3f7f86);
  sofa(k, 100.35, 57.4, -Math.PI / 2, 1.7, 0x3f7f86);
  timber.cyl(0.3, 0.3, 0.04, 99.95, 0.5, 55.6, WOOD, 20);
  timber.cyl(0.04, 0.05, 0.48, 99.95, 0.02, 55.6, DARK_WOOD, 8);
  tableLamp(k, 99.95, 0.54, 55.6);
  k.colliders.push(cylinderCollider(99.95, 55.6, 0.3, 0.9));
  // a bookcase on the east wall
  const bx = r.maxX - 0.2;
  timber.box(0.36, 2.4, 2.2, bx, 1.22, 60, DARK_WOOD, 0, 'turn');
  const R1 = rng(31);
  for (let s = 0; s < 5; s++) {
    timber.box(0.34, 0.03, 2.1, bx - 0.03, 0.2 + s * 0.45, 60, WOOD, 0, 'turn');
    let z = 59.0;
    while (z < 60.92) {
      const t = 0.035 + R1() * 0.04;
      const tall = 0.24 + R1() * 0.13;
      if (R1() > 0.1) paint.box(0.2, tall, t * 0.92, bx - 0.12, 0.215 + s * 0.45 + tall / 2, z + t / 2, [0x6b2430, 0x2f6f73, 0xc99a3f, 0x5a3f70, 0x39507a, 0xb8623c, 0xe4d8bd][Math.floor(R1() * 7)]);
      z += t;
    }
  }
  k.colliders.push(boxCollider(bx, 1.2, 60, 0.4, 2.4, 2.24));
  pic(k, 1.7, 1.0, [r.maxX - 0.03, 2.35, 57.2], -Math.PI / 2, seaside);
  for (const x of [95.4, 99]) pic(k, 0.75, 0.95, [x, 2.2, r.minZ + 0.03], 0, palmPrint);
  plant(k, 91.25, 58.65, 1.6, PLUM);
  plant(k, 100.8, 53.6, 1.4);
  fan(k, 96, 57.4, C);
  for (const x of [93.2, 98.8]) pendant(k, x, 56.4, C, 0.75, 0.19);
  steel.box(0.02, 0.02, 0.02, 96, C - 0.02, 57.4, BRASS);
}

/* ------------------------------------------------------------------ pantry, laundry and their passage */

function service(k: Rooms): void {
  const { paint, timber, steel, plates, stone } = k.b;
  const C = H.ceiling;
  const { pantry: P, laundry: W } = R;
  // white tiles halfway up the walls
  for (const [along, face, out, a, b] of [
    ['x', P.minZ, 1, P.minX, P.maxX],
    ['x', W.minZ, 1, W.minX, W.maxX],
    ['z', P.minX, 1, P.minZ, L.serviceArch.from - 0.1],
    ['z', P.maxX, -1, P.minZ, P.maxZ],
    ['z', W.minX, 1, W.minZ, W.maxZ],
    ['z', W.maxX, -1, W.minZ, R.service.maxZ],
    ['x', R.service.maxZ, -1, R.service.minX, R.service.maxX],
  ] as const) {
    const m = (a + b) / 2;
    if (along === 'x') {
      paint.box(b - a, 1.5, 0.02, m, 0.75, face + out * 0.01, 0xe9f1ec);
      paint.box(b - a, 0.06, 0.035, m, 1.5, face + out * 0.018, SAGE);
    } else {
      paint.box(0.02, 1.5, b - a, face + out * 0.01, 0.75, m, 0xe9f1ec);
      paint.box(0.035, 0.06, b - a, face + out * 0.018, 1.5, m, SAGE);
    }
  }
  const sign = (text: string, x: number) => {
    paint.box(2.3, 0.46, 0.06, x, 3.3, P.maxZ - 0.02, DARK_WOOD);
    plates.add(2.2, 0.38, [x, 3.3, P.maxZ + 0.015], plaque(text), { px: 240 });
    for (const s of [-1, 1]) steel.cyl(0.012, 0.012, C - 3.52, x + s * 0.9, 3.52, P.maxZ - 0.02, BRASS, 6);
  };
  sign('PANTRY', (P.minX + P.maxX) / 2);
  sign('LAUNDRY', (W.minX + W.maxX) / 2);

  /* ---- the pantry's counter along its west wall, with a kettle, jars and cups ---- */
  const cz = 36.1;
  const cl = 3.6;
  timber.box(0.56, 0.86, cl, P.minX + 0.29, 0.45, cz, SAGE, 0, 'turn');
  stone.box(0.62, 0.05, cl + 0.04, P.minX + 0.31, 0.905, cz, 0xe8e2d6);
  for (let i = 0; i < 4; i++) steel.box(0.02, 0.02, 0.16, P.minX + 0.585, 0.74, cz - cl / 2 + (i + 0.5) * (cl / 4), BRASS);
  k.colliders.push(boxCollider(P.minX + 0.3, 0.7, cz, 0.62, 1.4, cl));
  timber.box(0.26, 0.03, 2.8, P.minX + 0.14, 1.85, cz, WOOD, 0, 'turn');
  for (let i = 0; i < 9; i++) {
    const z = cz - 1.2 + i * 0.3;
    if (i % 2) paint.add(place(new THREE.CylinderGeometry(0.05, 0.04, 0.1, 10), P.minX + 0.15, 1.915, z), [0xd98f57, 0xffffff][i % 4 === 1 ? 0 : 1]);
    else {
      paint.add(place(new THREE.CylinderGeometry(0.075, 0.075, 0.2, 12), P.minX + 0.15, 1.965, z), [0xe4c890, 0xb7643d, 0x8a5a34, 0xf0e4c6, 0x9db07b][(i / 2) % 5]);
      timber.cyl(0.078, 0.078, 0.04, P.minX + 0.15, 2.065, z, DARK_WOOD, 12);
    }
  }
  // the kettle and a tray of cups
  steel.add(place(new THREE.SphereGeometry(0.12, 14, 10), P.minX + 0.3, 1.04, cz + 1.2, 0, 0, 0, [1, 0.95, 1]), 0xc9ced4);
  steel.add(place(new THREE.TorusGeometry(0.09, 0.012, 5, 14, Math.PI), P.minX + 0.3, 1.13, cz + 1.2, 0, Math.PI / 2, 0), 0x2f2a33);
  steel.beam([P.minX + 0.4, 1.04, cz + 1.2], [P.minX + 0.5, 1.12, cz + 1.2], 0.03, 0xc9ced4);
  timber.box(0.36, 0.02, 0.5, P.minX + 0.32, 0.94, cz + 0.55, WOOD);
  for (const [dx, dz] of [[0.24, 0.4], [0.24, 0.58], [0.4, 0.42], [0.4, 0.66]] as const) paint.add(place(new THREE.CylinderGeometry(0.045, 0.034, 0.08, 12), P.minX + dx, 0.99, cz + dz), 0xffffff);
  // a bowl of fruit
  paint.add(place(new THREE.CylinderGeometry(0.17, 0.08, 0.09, 16), P.minX + 0.32, 0.975, cz - 0.5), TEAL);
  for (const [dx, dz, c] of [[0, 0, 0xe08a2c], [0.08, 0.05, 0xd8a62f], [-0.07, 0.05, 0xc33d2e], [0.02, -0.08, 0x7fae3a]] as const) paint.add(place(new THREE.SphereGeometry(0.055, 10, 8), P.minX + 0.32 + dx, 1.05, cz - 0.5 + dz), c);

  /* ---- the laundry: shelves of folded towels on the east wall, a basket, and an ironing board ---- */
  const sx = W.maxX - 0.24;
  for (const y of [0.5, 1.0, 1.5, 2.0]) timber.box(0.44, 0.04, 2.2, sx, y, 37.0, WOOD, 0, 'turn');
  for (const z of [35.9, 38.1]) timber.box(0.44, 2.2, 0.04, sx, 1.1, z, WOOD);
  const colours = [0xffffff, 0xece2f2, 0xdfeae2, 0xf6e7c8];
  for (let s = 0; s < 4; s++) for (let i = 0; i < 3; i++) for (let n = 0; n < 4; n++) if ((s * 5 + i * 3 + n) % 7 !== 6) paint.add(place(roundedBox(0.34, 0.075, 0.52, 0.03, 2), sx - 0.02, 0.56 + s * 0.5 + n * 0.077, 36.3 + i * 0.7), colours[(s + i) % 4]);
  k.colliders.push(boxCollider(sx, 1.1, 37, 0.48, 2.2, 2.26));
  const basket = (x: number, z: number, heap: Colour) => {
    timber.add(place(new THREE.CylinderGeometry(0.32, 0.26, 0.5, 14, 3, true), x, 0.28, z), 0xd2a874);
    timber.add(place(new THREE.TorusGeometry(0.32, 0.03, 6, 18).rotateX(Math.PI / 2), x, 0.53, z), 0xb98a54);
    paint.add(place(new THREE.SphereGeometry(0.29, 12, 6, 0, TAU, 0, Math.PI / 2), x, 0.48, z, 0, 0, 0, [1, 0.55, 1]), heap);
    k.colliders.push(cylinderCollider(x, z, 0.34, 0.9));
  };
  basket(107.65, 37.3, 0xe4d6ef);
  basket(107.6, 36.4, 0xffffff);
  /* ---- the housekeeper's trolley in the passage, and pictures ---- */
  timber.box(1.3, 0.06, 0.56, 109.6, 0.28, 43.75, WOOD, 0, 'turn');
  timber.box(1.3, 0.06, 0.56, 109.6, 0.98, 43.75, WOOD, 0, 'turn');
  for (const a of [-0.62, 0.62]) for (const c of [-0.25, 0.25]) steel.cyl(0.018, 0.018, 0.86, 109.6 + a, 0.12, 43.75 + c, BRASS, 6);
  for (let i = 0; i < 3; i++) for (let n = 0; n < 3; n++) paint.add(place(roundedBox(0.34, 0.08, 0.44, 0.03, 2), 109.18 + i * 0.42, 0.35 + n * 0.082, 43.75), colours[i]);
  for (let i = 0; i < 6; i++) paint.cyl(0.035, 0.035, 0.16, 109.1 + i * 0.2, 1.01, 43.75, [0xffffff, 0x9fc6d8, 0xe4c890][i % 3], 10);
  k.colliders.push(boxCollider(109.6, 0.6, 43.75, 1.4, 1.2, 0.6));
  pic(k, 0.7, 0.9, [105, 2.35, R.service.maxZ - 0.03], Math.PI, palmPrint);
  plant(k, 102.1, 43.75, 1.2);
  for (const [x, z] of [[104.2, 36], [109.8, 36], [104.2, 41.4], [109.8, 41.4]] as const) pendant(k, x, z, C, 0.9, 0.17);
}

/* ------------------------------------------------------------------ the mattress room */

function mattressRoom(k: Rooms): void {
  const { timber, paint, plates } = k.b;
  const r = R.mattress;
  const C = H.ceiling;
  dado(k, 'x', r.maxZ, -1, r.minX, r.maxX, [], 0x44618a);
  dado(k, 'z', r.minX, 1, r.minZ, r.maxZ, [{ from: L.mattressArch.from, to: L.mattressArch.to, head: 3 }], 0x44618a);
  dado(k, 'z', r.maxX, -1, r.minZ, r.maxZ, [], 0x44618a);
  plates.add(5.2, 2.6, [107.05, 0.036, 57.2], rug('#33507c', '#e9e2cf'), { rx: -Math.PI / 2, px: 100 });
  // shelves of pillows on the east wall
  const x = r.maxX - 0.26;
  for (const y of [0.35, 0.95, 1.55, 2.15]) timber.box(0.5, 0.04, 3.0, x, y, 55.2, WOOD, 0, 'turn');
  for (const z of [53.7, 55.2, 56.7]) timber.box(0.5, 2.3, 0.04, x, 1.15, z, WOOD);
  for (let s = 0; s < 4; s++) for (let i = 0; i < 4; i++) if ((s + i * 3) % 5 !== 4) paint.add(place(roundedBox(0.4, 0.16, 0.6, 0.075, 3), x - 0.02, 0.46 + s * 0.6, 54.05 + i * 0.75), [0xffffff, 0xdfe8f4, 0xece2f2][(s + i) % 3]);
  k.colliders.push(boxCollider(x, 1.2, 55.2, 0.54, 2.4, 3.1));
  plant(k, 102.15, 53.4, 1.4);
  for (const [px, pz] of [[104.4, 57.4], [109.7, 57.4], [107.05, 53.6]] as const) pendant(k, px, pz, C, 0.8, 0.18);
}
