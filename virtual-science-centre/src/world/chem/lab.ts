// The teaching laboratory of the Chemistry works: a bright hall with island benches, stools, sinks, a fume
// cupboard and shelves of labelled bottles. Its front door opens onto the court and the big doors in its north
// wall onto the plant yard. The stations are bench set-ups along its walls (see ANCHORS in the layout).
import * as THREE from 'three';
import { boxCollider, place } from '../../core/geo';
import { BODY, FONT, HALL_COLOURS } from '../campus/base/signs';
import type { Batches } from '../hall';
import { LAB as L } from './layout';

const WALL = 0xf1f2ee;
const PLINTH = 0x9aa0a8;
const FRAME = 0x596270;
const CABINET = 0xe6e9ec;
const TOP = 0x2b3037;
const GLASS = 0xa9cfe0;
const T = L.wall;

/** Set every batch of a set to build at a place (turned by `yaw` about y), run `fn`, and set them back. */
export function at(b: Batches, x: number, z: number, yaw: number, fn: () => void): void {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  const all = [b.stone, b.timber, b.steel, b.paint, b.glass, b.slabs, b.pavers, b.plates];
  for (const q of all) q.xf = m;
  fn();
  for (const q of all) q.xf = null;
}

/** The building: walls, roof, windows and doors. `far` holds what is seen from a long way off, `near` the rest. */
export function buildLabShell(far: Batches, near: Batches): THREE.BufferGeometry[] {
  const colliders: THREE.BufferGeometry[] = [];
  const purple = new THREE.Color(HALL_COLOURS.chem.main).getHex();
  const x0 = L.minX - T;
  const x1 = L.maxX + T;
  const z0 = L.minZ - T;
  const z1 = L.maxZ + T;
  const mx = (x0 + x1) / 2;
  const mz = (z0 + z1) / 2;
  const H = L.parapet;

  /* ---- walls: the long sides whole, the two ends with their doors ---- */
  for (const x of [L.minX - T / 2, L.maxX + T / 2]) {
    far.paint.box(T, H, z1 - z0, x, H / 2, mz, WALL);
    colliders.push(boxCollider(x, 2.5, mz, T, 5, z1 - z0));
  }
  const end = (z: number, door: { from: number; to: number; height: number }) => {
    for (const [a, b] of [
      [x0, door.from],
      [door.to, x1],
    ]) {
      far.paint.box(b - a, H, T, (a + b) / 2, H / 2, z, WALL);
      colliders.push(boxCollider((a + b) / 2, 2.5, z, b - a, 5, T));
    }
    far.paint.box(door.to - door.from, H - door.height, T, (door.from + door.to) / 2, (H + door.height) / 2, z, WALL);
  };
  end(L.maxZ + T / 2, L.door);
  end(L.minZ - T / 2, L.yardDoor);

  /* ---- the roof, in strips that leave two slots for the sun ---- */
  const strips = [x0, ...L.skylights.flat(), x1];
  // (the camera stays under it: it would otherwise rise through the roof and see only the roof)
  colliders.push(boxCollider(mx, L.height + 0.125, mz, x1 - x0, 0.25, z1 - z0));
  for (let i = 0; i < strips.length; i += 2) far.paint.box(strips[i + 1] - strips[i], 0.25, z1 - z0, (strips[i] + strips[i + 1]) / 2, L.height + 0.125, mz, 0xf6f7f4);
  for (const [a, b] of L.skylights) {
    far.paint.box(b - a, 0.25, L.skylightZ[0] - z0, (a + b) / 2, L.height + 0.125, (L.skylightZ[0] + z0) / 2, 0xf6f7f4);
    far.paint.box(b - a, 0.25, z1 - L.skylightZ[1], (a + b) / 2, L.height + 0.125, (L.skylightZ[1] + z1) / 2, 0xf6f7f4);
    // a glazed lantern over each slot
    const zc = (L.skylightZ[0] + L.skylightZ[1]) / 2;
    const len = L.skylightZ[1] - L.skylightZ[0];
    near.glass.box(b - a + 0.1, 0.06, len + 0.1, (a + b) / 2, L.height + 0.62, zc, 0xd4ecf7);
    for (const x of [a, b]) near.steel.box(0.08, 0.4, len + 0.1, x, L.height + 0.44, zc, FRAME);
    for (let z = L.skylightZ[0]; z <= L.skylightZ[1] + 0.01; z += len / 4) near.steel.box(b - a, 0.4, 0.08, (a + b) / 2, L.height + 0.44, z, FRAME);
  }

  /* ---- outside: plinth, a band in the hall's colour, windows, the name, a canopy and the door leaves ---- */
  for (const [a, b, z] of [
    [x0, L.door.from, z1],
    [L.door.to, x1, z1],
    [x0, L.yardDoor.from, z0],
    [L.yardDoor.to, x1, z0],
  ])
    near.stone.box(b - a + 0.06, 0.5, 0.08, (a + b) / 2, 0.25, z, PLINTH);
  for (const x of [x0, x1]) near.stone.box(0.08, 0.5, z1 - z0 + 0.06, x, 0.25, mz, PLINTH);
  near.paint.box(x1 - x0 + 0.08, 0.7, 0.07, mx, 4.75, z1 + 0.01, purple);
  near.paint.box(x1 - x0 + 0.08, 0.7, 0.07, mx, 4.75, z0 - 0.01, purple);
  for (const x of [x0 - 0.01, x1 + 0.01]) near.paint.box(0.07, 0.7, z1 - z0, x, 4.75, mz, purple);
  near.plates.add(
    9.6,
    0.62,
    [(L.door.from + L.door.to) / 2, 4.75, z1 + 0.05],
    (c, w, h) => {
      c.fillStyle = '#ffffff';
      c.font = `800 ${Math.round(h * 0.86)}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('CHEMISTRY WORKS', w / 2, h * 0.55, w * 0.98);
    },
    { px: 90 },
  );
  // front windows either side of the door, and a high band along the two long walls
  for (const [a, b] of [
    [x0 + 1.2, L.door.from - 1.3],
    [L.door.to + 1.3, x1 - 1.2],
  ]) {
    near.glass.box(b - a, 1.9, T + 0.06, (a + b) / 2, 2.05, L.maxZ + T / 2, GLASS);
    near.steel.box(b - a + 0.16, 0.1, T + 0.1, (a + b) / 2, 3.05, L.maxZ + T / 2, FRAME);
    near.steel.box(b - a + 0.16, 0.1, T + 0.1, (a + b) / 2, 1.05, L.maxZ + T / 2, FRAME);
    for (let x = a; x <= b + 0.01; x += (b - a) / 3) near.steel.box(0.08, 2, T + 0.1, x, 2.05, L.maxZ + T / 2, FRAME);
  }
  for (const x of [L.minX - T / 2, L.maxX + T / 2])
    for (let i = 0; i < 4; i++) {
      const z = z0 + 3.2 + i * 5.2;
      near.glass.box(T + 0.06, 1.1, 4.2, x, 3.75, z, GLASS);
      near.steel.box(T + 0.1, 0.08, 4.36, x, 4.34, z, FRAME);
      near.steel.box(T + 0.1, 0.08, 4.36, x, 3.16, z, FRAME);
    }
  // the canopy over the front door
  const dm = (L.door.from + L.door.to) / 2;
  near.paint.box(L.door.to - L.door.from + 1.6, 0.14, 1.7, dm, L.door.height + 0.22, z1 + 0.85, purple);
  for (const s of [-1, 1]) {
    const px = dm + s * ((L.door.to - L.door.from) / 2 + 0.6);
    near.steel.box(0.12, L.door.height + 0.15, 0.12, px, (L.door.height + 0.15) / 2, z1 + 1.55, FRAME);
    colliders.push(boxCollider(px, 2, z1 + 1.55, 0.2, 4, 0.2));
  }
  // glass leaves slid open either side of the front door
  for (const [a, b] of [
    [L.door.from - 1.95, L.door.from - 0.05],
    [L.door.to + 0.05, L.door.to + 1.95],
  ]) {
    near.glass.box(b - a, L.door.height - 0.1, 0.05, (a + b) / 2, L.door.height / 2, z1 + 0.09, 0xcfe6f1);
    near.steel.box(b - a, 0.1, 0.07, (a + b) / 2, L.door.height - 0.05, z1 + 0.09, FRAME);
    near.steel.box(b - a, 0.1, 0.07, (a + b) / 2, 0.05, z1 + 0.09, FRAME);
  }
  near.steel.box(L.door.to - L.door.from + 4.1, 0.1, 0.12, dm, L.door.height + 0.05, z1 + 0.09, FRAME);
  // the big steel doors onto the yard, slid open along their track
  const yd = L.yardDoor;
  for (const [a, b] of [
    [yd.from - 3.1, yd.from - 0.05],
    [yd.to + 0.05, yd.to + 3.1],
  ]) {
    near.steel.box(b - a, yd.height, 0.12, (a + b) / 2, yd.height / 2 + 0.04, z0 - 0.1, 0x8793a0);
    near.paint.box(b - a, 0.5, 0.14, (a + b) / 2, 1.2, z0 - 0.1, purple);
    for (let x = a + 0.5; x < b; x += 1) near.steel.box(0.06, yd.height - 0.2, 0.16, x, yd.height / 2, z0 - 0.1, 0x6f7a86);
  }
  near.steel.box(yd.to - yd.from + 6.4, 0.16, 0.2, (yd.from + yd.to) / 2, yd.height + 0.14, z0 - 0.1, FRAME);
  return colliders;
}

export interface LabInside {
  colliders: THREE.BufferGeometry[];
  /** the lamps under the ceiling, to be drawn with a glowing material */
  glow: THREE.BufferGeometry[];
}

const BOTTLES = [0x8a4b1f, 0x9cc7d8, 0x3f7d4f, 0xe8eaec, 0x8a4b1f, 0x4a6fa5, 0xd9c77a];

/** The laboratory's floor, furniture and fittings. `detail` is false at low quality. */
export function buildLabInside(b: Batches, detail: boolean): LabInside {
  const colliders: THREE.BufferGeometry[] = [];
  const glow: THREE.BufferGeometry[] = [];
  const mx = (L.minX + L.maxX) / 2;
  const mz = (L.minZ + L.maxZ) / 2;
  const flat = (w: number, d: number, x: number, z: number, y: number) => place(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), x, y, z);

  /* ---- floor: pale vinyl with a darker walkway from door to door ---- */
  b.stone.add(flat(L.maxX - L.minX + T * 2, L.maxZ - L.minZ + T * 2, mx, mz, 0.014), 0xdde2e5);
  b.paint.add(flat(3.4, L.maxZ - L.minZ + T * 2, 3, mz, 0.02), 0xc9cfdc);

  /* ---- lamps: long panels under the ceiling ---- */
  for (const x of [-3.4, 3, 9.4]) for (const z of [-62, -67.4, -72.8, -77.6]) glow.push(place(new THREE.BoxGeometry(0.5, 0.06, 2.2), x, L.height - 0.08, z));

  /* ---- island benches, each with a sink, gas taps, a few pieces of apparatus and six stools ---- */
  L.islandX.forEach((x, column) =>
    L.islands.forEach(([za, zb], row) => {
      const zc = (za + zb) / 2;
      const len = zb - za;
      b.paint.box(1.04, 0.86, len - 0.1, x, 0.43, zc, CABINET);
      b.stone.box(1.2, 0.06, len, x, 0.89, zc, TOP);
      b.steel.box(0.5, 0.03, 0.44, x, 0.925, za + 0.75, 0xb9c0c7);
      b.steel.box(0.4, 0.02, 0.34, x, 0.945, za + 0.75, 0x6f7780);
      // a swan-neck tap over the sink
      b.steel.beam([x, 0.92, za + 0.42], [x, 1.3, za + 0.42], 0.03, 0xc9d0d6);
      b.steel.beam([x, 1.3, za + 0.42], [x, 1.3, za + 0.66], 0.03, 0xc9d0d6);
      b.steel.beam([x, 1.3, za + 0.66], [x, 1.2, za + 0.66], 0.03, 0xc9d0d6);
      // gas taps down the middle of the bench
      for (let z = za + 1.5; z < zb - 0.4; z += 1.1) {
        b.steel.cyl(0.03, 0.035, 0.1, x, 0.92, z, 0xd8a31c, 6);
        b.steel.box(0.16, 0.03, 0.03, x, 1.03, z, 0xd8a31c);
      }
      if (detail) {
        // a tripod with a beaker, a Bunsen burner and a rack of test tubes
        const s = (column + row) % 2 ? 1 : -1;
        const z = zc + 0.5;
        const px = x + s * 0.3;
        for (const [dx, dz] of [
          [0.1, 0],
          [-0.05, 0.087],
          [-0.05, -0.087],
        ])
          b.steel.beam([px + dx * 1.3, 0.92, z + dz * 1.3], [px + dx, 1.13, z + dz], 0.012, 0x3a3f47);
        b.steel.cyl(0.11, 0.11, 0.01, px, 1.13, z, 0x8f969e, 8);
        b.glass.cyl(0.075, 0.075, 0.17, px, 1.14, z, 0xe6f4fa, 10);
        b.paint.cyl(0.07, 0.07, 0.07, px, 1.145, z, [0x7fb7e6, 0xe9c46a, 0x9bd08f, 0xd48ad0][(column * 2 + row) % 4], 10);
        b.steel.cyl(0.05, 0.06, 0.02, px, 0.92, z, 0x3a3f47, 8);
        b.steel.cyl(0.016, 0.016, 0.15, px, 0.94, z, 0x9aa3ab, 6);
        const rz = zc - 0.9;
        b.timber.box(0.34, 0.1, 0.1, x - s * 0.2, 0.97, rz, 0xb98a54);
        for (let i = 0; i < 4; i++) b.glass.cyl(0.014, 0.014, 0.16, x - s * 0.2 - 0.12 + i * 0.08, 0.95, rz, 0xe6f4fa, 6);
      }
      // stools, tucked under the edge of the bench
      for (const side of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const sx = x + side * 0.82;
          const sz = za + len * (0.2 + i * 0.3);
          b.timber.cyl(0.17, 0.17, 0.04, sx, 0.6, sz, 0x8d6b45, 8);
          b.steel.cyl(0.025, 0.025, 0.6, sx, 0, sz, 0x4a515a, 5);
          b.steel.cyl(0.16, 0.2, 0.02, sx, 0, sz, 0x4a515a, 8);
        }
      colliders.push(boxCollider(x, 0.6, zc, 2.06, 1.2, len + 0.1));
    }),
  );

  /* ---- shelves of labelled bottles over a cupboard: built against a wall, facing into the room ---- */
  let n = 0;
  const shelves = (x: number, z: number, yaw: number, width: number) => {
    at(b, x, z, yaw, () => {
      b.paint.box(width, 0.9, 0.5, 0, 0.45, 0.25, CABINET);
      b.stone.box(width + 0.04, 0.04, 0.54, 0, 0.92, 0.27, TOP);
      for (let px = -width / 2 + 0.02; px <= width / 2; px += (width - 0.04) / 2) b.timber.box(0.04, 1.5, 0.26, px, 1.7, 0.13, 0xc49a66);
      for (const y of [1.25, 1.68, 2.11]) {
        b.timber.box(width, 0.035, 0.26, 0, y, 0.13, 0xc49a66);
        const step = detail ? 0.2 : 0.4;
        for (let px = -width / 2 + 0.16; px < width / 2 - 0.1; px += step, n++) {
          if (Math.abs(px) < 0.07) continue;
          const r = 0.045 + ((n * 7) % 4) * 0.006;
          const h = 0.16 + ((n * 5) % 5) * 0.022;
          b.paint.cyl(r, r, h, px, y + 0.018, 0.14, BOTTLES[(n * 3 + (n >> 2)) % BOTTLES.length], 6);
          b.paint.cyl(r * 0.42, r * 0.42, 0.05, px, y + 0.018 + h, 0.14, 0x30363d, 5);
          // the label: a white patch on the front of the bottle
          b.paint.add(place(new THREE.PlaneGeometry(r * 1.5, h * 0.42), px, y + 0.018 + h * 0.5, 0.14 + r * 0.9), 0xf7f7f2);
        }
      }
    });
    colliders.push(boxCollider(x + Math.sin(yaw) * 0.27, 1.2, z + Math.cos(yaw) * 0.27, width, 2.4, 0.56, yaw));
  };
  const E = Math.PI / 2;
  shelves(L.minX, -67.25, E, 2.6);
  shelves(L.maxX, -67.25, -E, 2.6);
  shelves(L.minX, -76.1, E, 2.6);
  shelves(L.maxX, -76.1, -E, 2.6);
  shelves(7.9, L.minZ, 0, 2.6);
  shelves(10.6, L.minZ, 0, 2.6);

  /* ---- the fume cupboard, against the north wall: a cupboard, a glazed chamber with its sash half up, and a duct ---- */
  const F = L.fume;
  const fx = (F.minX + F.maxX) / 2;
  const fw = F.maxX - F.minX;
  const fz = L.minZ + F.depth / 2;
  b.paint.box(fw, 0.9, F.depth, fx, 0.45, fz, CABINET);
  b.stone.box(fw, 0.05, F.depth, fx, 0.925, fz, TOP);
  b.paint.box(fw, 1.5, 0.06, fx, 1.7, L.minZ + 0.03, 0x4a515a);
  for (const x of [F.minX + 0.04, F.maxX - 0.04]) b.paint.box(0.08, 1.5, F.depth, x, 1.7, fz, CABINET);
  b.paint.box(fw, 0.3, F.depth, fx, 2.6, fz, CABINET);
  b.glass.box(fw - 0.16, 0.8, 0.03, fx, 2.05, L.minZ + F.depth - 0.04, 0xcfe6f1);
  b.steel.box(fw - 0.1, 0.06, 0.06, fx, 1.63, L.minZ + F.depth - 0.04, FRAME);
  b.steel.cyl(0.22, 0.22, L.height - 2.75, fx, 2.75, fz, 0xb9c0c7, 10);
  b.plates.add(
    1.3,
    0.2,
    [fx, 2.6, L.minZ + F.depth + 0.006],
    (c, w, h) => {
      c.fillStyle = '#1c2233';
      c.font = `800 ${Math.round(h * 0.6)}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('FUME CUPBOARD', w / 2, h * 0.55, w * 0.96);
    },
    { px: 260 },
  );
  colliders.push(boxCollider(fx, 1.4, fz, fw, 2.8, F.depth));

  /* ---- on the south wall: lab coats on hooks, the rules of the laboratory and a fire extinguisher ---- */
  const south = L.maxZ;
  b.timber.box(4.2, 0.1, 0.05, -3.2, 1.75, south - 0.03, 0xc49a66);
  for (let i = 0; i < 6; i++) {
    const x = -5 + i * 0.72;
    b.paint.box(0.46, 0.95, 0.1, x, 1.22, south - 0.1, i % 3 === 2 ? 0xdfe9f5 : 0xfafafa);
    b.paint.box(0.2, 0.12, 0.12, x, 1.72, south - 0.1, 0xfafafa);
  }
  b.plates.add(
    2.6,
    1.5,
    [8.8, 1.9, south - 0.02],
    (c, w, h) => {
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, w, h);
      c.fillStyle = HALL_COLOURS.chem.main;
      c.fillRect(0, 0, w, h * 0.2);
      c.fillStyle = '#ffffff';
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.font = `800 ${Math.round(h * 0.12)}px ${FONT}`;
      c.fillText('In the laboratory', w * 0.05, h * 0.105);
      c.fillStyle = '#1c2233';
      c.font = `700 ${Math.round(h * 0.085)}px ${BODY}`;
      ['Wear safety goggles.', 'Tie back long hair.', 'Never taste or smell a chemical directly.', 'Tell the teacher about every spill.', 'Wash your hands before you leave.'].forEach((t, i) => c.fillText(`${i + 1}.  ${t}`, w * 0.05, h * (0.31 + i * 0.14), w * 0.9));
    },
    { ry: Math.PI, px: 150 },
  );
  b.paint.cyl(0.08, 0.08, 0.5, 11.6, 0.9, south - 0.14, 0xc8372d, 8);
  b.steel.cyl(0.03, 0.03, 0.1, 11.6, 1.4, south - 0.14, 0x30363d, 6);
  // a safety shower in the north-east corner
  b.steel.beam([L.maxX - 0.5, 0, L.minZ + 0.25], [L.maxX - 0.5, 2.4, L.minZ + 0.25], 0.05, 0xd8a31c);
  b.steel.beam([L.maxX - 0.5, 2.4, L.minZ + 0.25], [L.maxX - 0.5, 2.4, L.minZ + 0.8], 0.05, 0xd8a31c);
  b.steel.cyl(0.16, 0.05, 0.08, L.maxX - 0.5, 2.3, L.minZ + 0.8, 0xd8a31c, 8);
  return { colliders, glow };
}
