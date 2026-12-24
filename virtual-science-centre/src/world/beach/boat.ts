// The small wooden sailing boat that lies on the sand, and the two kayaks by the keeper's hut: hulls lofted from a few cross-sections.
import * as THREE from 'three';
import { place } from '../../core/geo';
import { lerp } from '../../core/math';
import type { Batches } from '../hall';
import type { Batch } from '../campus/base/kit';

type P = [number, number, number];

/** A surface through rows of points, one strip of quads between each two rows. */
function loft(rows: P[][], flip = false): THREE.BufferGeometry {
  const pos = rows.flat(2);
  const n = rows[0].length;
  const idx: number[] = [];
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i;
      const q = [a, a + 1, a + n, a + 1, a + n + 1, a + n];
      idx.push(...(flip ? [q[0], q[2], q[1], q[3], q[5], q[4]] : q));
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** How a hull is shaped: at u from the stern (0) to the bow (1), its half width, the height of its rim and of its keel. */
interface Lines {
  length: number;
  half: (u: number) => number;
  rim: (u: number) => number;
  keel: (u: number) => number;
  /** how round the cross-section is: 1 a V, 3 a full belly */
  full: number;
}
const section = (l: Lines, u: number, across: number, inset = 0): P[] => {
  const z = (u - 0.5) * l.length;
  const w = Math.max(0.004, l.half(u) - inset);
  const top = l.rim(u) - inset * 0.3;
  const bottom = l.keel(u) + inset;
  return Array.from({ length: across + 1 }, (_, i): P => {
    const k = (i / across) * 2 - 1;
    return [k * w, bottom + (top - bottom) * Math.pow(Math.abs(k), l.full), z];
  });
};
const hull = (l: Lines, along: number, across: number, inset = 0): THREE.BufferGeometry => loft(Array.from({ length: along + 1 }, (_, i) => section(l, i / along, across, inset)), inset === 0);

const DINGHY: Lines = {
  length: 4.6,
  half: (u) => 0.78 * Math.pow(Math.sin(Math.PI * lerp(0.23, 1, Math.pow(u, 1.15))), 0.72),
  rim: (u) => 0.56 + 0.34 * Math.pow(Math.abs(u - 0.4) / 0.6, 2.2),
  keel: (u) => 0.02 + 0.5 * Math.pow(u, 6) + 0.1 * Math.pow(1 - u, 4),
  full: 2.6,
};

/** The boat, its bow towards +z of `m`. `cloth` takes the sail, rolled up on its boom. */
export function dinghy(b: Batches, cloth: Batch, m: THREE.Matrix4): void {
  const all = [b.timber, b.paint, b.steel, cloth];
  for (const x of all) x.xf = m;
  const PLANK = 0xb07a45;
  const l = DINGHY;
  // planks, each a shade of its own, a painted band under the rim and a dark bottom
  const outer = hull(l, 20, 16).toNonIndexed();
  b.paint.add(outer, 0xffffff, 'box', (p, c) => {
    const u = p.z / l.length + 0.5;
    const v = (p.y - l.keel(u)) / (l.rim(u) - l.keel(u));
    c.set(v > 0.72 ? 0x1f6f8b : v > 0.6 ? 0xf3ead6 : v < 0.2 ? 0x7c2f22 : 0xf3ead6);
  });
  b.timber.add(hull(l, 18, 12, 0.035).toNonIndexed(), PLANK, 'turn', (p, c) => c.multiplyScalar(0.72 + 0.28 * ((Math.floor((p.y + 2) * 9) * 37) % 7) * 0.14));
  // the rim, the ribs and the seats
  for (const s of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      const [u0, u1] = [i / 16, (i + 1) / 16];
      b.timber.beam([s * l.half(u0), l.rim(u0), (u0 - 0.5) * l.length], [s * l.half(u1), l.rim(u1), (u1 - 0.5) * l.length], 0.055, 0x8a5a30);
    }
  }
  for (let i = 2; i < 17; i += 2) {
    const pts = section(l, i / 18, 8, 0.045);
    for (let j = 0; j < 8; j++) b.timber.beam(pts[j], pts[j + 1], 0.03, 0x8a5a30);
  }
  // the flat stern
  const stern = section(l, 0, 12);
  const g = new THREE.BufferGeometry();
  const mid: P = [0, l.rim(0), stern[0][2]];
  g.setAttribute('position', new THREE.Float32BufferAttribute(stern.slice(0, -1).flatMap((p, i) => [...mid, ...p, ...stern[i + 1]].concat([...mid, ...stern[i + 1], ...p])), 3));
  g.computeVertexNormals();
  b.timber.add(g, 0x9a683a);
  for (const [u, y, w] of [[0.14, 0.4, 0.3], [0.44, 0.4, 0.24], [0.7, 0.43, 0.24]] as const) b.timber.box(l.half(u) * 1.86, 0.035, w, 0, y, (u - 0.5) * l.length, 0xc08d55, 0, 'turn');
  // mast, boom and the rolled sail, and two oars laid along the seats
  const mz = 0.7 * l.length - 0.5 * l.length;
  b.timber.cyl(0.028, 0.045, 4.4, 0, 0.1, mz, 0xc79b66, 8);
  b.timber.beam([0, 1.18, mz], [0.34, 1.1, mz - 2.7], 0.05, 0xc79b66);
  for (let i = 0; i < 9; i++) {
    const at = (k: number): [number, number, number] => [0.34 * k, 1.29 - 0.08 * k, mz - 0.06 - 2.55 * k];
    const [p, q] = [at(i / 9), at((i + 1) / 9)];
    const r = 0.085 + 0.022 * Math.sin(i * 2.1);
    const roll = new THREE.CylinderGeometry(r, r * 1.12, Math.hypot(q[0] - p[0], q[2] - p[2]) + 0.02, 9).rotateX(Math.PI / 2);
    cloth.add(place(roll, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, 0, -Math.atan2(0.34, 2.55), 0), i % 3 === 2 ? 0xd96f3b : 0xf4ead2);
  }
  for (const s of [-1, 1]) b.steel.beam([0, 4.3, mz], [s * 0.7, l.rim(0.62), 0.12 * l.length], 0.012, 0xb9a77e);
  b.steel.beam([0, 4.3, mz], [0, l.rim(1), 0.5 * l.length], 0.012, 0xb9a77e);
  for (const s of [-1, 1]) {
    b.timber.beam([s * 0.3, 0.47, -1.5], [s * 0.24, 0.5, 1.25], 0.035, 0xd2a970);
    b.timber.add(place(new THREE.BoxGeometry(0.13, 0.02, 0.6), s * 0.24, 0.51, 1.5), 0xd2a970, 'turn');
  }
  for (const x of all) x.xf = null;
}

const KAYAK: Lines = {
  length: 3.3,
  half: (u) => 0.33 * Math.pow(Math.sin(Math.PI * u), 0.62),
  rim: (u) => 0.25 + 0.16 * Math.pow(Math.abs(u - 0.5) * 2, 3),
  keel: (u) => 0.02 + 0.3 * Math.pow(Math.abs(u - 0.5) * 2, 7),
  full: 2.4,
};
export function kayak(b: Batches, m: THREE.Matrix4, colour: number): void {
  b.paint.xf = m;
  b.paint.add(hull(KAYAK, 14, 8).toNonIndexed(), colour);
  // the deck, a little domed, with the seat let into it
  const deck = loft(Array.from({ length: 15 }, (_, i) => {
    const u = i / 14;
    const [w, y, z] = [KAYAK.half(u), KAYAK.rim(u), (u - 0.5) * KAYAK.length];
    return [-1, -0.5, 0, 0.5, 1].map((k): P => [k * w, y + 0.07 * (1 - k * k), z]);
  }), false);
  b.paint.add(deck.toNonIndexed(), new THREE.Color(colour).multiplyScalar(1.1));
  b.paint.add(place(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 14), 0, 0.33, -0.2, 0, 0, 0, [1, 1, 1.9]), 0x1c2226);
  b.paint.xf = null;
}
