// The outside of the Light and sound hall: its ground, the path from the opening, the building's outer walls
// and roof, and the front with its band of colours over the door. Everything here is seen from the campus.
import * as THREE from 'three';
import { boxCollider, place } from '../../core/geo';
import { FONT, HALL_COLOURS } from '../campus/base/signs';
import type { Batches } from '../hall';
import { AREA, HALL as H } from './layout';

const WALL = 0xe9e2d0;
const BASE = 0x9a968e;
const OCHRE = 0x96690a;
const ROOF = 0xc9cdd0;
/** the colours of the spectrum, red first */
export const SPECTRUM = [0xd93a2b, 0xee8a1e, 0xf2d21f, 0x3fae49, 0x2a7fd4, 0x3d47b0, 0x7a3fb0] as const;

export function buildOutside(b: Batches, detail: boolean): { colliders: THREE.BufferGeometry[] } {
  const colliders: THREE.BufferGeometry[] = [];
  const A = AREA;
  const T = H.wall;
  const cx = (H.minX + H.maxX) / 2;
  const cz = (H.minZ + H.maxZ) / 2;
  const lenX = H.maxX - H.minX;
  const lenZ = H.maxZ - H.minZ;
  const flat = (w: number, d: number, x: number, z: number, y: number) => place(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), x, y, z);

  /* ---- ground: a paved yard over the whole of the part, and a path of pavers from the opening to the door ---- */
  b.slabs.add(flat(A.maxX - A.minX, A.maxZ - A.minZ, (A.minX + A.maxX) / 2, (A.minZ + A.maxZ) / 2, 0.012), 0xd8d4cb);
  const south = H.maxZ + T / 2;
  b.pavers.add(flat(7, A.maxZ - south, cx, (A.maxZ + south) / 2, 0.022), 0xd2bf9f);

  /* ---- walls: a stone course at the foot, cream above, an ochre band under the parapet ---- */
  const wall = (w: number, d: number, x: number, z: number, y0 = 0) => {
    const along = w > d;
    if (y0 === 0) b.stone.box(w + (along ? 0 : 0.06), 0.5, d + (along ? 0.06 : 0), x, 0.25, z, BASE);
    const from = Math.max(y0, 0.5);
    b.paint.box(w, H.top - 0.45 - from, d, x, (H.top - 0.45 + from) / 2, z, WALL);
    b.paint.box(w + (along ? 0 : 0.05), 0.45, d + (along ? 0.05 : 0), x, H.top - 0.225, z, OCHRE);
    colliders.push(boxCollider(x, (H.top + y0) / 2, z, w, H.top - y0, d));
  };
  wall(lenX + T, T, cx, H.minZ);
  wall(T, lenZ - T, H.minX, cz);
  wall(T, lenZ - T, H.maxX, cz);
  const westEnd = H.minX - T / 2;
  const eastEnd = H.maxX + T / 2;
  wall(H.door.from - westEnd, T, (H.door.from + westEnd) / 2, H.maxZ);
  wall(eastEnd - H.door.to, T, (eastEnd + H.door.to) / 2, H.maxZ);
  wall(H.door.to - H.door.from, T, cx, H.maxZ, H.door.height);

  /* ---- roof: a flat slab behind the parapet. It shades the rooms and stops the camera leaving through the ceiling ---- */
  b.stone.box(lenX - T, 0.3, lenZ - T, cx, H.ceiling + 0.15, cz, ROOF);
  colliders.push(boxCollider(cx, H.ceiling + 0.15, cz, lenX, 0.3, lenZ));

  /* ---- the front ---- */
  const face = H.maxZ + T / 2;
  const doorW = H.door.to - H.door.from;
  // door frame and canopy
  for (const x of [H.door.from - 0.16, H.door.to + 0.16]) b.paint.box(0.32, H.door.height, T + 0.24, x, H.door.height / 2, H.maxZ, OCHRE);
  b.paint.box(doorW + 0.64, 0.3, T + 0.24, cx, H.door.height + 0.15, H.maxZ, OCHRE);
  b.steel.box(doorW + 1.6, 0.12, 1.7, cx, H.door.height + 0.4, face + 0.8, 0x59616b);
  // the band of colours over the door, red to violet
  const n = SPECTRUM.length;
  for (let i = 0; i < n; i++) b.paint.box(doorW / n, 0.34, 0.08, H.door.from + (i + 0.5) * (doorW / n), 4.45, face + 0.04, SPECTRUM[i]);
  b.plates.add(
    5.8,
    0.62,
    [cx, 5.08, face + 0.012],
    (c, w, h) => {
      c.fillStyle = HALL_COLOURS.light.dark;
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${h * 0.66}px ${FONT}`;
      c.fillText('Light and sound', w / 2, h * 0.54);
    },
    { px: 300 },
  );
  // a band of high windows each side of the door, and along the gallery's side walls
  for (const x of [(H.door.from - 0.6 + westEnd + 1) / 2, (H.door.to + 0.6 + eastEnd - 1) / 2]) b.glass.box(H.door.from - westEnd - 2.6, 1.1, 0.06, x, 3.9, face + 0.03, 0x9fc4d8);
  for (const x of [H.minX - T / 2 - 0.03, H.maxX + T / 2 + 0.03]) b.glass.box(0.06, 1.1, 14, x, 3.9, (H.divide + H.maxZ) / 2, 0x9fc4d8);
  // coloured glass fins beside the path, in the order of the spectrum
  if (detail) {
    const zs = [A.maxZ - 1.6, A.maxZ - 3.9, A.maxZ - 6.2];
    zs.forEach((z, i) => {
      for (const side of [-1, 1]) {
        const x = cx + side * 4.25;
        b.stone.box(0.5, 0.3, 1.0, x, 0.15, z, BASE);
        b.glass.box(0.1, 2.5, 0.8, x, 1.55, z, SPECTRUM[side < 0 ? i : n - 1 - i]);
        colliders.push(boxCollider(x, 1.4, z, 0.5, 2.8, 1.0));
      }
    });
    // a wave drawn in upright fins along each side wall of the two back rooms: seen from the avenue
    const fins = 26;
    for (const x of [H.minX - T / 2 - 0.06, H.maxX + T / 2 + 0.06]) {
      for (let i = 0; i < fins; i++) {
        const z = H.minZ + 1.2 + (i * (H.divide - H.minZ - 2.4)) / (fins - 1);
        const tall = 1.5 + 1.1 * Math.sin((i / (fins - 1)) * Math.PI * 4);
        b.paint.box(0.12, tall, 0.16, x, 2.7, z, OCHRE);
      }
    }
  }
  return { colliders };
}
