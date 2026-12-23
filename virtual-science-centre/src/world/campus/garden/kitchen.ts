// The kitchen herbs: nine pots in a row on a low timber bench along the garden's south side, each with a printed
// label. Their places are LAYOUT.kitchen, which is also where the second herb hunt looks for them. The labels are
// drawn on the gate sign's picture and the leaves go into the garden's own leaf mesh, so the row adds no draw call.
import * as THREE from 'three';
import { boxCollider } from '../../../core/geo';
import { rng } from '../../../core/math';
import { LAYOUT } from '../layout';
import { LABEL, pot, WOOD, type Parts, type PlantLabel } from './furniture';
import { bar, board, moved, post, solid } from './kit';
import { CELL, type LeafBatch } from './plants';

/** the top of the bench, and its depth */
const BENCH_Y = 0.27;
const DEPTH = 0.56;

const hex = (h: number) => new THREE.Color(h);
const mix = (a: number, b: number, t: number) => hex(a).lerp(hex(b), t);
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP = v3(0, 1, 0);

function radial(az: number, lean: number): { dir: THREE.Vector3; side: THREE.Vector3 } {
  return { dir: v3(Math.sin(lean) * Math.cos(az), Math.cos(lean), Math.sin(lean) * Math.sin(az)), side: v3(-Math.sin(az), 0, Math.cos(az)) };
}
function across(dir: THREE.Vector3, twist = 0): THREE.Vector3 {
  const s = new THREE.Vector3().crossVectors(dir, UP);
  if (s.lengthSq() < 1e-6) s.set(1, 0, 0);
  s.normalize();
  return twist ? s.applyAxisAngle(dir, twist) : s;
}

type Plant = (b: LeafBatch, solids: THREE.BufferGeometry[], at: THREE.Vector3, r: () => number) => void;

/** most of each plant is kept at low quality, spread evenly over it: a pot stands close to the student */
const rankOf = (i: number, _n: number, r: () => number): number => (i % 5 < 4 ? r() * 0.12 : 0.12 + r() * 0.6);

/** A rounded bush of crossed leaf pairs on short stems: both basils, with their own leaf size, colour and stems. */
function bush(b: LeafBatch, at: THREE.Vector3, r: () => number, o: { n: number; wide: number; tall: number; leaf: number; slim: number; greens: [number, number]; stem: number }): THREE.Vector3[] {
  const tops: THREE.Vector3[] = [];
  for (let i = 0; i < o.n; i++) {
    const az = i * 2.39996 + r() * 0.5;
    const out = Math.sqrt((i + 0.5) / o.n);
    const lean = 0.1 + out * 1.0;
    // the bush is a dome: the outer stems end lower
    const reach = o.tall * (0.72 + 0.28 * Math.cos(out * 1.4)) * (0.86 + r() * 0.22);
    const top = v3(at.x + Math.cos(az) * out * o.wide, at.y + reach * (1 - out * 0.52), at.z + Math.sin(az) * out * o.wide);
    const rank = rankOf(i, o.n, r);
    if (i % 2 === 0) {
      const from = v3(at.x + Math.cos(az) * 0.03, at.y, at.z + Math.sin(az) * 0.03);
      const d = top.clone().sub(from);
      const len = d.length();
      d.divideScalar(len);
      b.add({ cell: CELL.blade, base: from, dir: d, side: across(d), length: len, width: 0.009, segs: 1, colour: hex(o.stem), shade: false, rank });
    }
    const len = o.leaf * (0.85 + r() * 0.35);
    // seen from above, the pairs of leaves face the way the stem points
    const face = radial(az + r(), 1.57 - Math.min(0.9, lean * 0.6));
    b.add({ cell: CELL.basil, base: v3(top.x - face.dir.x * len * 0.5, top.y - face.dir.y * len * 0.5 + len * 0.2, top.z - face.dir.z * len * 0.5), dir: face.dir, side: face.side, length: len, width: len * o.slim, droop: 0.18, colour: mix(o.greens[0], o.greens[1], r()), shade: false, rank });
    // and another pair halfway down, which fills the bush out
    if (i % 3) {
      const low = radial(az + 0.6 + r(), 1.35 + r() * 0.35);
      const at2 = v3(at.x + (top.x - at.x) * 0.8, at.y + (top.y - at.y) * (0.45 + r() * 0.2), at.z + (top.z - at.z) * 0.8);
      b.add({ cell: CELL.basil, base: v3(at2.x - low.dir.x * len * 0.4, at2.y, at2.z - low.dir.z * len * 0.4), dir: low.dir, side: low.side, length: len * 1.05, width: len * o.slim * 1.05, droop: 0.25, colour: mix(o.greens[1], 0x2f6a2c, r() * 0.5), shade: false, rank });
    }
    if (out < 0.62) tops.push(top);
  }
  return tops;
}

const basil: Plant = (b, _, at, r) => {
  bush(b, at, r, { n: 54, wide: 0.23, tall: 0.36, leaf: 0.17, slim: 1, greens: [0x6cb840, 0x4f9c34], stem: 0x86a858 });
};

/** Thai basil: smaller, narrower leaves on purple stems, with purple flower spikes. */
const thaiBasil: Plant = (b, _, at, r) => {
  const tops = bush(b, at, r, { n: 60, wide: 0.21, tall: 0.4, leaf: 0.12, slim: 0.68, greens: [0x4a8a3a, 0x3a7434], stem: 0x7a3a5c });
  tops.slice(0, 11).forEach((t, i) => {
    const { dir } = radial(i * 2.4, 0.12 + r() * 0.2);
    for (const turn of [0, Math.PI / 2]) b.add({ cell: CELL.spike, base: v3(t.x, t.y - 0.01, t.z), dir, side: across(dir, turn), length: 0.13 + r() * 0.04, width: 0.05, segs: 1, colour: hex(i % 2 ? 0x9c5a9a : 0x84467e), shade: false, rank: r() * 0.3 });
  });
};

/** Coriander: thin stems from the middle, each ending in flat, cut leaves. */
const coriander: Plant = (b, _, at, r) => {
  const n = 40;
  for (let i = 0; i < n; i++) {
    const az = i * 2.39996 + r() * 0.5;
    const lean = 0.08 + Math.sqrt((i + 0.5) / n) * 0.82;
    const { dir } = radial(az, lean);
    const L = 0.2 + r() * 0.15;
    const rank = rankOf(i, n, r);
    b.add({ cell: CELL.blade, base: v3(at.x + Math.cos(az) * 0.03, at.y, at.z + Math.sin(az) * 0.03), dir, side: across(dir), length: L, width: 0.006, segs: 1, colour: hex(0x9cc070), shade: false, rank });
    const tip = v3(at.x + dir.x * L, at.y + dir.y * L, at.z + dir.z * L);
    for (const turn of i % 3 ? [0] : [-0.7, 0.7]) {
      const leaf = radial(az + turn, 1.0 + r() * 0.5);
      const len = 0.11 + r() * 0.04;
      b.add({ cell: CELL.fan, base: tip, dir: leaf.dir, side: leaf.side, length: len, width: len, droop: 0.2, colour: mix(0x68b044, 0x4e983a, r()), shade: false, rank });
    }
  }
};

/** Leafy canes with narrow leaves in two ranks, as culinary ginger has. */
const gingerPot: Plant = (b, solids, at, r) => {
  for (let s = 0; s < 8; s++) {
    const az = s * 2.4 + r() * 0.6;
    const base = v3(at.x + Math.cos(az) * 0.09, at.y, at.z + Math.sin(az) * 0.09);
    const { dir } = radial(az, 0.06 + r() * 0.22);
    const L = 0.62 + r() * 0.24;
    const rank = r() * 0.15;
    b.add({ cell: CELL.blade, base, dir, side: across(dir), length: L, width: 0.016, droop: 0.08, segs: 2, taper: 2, colour: hex(0x8fb458), shade: false, rank });
    const out = across(dir, r() * 0.8);
    const m = 10;
    for (let j = 0; j < m; j++) {
      const v = 0.2 + (0.78 * (j + 0.5)) / m;
      const sg = j % 2 ? 1 : -1;
      const ld = v3(dir.x * 0.6 + out.x * sg * 0.75, dir.y * 0.6 + 0.15, dir.z * 0.6 + out.z * sg * 0.75).normalize();
      const len = 0.17 + r() * 0.06;
      b.add({ cell: CELL.broad, base: v3(base.x + dir.x * L * v, base.y + dir.y * L * v - 0.08 * L * v * v, base.z + dir.z * L * v), dir: ld, side: across(ld), length: len, width: 0.03, droop: 0.25, colour: mix(0x5c9c40, 0x4a8a38, r()), shade: false, rank });
    }
  }
  rhizome(solids, at, r, 0xc9a26a, 0xe9d28c);
};

/** Turmeric: a tuft of broad, upright paddle leaves straight from the ground. */
const turmeric: Plant = (b, solids, at, r) => {
  const n = 11;
  for (let i = 0; i < n; i++) {
    const az = i * 2.39996 + r() * 0.4;
    const t = i / (n - 1);
    const { dir, side } = radial(az, 0.08 + t * 0.62);
    const L = 0.62 - t * 0.12 + r() * 0.1;
    const rank = rankOf(i, n, r);
    const base = v3(at.x + Math.cos(az) * 0.03, at.y, at.z + Math.sin(az) * 0.03);
    b.add({ cell: CELL.blade, base, dir, side, length: L * 0.45, width: 0.018, segs: 1, colour: hex(0x9cc062), shade: false, rank });
    b.add({ cell: CELL.broad, base: v3(base.x + dir.x * L * 0.3, base.y + dir.y * L * 0.3, base.z + dir.z * L * 0.3), dir, side, length: L * 0.8, width: 0.155 + r() * 0.03, droop: 0.14 + t * 0.3, segs: 4, fold: 0.3, colour: mix(0x64a83e, 0x4f9438, r()), tipColour: hex(0x7ab24c), shade: false, rank });
  }
  rhizome(solids, at, r, 0xb9782c, 0xe88a16);
};

/** A knobbly rhizome half out of the soil, with one cut end showing the colour inside. */
function rhizome(solids: THREE.BufferGeometry[], at: THREE.Vector3, r: () => number, skin: number, flesh: number): void {
  // beside the label, on the side the student stands on
  const x = at.x - 0.13;
  const z = at.z - 0.06;
  for (const [dx, dz, s] of [[-0.05, 0.01, 1], [0, 0, 1.2], [0.05, 0.012, 0.95], [0.012, -0.03, 0.75]] as const) {
    const g = new THREE.SphereGeometry(0.024 * s, 8, 6);
    g.scale(1.35, 0.85, 1);
    g.rotateY(r() * 0.8 - 0.4);
    g.translate(x + dx, at.y + 0.012, z + dz);
    solids.push(solid(g, skin, 0.85));
  }
  const cut = new THREE.CircleGeometry(0.017, 9);
  cut.rotateY(-Math.PI / 2 + 0.7);
  cut.rotateX(-0.25);
  cut.translate(x - 0.083, at.y + 0.016, z + 0.0);
  const face = solid(cut, flesh, 0.6);
  // seen from either side
  const back = face.clone();
  back.index!.array.reverse();
  const n = back.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  solids.push(face, back);
}

/** Curry leaf: a small tree with a thin woody trunk and long leaves of many leaflets. */
const curryLeaf: Plant = (b, solids, at, r) => {
  const trunk = v3(at.x + 0.01, at.y + 0.34, at.z);
  solids.push(solid(bar(v3(at.x, at.y - 0.02, at.z), trunk, 0.014, 6), 0x6d5a44, 0.9));
  const forks = [0, 1, 2, 3].map((k) => {
    const { dir } = radial(k * 1.6 + 0.4, 0.42 + r() * 0.2);
    const L = 0.2 + r() * 0.1;
    const end = trunk.clone().addScaledVector(dir, L);
    solids.push(solid(bar(trunk, end, 0.008, 5), 0x77644a, 0.9));
    return end;
  });
  const n = 40;
  for (let i = 0; i < n; i++) {
    const f = forks[i % 4];
    const back = r() * 0.6;
    const base = v3(f.x + (trunk.x - f.x) * back, f.y + (trunk.y - f.y) * back, f.z + (trunk.z - f.z) * back);
    const { dir, side } = radial(i * 2.39996 + r() * 0.5, 0.35 + r() * 1.0);
    const len = 0.21 + r() * 0.07;
    b.add({ cell: CELL.comb, base, dir, side, length: len, width: len * 0.72, droop: 0.32, segs: 3, colour: mix(0x4e9440, 0x3b7c36, r()), shade: false, rank: rankOf(i, n, r) });
  }
};

/** Spring onion: hollow round leaves, white at the foot. */
const springOnion: Plant = (b, solids, at, r) => {
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39996;
    const rad = Math.sqrt((i + 0.4) / 9) * 0.13;
    const x = at.x + Math.cos(a) * rad;
    const z = at.z + Math.sin(a) * rad;
    const foot = v3(x, at.y - 0.01, z);
    solids.push(solid(bar(foot, v3(x, at.y + 0.075, z), 0.0105, 7), 0xf1f2e2, 0.45));
    for (let k = 0; k < 3; k++) {
      const { dir } = radial(a + k * 2.1 + r() * 0.5, 0.06 + r() * 0.26);
      const L = 0.3 + r() * 0.16;
      const from = v3(x, at.y + 0.07, z);
      // each leaf is a thin tube that narrows to a point
      const g = new THREE.CylinderGeometry(0.0012, 0.0062, L, 6, 1, true);
      g.translate(0, L / 2, 0);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir));
      g.translate(from.x, from.y, from.z);
      solids.push(solid(g, mix(0x4f9a4a, 0x6cb255, r()), 0.5));
    }
  }
  // a few bent leaves, which the wind moves
  for (let i = 0; i < 8; i++) {
    const { dir } = radial(i * 0.8 + r(), 0.3 + r() * 0.25);
    b.add({ cell: CELL.blade, base: v3(at.x + dir.x * 0.08, at.y + 0.05, at.z + dir.z * 0.08), dir, side: across(dir), length: 0.34, width: 0.012, droop: 0.35, segs: 4, taper: 2, colour: hex(0x5ca04e), shade: false, rank: r() });
  }
};

/** Chilli: a small bush with hanging red and green fruit. */
const chilli: Plant = (b, solids, at, r) => {
  const n = 84;
  const dome = (i: number, m: number): THREE.Vector3 => {
    const az = i * 2.39996;
    const h = 1 - (i + 0.5) / m;
    const w = Math.sin(Math.acos(h * 0.95)) * 0.23;
    return v3(at.x + Math.cos(az) * w, at.y + 0.16 + h * 0.28, at.z + Math.sin(az) * w);
  };
  solids.push(solid(bar(v3(at.x, at.y - 0.02, at.z), v3(at.x, at.y + 0.26, at.z), 0.009, 6), 0x7d8a4c, 0.8));
  for (let i = 0; i < n; i++) {
    const p = dome(i, n);
    const { dir, side } = radial(i * 2.39996 + (r() - 0.5), 0.9 + r() * 0.8);
    const len = 0.1 + r() * 0.05;
    b.add({ cell: CELL.broad, base: v3(p.x - dir.x * len * 0.4, p.y, p.z - dir.z * len * 0.4), dir, side, length: len, width: len * 0.46, droop: 0.3, colour: mix(0x4c9a40, 0x3a8038, r()), shade: false, rank: rankOf(i, n, r) });
  }
  for (let i = 0; i < 15; i++) {
    const p = dome(i * 4 + 20, 84);
    const out = v3(p.x - at.x, 0, p.z - at.z).normalize();
    const top = v3(p.x + out.x * 0.03, p.y - 0.015, p.z + out.z * 0.03);
    const L = 0.075 + r() * 0.025;
    const ripe = i % 4 !== 3;
    const g = new THREE.ConeGeometry(0.0085, L, 7);
    g.rotateX(Math.PI);
    g.translate(0, -L / 2, 0);
    g.rotateZ((r() - 0.5) * 0.5);
    g.translate(top.x, top.y, top.z);
    solids.push(solid(g, ripe ? 0xc9261c : 0x5fa23a, 0.28));
    solids.push(solid(bar(top, v3(top.x, top.y + 0.022, top.z), 0.0028, 4), 0x6f9a44, 0.7));
  }
};

/** Rosemary: stiff upright stems set all round with narrow leaves like needles. */
const rosemary: Plant = (b, solids, at, r) => {
  const stems = 17;
  for (let s = 0; s < stems; s++) {
    const az = s * 2.39996;
    const out = Math.sqrt((s + 0.4) / stems);
    const { dir } = radial(az, out * 0.55);
    const L = 0.44 - out * 0.12 + r() * 0.07;
    const from = v3(at.x + Math.cos(az) * out * 0.07, at.y, at.z + Math.sin(az) * out * 0.07);
    solids.push(solid(bar(from, from.clone().addScaledVector(dir, L * 0.55), 0.0045, 4), 0x7b6a54, 0.9));
    const m = 28;
    for (let j = 0; j < m; j++) {
      const v = 0.12 + (0.86 * j) / m;
      const p = from.clone().addScaledVector(dir, L * v);
      const n = radial(j * 2.39996 + s, 0.6 + r() * 0.35);
      const d = n.dir.addScaledVector(dir, 0.35).normalize();
      const rank = rankOf(j % 9, 9, r);
      b.add({ cell: CELL.blade, base: p, dir: d, side: across(d), length: 0.058 * (1.1 - v * 0.4), width: 0.0125, segs: 1, taper: 6, colour: mix(0x7ba583, 0x55855f, r()), shade: false, rank });
      if (v > 0.55 && j % 7 === 0) b.add({ cell: CELL.flower, base: v3(p.x + d.x * 0.02, p.y, p.z + d.z * 0.02), dir: d, side: across(d), length: 0.02, width: 0.02, segs: 1, colour: hex(0x8fa4e6), shade: false, rank: r() * 0.4 });
    }
  }
};

const PLANTS: Record<(typeof LAYOUT.kitchen)[number]['id'], { plant: Plant; radius: number; height: number; clay: number }> = {
  chilli: { plant: chilli, radius: 0.2, height: 0.27, clay: 0xb5653f },
  basil: { plant: basil, radius: 0.22, height: 0.26, clay: 0xa9583a },
  'curry-leaf': { plant: curryLeaf, radius: 0.24, height: 0.3, clay: 0x47606a },
  coriander: { plant: coriander, radius: 0.22, height: 0.22, clay: 0xb5653f },
  'thai-basil': { plant: thaiBasil, radius: 0.21, height: 0.26, clay: 0xbf7148 },
  ginger: { plant: gingerPot, radius: 0.24, height: 0.27, clay: 0x6b7f5a },
  'spring-onion': { plant: springOnion, radius: 0.22, height: 0.22, clay: 0xb5653f },
  turmeric: { plant: turmeric, radius: 0.24, height: 0.27, clay: 0xa9583a },
  rosemary: { plant: rosemary, radius: 0.21, height: 0.27, clay: 0x8b8f8c },
};

/** The herb book, open on a sloping stand, with its name on the front edge. It is built facing north and then turned. */
function herbBook(parts: Parts, timber: THREE.BufferGeometry[], r: () => number): PlantLabel {
  const { x, z, yaw } = LAYOUT.herbBook;
  const TOP = 0.98;
  const turned = new THREE.Matrix4().makeTranslation(x, 0, z).multiply(new THREE.Matrix4().makeRotationY(yaw));
  const wood = (g: THREE.BufferGeometry): void => void timber.push(g.applyMatrix4(turned));
  wood(post(TOP - 0.03, 0.09, 0.09, WOOD.dark, r));
  for (const turn of [0, Math.PI / 2]) wood(board(0.5, 0.06, 0.08, WOOD.dark, r).rotateY(turn).translate(0, 0.03, 0));
  // the desk and what lies on it are made flat, then tipped towards the reader
  const tip = new THREE.Matrix4().makeTranslation(0, TOP, 0).multiply(new THREE.Matrix4().makeRotationX(-0.42));
  wood(board(0.62, 0.028, 0.44, WOOD.bench, r).applyMatrix4(tip));
  wood(board(0.62, 0.05, 0.022, WOOD.dark, r).translate(0, 0.02, -0.22).applyMatrix4(tip));
  const put = (g: THREE.BufferGeometry, colour: number, px: number, py: number, pz: number, roll = 0): void => {
    g.rotateZ(roll);
    parts.solid.push(solid(g.translate(px, py, pz), colour, 0.8).applyMatrix4(tip).applyMatrix4(turned));
  };
  put(new THREE.BoxGeometry(0.5, 0.012, 0.34), 0x2f6a4a, 0, 0.021, 0.005);
  for (const s of [-1, 1]) {
    put(new THREE.BoxGeometry(0.232, 0.022, 0.31), 0xf6efdc, s * 0.119, 0.04, 0.005, s * -0.05);
    // seen by the reader, the page on the left is the one at +x: it holds a drawing, the other one the words
    if (s < 0) for (let i = 0; i < 6; i++) put(new THREE.BoxGeometry(i % 3 === 2 ? 0.11 : 0.17, 0.002, 0.008), 0x6b5a48, s * 0.119 + (i % 3 === 2 ? 0.03 : 0), 0.053, 0.1 - i * 0.034, s * -0.05);
  }
  put(new THREE.BoxGeometry(0.008, 0.002, 0.19), 0x5a7a34, 0.119, 0.053, 0, -0.05);
  for (let i = 0; i < 6; i++) {
    const leaf = new THREE.CircleGeometry(0.034, 8);
    leaf.scale(1, 0.5, 1);
    leaf.rotateX(-Math.PI / 2);
    leaf.rotateY(i % 2 ? 0.5 : Math.PI - 0.5);
    put(leaf, i % 2 ? 0x4f9438 : 0x68aa44, 0.119 + (i % 2 ? 1 : -1) * 0.034, 0.0545, 0.075 - Math.floor(i / 2) * 0.05, -0.05);
  }
  parts.colliders.push(boxCollider(x, 0.5, z, 0.5, 1, 0.4, yaw));
  // the name hangs from the front edge of the desk
  const at = turned.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.84, -0.212)).multiply(new THREE.Matrix4().makeRotationY(Math.PI));
  wood(board(LABEL.w + 0.03, LABEL.h + 0.03, 0.014, WOOD.dark, r).translate(0, 0.84, -0.202));
  return { text: 'Herb book', at };
}

/** Builds the bench and the pots, and returns the printed labels for the gate sign's picture. */
export function kitchenHerbs(parts: Parts, plants: LeafBatch): PlantLabel[] {
  const r = rng(4107);
  const row = LAYOUT.kitchen;
  const z = row[0].z;
  const x0 = Math.min(...row.map((h) => h.x)) - 0.42;
  const x1 = Math.max(...row.map((h) => h.x)) + 0.42;
  const mid = (x0 + x1) / 2;
  const len = x1 - x0;

  /* ---------- the bench: four long boards on low trestles ---------- */
  const t: THREE.BufferGeometry[] = [];
  const at = (g: THREE.BufferGeometry, x: number, y: number, dz: number): THREE.BufferGeometry => g.translate(x, y, z + dz);
  for (let i = 0; i < 4; i++)
    for (const sg of [-1, 1]) t.push(at(board(len / 2 - 0.004, 0.032, DEPTH / 4 - 0.008, WOOD.bench, r), mid + (sg * len) / 4, BENCH_Y - 0.016, -DEPTH / 2 + ((i + 0.5) * DEPTH) / 4));
  for (let k = 0; k < 5; k++) {
    const x = x0 + 0.16 + ((len - 0.32) * k) / 4;
    for (const sg of [-1, 1]) t.push(at(post(BENCH_Y - 0.03, 0.07, 0.07, WOOD.dark, r), x, 0, sg * (DEPTH / 2 - 0.08)));
    const rail = board(DEPTH - 0.05, 0.06, 0.04, WOOD.dark, r);
    rail.rotateY(Math.PI / 2);
    t.push(at(rail, x, BENCH_Y - 0.065, 0));
  }

  /* ---------- the pots ---------- */
  const labels: PlantLabel[] = [];
  const face = new THREE.Matrix4().makeRotationY(Math.PI).multiply(new THREE.Matrix4().makeRotationX(-0.42));
  for (const h of row) {
    const p = PLANTS[h.id];
    parts.solid.push(...moved(pot(p.radius, p.height, p.clay), h.x, h.z, 0).map((g) => g.translate(0, BENCH_Y, 0)));
    const soil = BENCH_Y + p.height * 0.9;
    p.plant(plants, parts.solid, v3(h.x, soil, h.z), r);
    // the label stands in the front of the pot, facing north, where the student comes from
    const front = h.z - p.radius - 0.035;
    const y = BENCH_Y + p.height + 0.03;
    t.push(post(y - BENCH_Y - 0.02, 0.026, 0.012, WOOD.stake, r).translate(h.x, BENCH_Y, front + 0.012));
    labels.push({ text: h.name, at: new THREE.Matrix4().makeTranslation(h.x, y, front).multiply(face) });
    const back = solid(new THREE.BoxGeometry(LABEL.w + 0.012, LABEL.h + 0.012, 0.006), 0x33373c, 0.5);
    back.translate(0, 0, -0.0045);
    back.applyMatrix4(face);
    parts.solid.push(back.translate(h.x, y, front));
  }
  labels.push(herbBook(parts, t, r));
  parts.timber.push(...t);
  parts.colliders.push(boxCollider(mid, 0.4, z, len, 0.8, DEPTH));
  return labels;
}
