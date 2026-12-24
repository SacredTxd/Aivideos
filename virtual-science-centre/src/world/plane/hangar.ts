// The hangar building and its apron: floor, walls, roof, steel frames, the slid-open door, lamps, floor
// markings and ground equipment. All of it can be seen from the campus through the open door.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import type { Batches } from '../hall';
import { FONT, HALL_COLOURS } from '../campus/base/signs';
import { ANCHORS, AREA, GATE, HANGAR as H, JET } from './layout';
import { Surface, triangulate, type P3 } from './shapes';
import { fitText } from '../../core/lettering';

const WALL = 0xdfe3e7;
const PLINTH = 0xa4a9af;
const FRAME = 0x8fa0b1;
const TEAL = 0x1c7f9c;
const YELLOW = 0xe2a51f;
const T = 0.5; // wall thickness

/** two more ways through the screen of trees, one on each side of the promenade: where along z, and how wide. What lies in line with them from inside the hangar is open lawn. */
const SCREEN_GAPS = [-19, 25] as const;
const SCREEN_GAP = 3.4;

/** A wall standing in a plane of constant x: an outline in (z, y), given thickness. */
function gable(outline: [number, number][], x: number): THREE.BufferGeometry {
  const s = new Surface();
  const { points, faces } = triangulate(outline);
  for (const f of faces) {
    const [a, b, c] = f.map((q) => points[q]);
    for (const side of [-1, 1]) s.tri([x + (side * T) / 2, a[1], a[0]], [x + (side * T) / 2, b[1], b[0]], [x + (side * T) / 2, c[1], c[0]], [side, 0, 0]);
  }
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];
    if (a[1] === 0 && b[1] === 0) continue; // nothing under the wall
    const n: P3 = [0, -(b[0] - a[0]), b[1] - a[1]];
    const l = Math.hypot(n[1], n[2]) || 1;
    const out: P3 = [0, n[1] / l, n[2] / l];
    // the outline runs anticlockwise seen from +x looking at (z right, y up) mirrored, so test which way is out
    const mid: [number, number] = [(a[0] + b[0]) / 2 + out[2] * 0.05, (a[1] + b[1]) / 2 + out[1] * 0.05];
    const sign = inside(mid, outline) ? -1 : 1;
    s.quad([x - T / 2, a[1], a[0]], [x + T / 2, a[1], a[0]], [x + T / 2, b[1], b[0]], [x - T / 2, b[1], b[0]], [0, out[1] * sign, out[2] * sign]);
  }
  return s.geometry();
}

function inside(p: [number, number], poly: [number, number][]): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) hit = !hit;
  }
  return hit;
}

/** height of the roof's underside above a point z */
export const roofAt = (z: number): number => H.ridge - (Math.abs(z - 1) * (H.ridge - H.eave)) / ((H.maxZ - H.minZ) / 2);

export interface Hangar {
  colliders: THREE.BufferGeometry[];
  /** the lamps under the roof, to be drawn with a glowing material */
  glow: THREE.BufferGeometry[];
}

/** The side door in the south wall: the wall over it, a yellow frame, a leaf slid back on each side, and its name inside and out. */
function sideDoor(b: Batches, colliders: THREE.BufferGeometry[], z: number): void {
  const D = H.side;
  const w = D.to - D.from;
  const x = (D.from + D.to) / 2;
  b.paint.box(w, H.eave - D.height, T, x, (H.eave + D.height) / 2, z, WALL);
  colliders.push(boxCollider(x, (H.eave + D.height) / 2, z, w, H.eave - D.height, T));
  for (const s of [-1, 1]) {
    b.paint.box(0.16, D.height, T + 0.14, x + s * (w / 2 + 0.02), D.height / 2, z, YELLOW);
    // the leaves hang on the outside and stay open
    b.paint.box(w / 2, D.height, 0.1, x + s * (w * 0.75 + 0.1), D.height / 2, z + T / 2 + 0.1, 0xc9d2da);
    b.glass.box(w / 2 - 0.7, 0.8, 0.12, x + s * (w * 0.75 + 0.1), 1.9, z + T / 2 + 0.1, 0x9fc4d8);
  }
  b.paint.box(w + 0.36, 0.16, T + 0.14, x, D.height + 0.06, z, YELLOW);
  b.steel.box(w * 2 + 0.6, 0.12, 0.14, x, D.height + 0.12, z + T / 2 + 0.12, FRAME);
  const name = (title: string) => (c: CanvasRenderingContext2D, wide: number, high: number) => {
    c.fillStyle = HALL_COLOURS.plane.main;
    c.fillRect(0, 0, wide, high);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${high * 0.5}px ${FONT}`;
    fitText(c, title, wide / 2, high * 0.54, wide * 0.92);
  };
  b.plates.add(4.6, 0.8, [x, D.height + 0.75, z + T / 2 + 0.02], name('Aviation hangar'), { px: 150 });
  b.plates.add(5.2, 0.7, [x, D.height + 0.6, z - T / 2 - 0.02], name('To the hotel and main building'), { ry: Math.PI, px: 150 });
}

export function buildHangar(b: Batches, detail: boolean): Hangar {
  const colliders: THREE.BufferGeometry[] = [];
  const glow: THREE.BufferGeometry[] = [];
  const A = AREA;
  const mx = (H.minX + H.maxX) / 2;
  const mz = (H.minZ + H.maxZ) / 2;
  const lenX = H.maxX - H.minX;
  const lenZ = H.maxZ - H.minZ;
  const flat = (w: number, d: number, x: number, z: number, y = 0.012) => place(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), x, y, z);

  /* ---------------- ground ---------------- */
  const x0 = H.minX + T / 2;
  const x1 = H.maxX + T / 2;
  b.slabs.add(flat(x0 - A.minX, A.maxZ - A.minZ, (A.minX + x0) / 2, (A.minZ + A.maxZ) / 2), 0xd8d4cb);
  b.slabs.add(flat(A.maxX - x0, H.minZ - T / 2 - A.minZ, (A.maxX + x0) / 2, (A.minZ + H.minZ - T / 2) / 2), 0xd8d4cb);
  b.slabs.add(flat(A.maxX - x0, A.maxZ - H.maxZ - T / 2, (A.maxX + x0) / 2, (A.maxZ + H.maxZ + T / 2) / 2), 0xd8d4cb);
  b.slabs.add(flat(A.maxX - x1, lenZ + T, (A.maxX + x1) / 2, mz), 0xd8d4cb);
  // the hangar floor: smooth pale concrete
  b.stone.add(flat(x1 - x0, lenZ + T, (x0 + x1) / 2, mz), 0xc3c7cb);

  /* ---------------- walls ---------------- */
  for (const z of [H.minZ, H.maxZ]) {
    // (the south wall has a side door)
    const D = H.side;
    const [w0, w1] = [mx - (lenX + T) / 2, mx + (lenX + T) / 2];
    for (const [a, c] of z === H.maxZ ? [[w0, D.from], [D.to, w1]] : [[w0, w1]]) {
      b.stone.box(c - a, 1.2, T + 0.06, (a + c) / 2, 0.6, z, PLINTH);
      b.paint.box(c - a, H.eave - 1.2, T, (a + c) / 2, (H.eave + 1.2) / 2, z, WALL);
      colliders.push(boxCollider((a + c) / 2, H.eave / 2, z, c - a, H.eave, T));
    }
    if (z === H.maxZ) sideDoor(b, colliders, z);
    b.paint.box(lenX + T, 0.8, T + 0.05, mx, 9.9, z, TEAL);
    // a band of high windows
    for (let i = 0; i < 6; i++) b.glass.box(7.2, 1.7, T + 0.04, H.minX + 5.4 + i * 9.6, 7.6, z, 0x9fc4d8);
  }
  const zn = H.minZ - T / 2;
  const zs = H.maxZ + T / 2;
  const peak = H.ridge + 0.05;
  b.paint.add(
    gable(
      [
        [zn, 0],
        [zs, 0],
        [zs, H.eave],
        [1, peak],
        [zn, H.eave],
      ],
      H.maxX,
    ),
    WALL,
  );
  b.paint.add(
    gable(
      [
        [zn, 0],
        [H.doorMinZ, 0],
        [H.doorMinZ, H.doorHeight],
        [H.doorMaxZ, H.doorHeight],
        [H.doorMaxZ, 0],
        [zs, 0],
        [zs, H.eave],
        [1, peak],
        [zn, H.eave],
      ],
      H.minX,
    ),
    WALL,
  );
  colliders.push(boxCollider(H.maxX, H.eave / 2, mz, T, H.eave, lenZ + T));
  colliders.push(boxCollider(H.minX, H.eave / 2, (zn + H.doorMinZ) / 2, T, H.eave, H.doorMinZ - zn));
  colliders.push(boxCollider(H.minX, H.eave / 2, (zs + H.doorMaxZ) / 2, T, H.eave, zs - H.doorMaxZ));
  colliders.push(boxCollider(H.minX, (H.doorHeight + peak) / 2, mz, T, peak - H.doorHeight, lenZ));
  // The door's leaves hang on two tracks outside the wall. They are shut across the nose of the jet and slid
  // back from the south end of the opening, which is the way in.
  const leaf = (za: number, zb: number, x: number) => {
    const zc = (za + zb) / 2;
    b.paint.box(0.22, H.doorHeight - 0.2, zb - za, x, (H.doorHeight - 0.2) / 2 + 0.05, zc, 0xc9d2da);
    b.paint.box(0.3, 0.5, zb - za + 0.1, x, 0.3, zc, YELLOW);
    b.glass.box(0.26, 1.5, zb - za - 1.2, x, 6.4, zc, 0x9fc4d8);
    if (detail) for (const y of [2.4, 4.6, 8.4, 10.2]) b.steel.box(0.3, 0.14, zb - za, x, y, zc, FRAME);
  };
  const shut = H.openMinZ - (H.doorMinZ - 0.3);
  for (let i = 0; i < 4; i++) {
    const za = H.doorMinZ - 0.3 + (i * shut) / 4;
    leaf(za + 0.04, za + shut / 4 - 0.04, H.minX - 0.42);
    b.steel.box(0.32, H.doorHeight - 0.2, 0.2, H.minX - 0.42, (H.doorHeight - 0.2) / 2 + 0.05, za + shut / 4, FRAME);
  }
  leaf(H.openMinZ - 9.4, H.openMinZ - 0.15, H.minX - 0.72);
  leaf(H.doorMaxZ + 0.15, zs - 0.1, H.minX - 0.42);
  colliders.push(boxCollider(H.minX - 0.5, H.doorHeight / 2, (H.doorMinZ + H.openMinZ) / 2, 0.8, H.doorHeight, H.openMinZ - H.doorMinZ + 0.4));
  b.steel.box(0.5, 0.36, zs - zn, H.minX - 0.42, H.doorHeight + 0.1, mz, FRAME);
  b.steel.box(0.3, 0.05, zs - zn, H.minX - 0.42, 0.03, mz, 0x6f7a86);
  // the hall's name over the door, lettered straight on to the wall
  b.plates.add(
    22,
    2.2,
    [H.minX - T / 2 - 0.02, 13.35, 1],
    (c, w, h) => {
      c.fillStyle = HALL_COLOURS.plane.dark;
      c.font = `800 ${Math.round(h * 0.78)}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('AVIATION HANGAR', w / 2, h * 0.54, w * 0.96);
    },
    { ry: -Math.PI / 2, px: 80 },
  );
  // facing the gate, on the shut leaves: which way to walk
  b.plates.add(
    9,
    2.4,
    [H.minX - 0.42 - 0.13, 3.1, (GATE.from + GATE.to) / 2],
    (c, w, h) => {
      c.fillStyle = HALL_COLOURS.plane.main;
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff';
      c.font = `800 ${Math.round(h * 0.5)}px ${FONT}`;
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.fillText('WAY IN', w * 0.07, h * 0.54);
      // an arrow to the right: towards the open end of the door
      const y = h * 0.5;
      c.strokeStyle = '#ffffff';
      c.lineWidth = h * 0.13;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(w * 0.6, y);
      c.lineTo(w * 0.9, y);
      c.moveTo(w * 0.82, y - h * 0.24);
      c.lineTo(w * 0.9, y);
      c.lineTo(w * 0.82, y + h * 0.24);
      c.stroke();
    },
    { ry: -Math.PI / 2, px: 60 },
  );
  /* ---------------- screens of mast trees ---------------- */
  // Tall, narrow trees planted close in two rows, as they are along many roads in Singapore. One screen lines
  // the front of the grounds, with a wide gap at the promenade and a narrower one further along on each side. A shorter one runs out from the door
  // beside the way in. Between them they cut every line of sight from inside the hangar to the campus, so the
  // campus can be thinned out while the camera is indoors without anything being seen to change. Each screen
  // is solid to about 7 m, higher than any line from a camera in the hangar to the campus's lawns.
  const crown = new THREE.LatheGeometry(
    [
      [0.05, 0.45],
      [0.75, 0.9],
      [1.08, 2.6],
      [1.02, 5.2],
      [0.74, 7.1],
      [0.32, 8.3],
      [0, 8.8],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    detail ? 7 : 6,
  );
  const GREENS = [0x2f6b3a, 0x39783f, 0x2a6136];
  let planted = 0;
  const tree = (x: number, z: number) => {
    const size = 0.95 + ((planted * 37) % 11) / 100;
    b.stone.add(place(crown.clone(), x, 0, z, 0, planted * 1.3, 0, size), GREENS[planted % 3]);
    b.stone.cyl(0.1, 0.15, 0.9, x, 0, z, 0x6b4a2f, 5);
    planted++;
  };
  for (const [za, zb] of [
    [A.minZ - 0.4, GATE.from - 1.0],
    [GATE.to + 1.0, A.maxZ + 0.4],
  ]) {
    for (const [x, shift] of [
      [A.minX + 1.15, 0],
      [A.minX + 2.25, 0.85],
    ]) {
      // the trees are counted from the gap outwards, so one always stands at its edge
      const n = Math.floor((zb - za - shift) / 1.7);
      for (let i = 0; i <= n; i++) {
        const z = za < 0 ? zb - shift - i * 1.7 : za + shift + i * 1.7;
        if (!SCREEN_GAPS.some((g) => Math.abs(z - g) < SCREEN_GAP / 2 + 0.95)) tree(x, z);
      }
    }
    // solid on both sides of the gap in this half
    const g = SCREEN_GAPS.find((v) => v > za && v < zb)!;
    for (const [a, c] of [[za, g - SCREEN_GAP / 2], [g + SCREEN_GAP / 2, zb]]) colliders.push(boxCollider(A.minX + 1.7, 2, (a + c) / 2, 3.2, 4, c - a));
  }
  // the screen by the door: every line from the way in to the gap crosses z = openMinZ between x = 47 and the door
  for (const x of [46.3, 48.0, 49.7, 51.25]) tree(x, H.openMinZ - 0.5);
  for (const x of [47.15, 48.85, 50.55]) tree(x, H.openMinZ + 0.6);
  colliders.push(boxCollider(48.85, 2, H.openMinZ + 0.05, 7.1, 4, 3.0));
  crown.dispose();

  /* ---------------- roof ---------------- */
  const run = lenZ / 2 + 0.9;
  const rise = ((H.ridge - H.eave) * run) / (lenZ / 2);
  const slope = Math.atan2(rise, run);
  const len = Math.hypot(run, rise);
  for (const side of [-1, 1]) {
    const cz = 1 + (side * run) / 2;
    const cy = H.ridge + 0.2 - rise / 2;
    const n = new THREE.Vector3(0, Math.cos(slope), side * Math.sin(slope));
    const c = new THREE.Vector3(mx, cy, cz);
    const v = new THREE.Vector3();
    b.paint.add(place(new THREE.BoxGeometry(lenX + 1.6, 0.26, len), mx, cy, cz, side * slope), 0xa9b6c2, 'box', (p, col) => {
      // pale underneath, to bounce the lamps' light
      if (v.copy(p).sub(c).dot(n) < 0) col.set(0xe3eaf0);
    });
  }
  b.paint.box(lenX + 1.6, 0.2, 1.3, mx, H.ridge + 0.3, 1, 0x8e9ba8);

  /* ---------------- steel frames ---------------- */
  const frames = 7;
  const zc0 = H.minZ + 0.55;
  const zc1 = H.maxZ - 0.55;
  for (let i = 0; i < frames; i++) {
    const x = H.minX + 0.6 + (i * (lenX - 1.2)) / (frames - 1);
    for (const z of [zc0, zc1]) b.steel.box(0.42, H.eave - 0.2, 0.6, x, (H.eave - 0.2) / 2, z, FRAME);
    const yr = (z: number) => roofAt(z) - 0.45;
    b.steel.beam([x, yr(zc0), zc0], [x, yr(1), 1], 0.5, FRAME);
    b.steel.beam([x, yr(zc1), zc1], [x, yr(1), 1], 0.5, FRAME);
    b.steel.beam([x, 9.4, zc0], [x, yr(zc0 + 5) - 0.2, zc0 + 5], 0.3, FRAME);
    b.steel.beam([x, 9.4, zc1], [x, yr(zc1 - 5) - 0.2, zc1 - 5], 0.3, FRAME);
    b.steel.beam([x, yr(-8), -8], [x, yr(10), 10], 0.3, FRAME);
  }
  for (const z of [-22, -15, -8, 10, 17, 24]) b.steel.beam([H.minX + 0.6, roofAt(z) - 0.12, z], [H.maxX - 0.6, roofAt(z) - 0.12, z], 0.2, FRAME);
  // lamps under the roof: long glowing panels in three rows
  for (const z of [-15, 1, 17])
    for (let i = 0; i < frames - 1; i++) {
      const x = H.minX + 0.6 + ((i + 0.5) * (lenX - 1.2)) / (frames - 1);
      const y = roofAt(z) - (z === 1 ? 1.3 : 0.9);
      glow.push(place(new THREE.BoxGeometry(3.2, 0.06, 0.7), x, y, z));
      b.paint.box(3.4, 0.14, 0.9, x, y + 0.1, z, 0x59626d);
      if (detail) for (const dx of [-1.4, 1.4]) b.steel.beam([x + dx, y + 0.15, z], [x + dx, roofAt(z) - 0.2, z], 0.05, FRAME);
    }

  /* ---------------- floor markings ---------------- */
  const line = (w: number, d: number, x: number, z: number, colour: number, ry = 0) => b.paint.box(w, 0.014, d, x, 0.022, z, colour, ry);
  // the nose wheel's guide line and stop bar
  line(JET.x + 7 - H.minX - 1.5, 0.16, (JET.x + 7 + H.minX + 1.5) / 2, JET.z, YELLOW);
  line(0.16, 2.2, JET.x + 7, JET.z, YELLOW);
  // a painted path from the gate, round the trees by the door, to the way in
  const path = (ax: number, az: number, bx: number, bz: number) => line(Math.hypot(bx - ax, bz - az) + 1.7, 1.7, (ax + bx) / 2, (az + bz) / 2, 0x2f93ad, -Math.atan2(bz - az, bx - ax));
  const turn: [number, number] = [A.minX + 4.75, (H.openMinZ + H.doorMaxZ) / 2 - 0.4];
  path(A.minX + 4.4, (GATE.from + GATE.to) / 2, turn[0], turn[1]);
  path(turn[0], turn[1], H.minX + 1.4, (H.openMinZ + H.doorMaxZ) / 2);
  // a walkway from the open end of the door to the forward airstairs
  const foot: [number, number] = [JET.x + (JET.doors[0].from + JET.doors[0].to) / 2, JET.z + JET.stairsEnd + 1.3];
  const from: [number, number] = [H.minX + 1.4, (H.openMinZ + H.doorMaxZ) / 2];
  const dx = foot[0] - from[0];
  const dz = foot[1] - from[1];
  line(Math.hypot(dx, dz), 1.7, (from[0] + foot[0]) / 2, (from[1] + foot[1]) / 2, 0x2f93ad, -Math.atan2(dz, dx));
  for (const d of JET.doors) {
    const x = JET.x + (d.from + d.to) / 2;
    const z = JET.z + JET.stairsEnd + 1.3;
    line(2.6, 0.14, x, z - 1.2, YELLOW);
    line(2.6, 0.14, x, z + 1.2, YELLOW);
    line(0.14, 2.54, x - 1.3, z, YELLOW);
    line(0.14, 2.54, x + 1.3, z, YELLOW);
  }
  // a teal mat where each exhibit on the floor stands
  for (const a of Object.values(ANCHORS)) {
    if (a.y > 0.5) continue;
    const f = a.yaw === 0 ? 1 : -1;
    line(4.6, 5.4, a.x, a.z + f * 1.5, 0x2f93ad);
    // the paler middle sits a little higher than its border, so the two tops never share a plane
    b.paint.box(4.2, 0.014, 5.0, a.x, 0.03, a.z + f * 1.5, 0x3aa3bd);
  }

  /* ---------------- ground equipment ---------------- */
  const cone = (x: number, z: number) => {
    b.paint.box(0.36, 0.04, 0.36, x, 0.02, z, 0x23272d);
    b.paint.cyl(0.03, 0.15, 0.55, x, 0.04, z, 0xf0641e, 8);
    b.paint.cyl(0.075, 0.105, 0.14, x, 0.24, z, 0xf4f4f0, 8);
  };
  // cones round the wing tips and the tail
  for (const side of [1, -1]) {
    for (const [X, Z] of [
      [23.4, 20.4],
      [26.6, 20.9],
      [28.2, 19.2],
      [43, 8.6],
    ])
      cone(JET.x + X, JET.z + side * Z);
  }
  cone(JET.x - 1.2, JET.z - 1.4);
  cone(JET.x - 1.2, JET.z + 1.4);
  // a fuel bowser by the starboard wing
  {
    const x = 72.4;
    const z = -16.2;
    b.paint.box(3.4, 0.16, 1.5, x, 0.62, z, 0x3c444d);
    b.paint.add(place(new THREE.CylinderGeometry(0.72, 0.72, 2.9, 16), x - 0.1, 1.42, z, 0, 0, Math.PI / 2), 0xf1f3f4);
    b.paint.add(place(new THREE.CylinderGeometry(0.735, 0.735, 0.5, 16), x - 0.1, 1.42, z, 0, 0, Math.PI / 2), TEAL);
    b.steel.cyl(0.16, 0.16, 0.14, x + 0.4, 2.12, z, 0x9aa6b2, 10);
    b.paint.box(0.5, 0.9, 1.2, x + 1.75, 1.15, z, 0x3c444d);
    for (const [wx, wz] of [
      [-1.1, -0.72],
      [-1.1, 0.72],
      [1.1, -0.72],
      [1.1, 0.72],
    ])
      b.paint.add(place(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 12), x + wx, 0.3, z + wz, Math.PI / 2), 0x1c1e22);
    b.steel.beam([x - 1.7, 0.6, z], [x - 3.0, 0.45, z], 0.07, 0x6f7a86);
    colliders.push(boxCollider(x, 1.1, z, 3.6, 2.2, 1.6));
  }
  if (detail) {
    // a tool trolley and a work stand beside the port engine
    const x = 68.2;
    const z = 11.8;
    b.paint.box(1.1, 0.8, 0.6, x, 0.55, z, 0xb5321f);
    b.steel.box(1.16, 0.04, 0.66, x, 0.97, z, 0x9aa6b2);
    for (const y of [0.42, 0.62, 0.8]) b.steel.box(0.5, 0.03, 0.02, x, y, z + 0.31, 0xd4d9de);
    for (const [wx, wz] of [
      [-0.45, -0.24],
      [0.45, -0.24],
      [-0.45, 0.24],
      [0.45, 0.24],
    ])
      b.paint.cyl(0.07, 0.07, 0.1, x + wx, 0.02, z + wz, 0x1c1e22, 8);
    colliders.push(boxCollider(x, 0.5, z, 1.2, 1, 0.7));
    // crates and drums along the east wall
    for (const [cx, cz, s, colour] of [
      [108.6, -19, 1.5, 0xb89a6a],
      [108.4, -16.6, 1.2, 0xa98a5c],
      [108.7, 21.5, 1.6, 0xb89a6a],
    ] as const) {
      b.timber.box(s, s, s, cx, s / 2, cz, colour, 0.1);
      colliders.push(boxCollider(cx, s / 2, cz, s, s, s, 0.1));
    }
    for (const [cx, cz] of [
      [108.8, 18.4],
      [107.7, 18.9],
      [108.6, 17.2],
    ]) {
      b.paint.cyl(0.3, 0.3, 0.9, cx, 0, cz, 0x2f6f9c, 12);
      colliders.push(cylinderCollider(cx, cz, 0.32, 0.9));
    }
    // a workbench along the north wall
    b.timber.box(5.2, 0.08, 0.9, 96, 0.94, H.minZ + 0.95, 0xb89a6a);
    for (const bx of [93.6, 96, 98.4]) b.steel.box(0.08, 0.9, 0.8, bx, 0.45, H.minZ + 0.95, FRAME);
    b.paint.box(5.2, 1.3, 0.06, 96, 1.85, H.minZ + 0.36, 0x59626d);
    colliders.push(boxCollider(96, 0.5, H.minZ + 0.95, 5.3, 1, 1));
  }
  return { colliders, glow };
}
