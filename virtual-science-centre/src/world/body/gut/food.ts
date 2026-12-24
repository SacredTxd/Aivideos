// The meal: eight foods that are told apart by their shape as well as by their colour, the softer lumps they become
// further down, and the simple models of what digestion makes of them. A hexagon is one unit of sugar, a bead one
// amino acid, and a long tail one fatty acid. They are drawn very much larger than they are beside a crumb of bread.
import * as THREE from 'three';
import { clamp, lerp, rng, smooth, TAU } from '../../../core/math';
import type { Base, Kind, StageId, Tank } from '../../../minigames/games/digestive-defender.model';
import { limb } from '../mesher';
import { blend, col, join, paint, type C3 } from './walls';

/** What is drawn of a digested food as it comes apart. */
export type Unit = 'maltose' | 'glucose' | 'polypeptide' | 'amino' | 'fatty' | 'glycerol' | 'crumb';

const soft = (x: number, y: number, z: number): number => (Math.sin(x * 5.1 + y * 2.3) + Math.sin(y * 6.3 - z * 3.1 + 1.3) + Math.sin(z * 5.7 + x * 2.9 + 4.1)) / 3;
const bump = (x: number, half: number): number => Math.exp(-((x / half) ** 2));
const plain = (c: number): ((x: number, y: number, z: number) => C3) => {
  const k = col(c);
  return () => k;
};

/* ---------------------------------------------------------------------------------- the foods as they are eaten */

/** a slice of bread: a pale face full of holes, and a brown crust round it */
function bread(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.46, -0.5);
  s.lineTo(0.46, -0.5);
  s.quadraticCurveTo(0.53, -0.5, 0.53, -0.42);
  s.lineTo(0.5, 0.12);
  s.bezierCurveTo(0.72, 0.2, 0.66, 0.62, 0.34, 0.6);
  s.quadraticCurveTo(0, 0.68, -0.34, 0.6);
  s.bezierCurveTo(-0.66, 0.62, -0.72, 0.2, -0.5, 0.12);
  s.lineTo(-0.53, -0.42);
  s.quadraticCurveTo(-0.53, -0.5, -0.46, -0.5);
  const thick = 0.3;
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -thick / 2);
  const [crumb, crust, dark] = [col(0xfbe9bf), col(0xb06a2c), col(0xe7c88b)];
  const N = g.attributes.normal;
  const P = g.attributes.position;
  const c = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const face = Math.abs(N.getZ(i)) > 0.9;
    c.set(face ? crumb : blend(crust, dark, 0.2 + 0.2 * soft(P.getX(i), P.getY(i), 0)), i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  // the holes of the crumb
  const R = rng(5);
  const holes: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 26; i++) {
    const [x, y] = [(R() - 0.5) * 0.86, -0.4 + R() * 0.86];
    holes.push(paint(new THREE.SphereGeometry(0.022 + 0.03 * R(), 7, 5).scale(1.2, 1, 0.3).translate(x, y, (i % 2 ? 1 : -1) * (thick / 2 + 0.052)), plain(0xd9b06c)));
  }
  return join([g, ...holes]).rotateX(-0.28);
}

/** a ball of rice: every grain can be seen */
function rice(): THREE.BufferGeometry {
  const R = rng(21);
  const [white, shade] = [col(0xfffdf4), col(0xe9e0c6)];
  const list: THREE.BufferGeometry[] = [paint(new THREE.SphereGeometry(0.42, 14, 10).scale(1.1, 0.95, 1), () => shade)];
  const [q, up, n] = [new THREE.Quaternion(), new THREE.Vector3(0, 0, 1), new THREE.Vector3()];
  const all = 92;
  for (let i = 0; i < all; i++) {
    const y = 1 - (2 * (i + 0.5)) / all;
    const a = i * 2.39996;
    const r = Math.sqrt(1 - y * y);
    n.set(Math.cos(a) * r, y, Math.sin(a) * r);
    const g = new THREE.SphereGeometry(0.058, 6, 5).scale(1, 0.82, 2.35);
    q.setFromUnitVectors(up, n);
    // the grains lie flat on the ball, each its own way round
    g.rotateZ(R() * TAU).rotateX(Math.PI / 2 - 0.35 * R()).rotateZ(R() * TAU).applyQuaternion(q);
    g.translate(n.x * 0.5 * 1.1, n.y * 0.47, n.z * 0.5);
    const k = R();
    list.push(paint(g, () => blend(white, shade, 0.5 * k)));
  }
  return join(list);
}

/** a roast drumstick: brown meat on a pale bone */
function chicken(): THREE.BufferGeometry {
  const meat = limb([[-0.5, -0.06, 0, 0.3], [-0.24, 0.02, 0, 0.43], [0.08, 0.04, 0, 0.36], [0.36, 0.02, 0, 0.19], [0.52, 0, 0, 0.12]], 30, 24);
  const bone = limb([[0.4, 0, 0, 0.075], [0.66, -0.01, 0, 0.062], [0.86, -0.01, 0, 0.075]], 12, 12);
  const [brown, gold, dark] = [col(0xa8541c), col(0xe59a45), col(0x6f3210)];
  const roast = paint(meat, (x, y, z) => blend(blend(brown, gold, clamp(0.45 + y * 0.9 + 0.35 * soft(x * 1.4, y * 1.4, z * 1.4), 0, 1)), dark, 0.75 * smooth(0.36, 0.56, x) + 0.25 * bump(soft(x * 2.2, z * 2, y), 0.12)));
  const knob = [-1, 1].map((k) => paint(new THREE.SphereGeometry(0.105, 14, 10).translate(0.93, 0.07 * k, 0.02 * k), plain(0xfff6e4)));
  return join([roast, paint(bone, plain(0xf7ead0)), ...knob]).translate(-0.12, 0, 0).rotateZ(0.42).rotateY(0.3);
}

/** a small whole fish */
function fish(): THREE.BufferGeometry {
  const body = new THREE.SphereGeometry(0.5, 30, 18);
  const P = body.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const [x, y, z] = [P.getX(i) * 2, P.getY(i), P.getZ(i)];
    // blunt at the head on the left, drawn out towards the tail
    const w = Math.max(0.12, x < 0 ? 1 : 1 - 0.72 * smooth(0, 1, x));
    P.setXYZ(i, x * 0.68, y * 0.78 * w, z * 0.46 * w);
  }
  body.computeVertexNormals();
  const [back, side, belly] = [col(0x4d6f8f), col(0xb9cdd8), col(0xf6e6da)];
  const skin = paint(body, (x, y, z) => {
    const scale = 0.5 + 0.5 * Math.sin(x * 46) * Math.sin(y * 40 + (Math.floor((x * 46) / Math.PI) % 2) * 1.5);
    const c = blend(y > 0.06 ? blend(side, back, smooth(0.04, 0.3, y)) : blend(side, belly, smooth(-0.02, -0.26, y)), side, 0.28 * scale);
    // the edge of the gill cover, and an eye
    return blend(c, col(0x6a4a4a), 0.8 * bump(x + 0.36 - 0.25 * y * y, 0.022) * (Math.abs(z) > 0.05 ? 1 : 0));
  });
  const fin = (pts: [number, number][], c: number): THREE.BufferGeometry => {
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    return paint(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }).translate(0, 0, -0.015), (x, y) => blend(col(c), col(0xe7eef0), 0.35 + 0.35 * Math.sin((y + x * 0.4) * 60)));
  };
  const eyes = [-1, 1].flatMap((s) => [paint(new THREE.SphereGeometry(0.066, 12, 8).translate(-0.49, 0.07, s * 0.132), plain(0xffffff)), paint(new THREE.SphereGeometry(0.036, 10, 7).translate(-0.505, 0.07, s * 0.183), plain(0x10131a))]);
  return join([skin, fin([[0.55, 0.02], [0.95, 0.36], [0.84, 0], [0.95, -0.36], [0.55, -0.02]], 0x5f8098), fin([[-0.2, 0.34], [0.05, 0.58], [0.36, 0.42], [0.32, 0.2]], 0x55768f), fin([[0.0, -0.3], [0.2, -0.5], [0.3, -0.26]], 0x7d98a8), ...eyes]).rotateY(0.25);
}

/** a pat of butter with a curl cut from its top */
function butter(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(1.02, 0.56, 0.7, 14, 8, 10);
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const [x, y, z] = [P.getX(i) / 0.51, P.getY(i) / 0.28, P.getZ(i) / 0.35];
    // round edges, and a top that has begun to melt
    const k = 1 - 0.07 * (Math.abs(x) ** 6 + Math.abs(z) ** 6);
    P.setXYZ(i, x * 0.51 * (1 - 0.08 * Math.abs(y) ** 5 - 0.05 * Math.abs(z) ** 5), y * 0.28 * k + (y > 0.5 ? 0.03 * soft(x * 0.5, 0, z * 0.5) : 0), z * 0.35 * (1 - 0.1 * Math.abs(y) ** 5 - 0.05 * Math.abs(x) ** 5));
  }
  g.computeVertexNormals();
  const curl: [number, number, number, number][] = [];
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * TAU * 1.35;
    const r = 0.17 - 0.075 * (i / 16);
    curl.push([0.05 - Math.cos(a) * r, 0.42 + Math.sin(a) * r, 0, 0.05]);
  }
  const roll = limb(curl, 40, 8).scale(1, 1, 4.2);
  roll.computeVertexNormals();
  return join([paint(g, (x, y, z) => blend(col(0xf2b51f), col(0xffe27a), clamp(0.55 + y * 1.1 + 0.15 * soft(x, y, z), 0, 1))), paint(roll, (_x, y) => blend(col(0xf5bf2c), col(0xffeb96), clamp((y - 0.25) * 2.6, 0, 1)))]).translate(0, -0.1, 0);
}

/** a large drop of oil */
function drop(): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(0.6, 34, 22);
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)];
    const k = 1 + 0.05 * soft(x * 0.6, y * 0.6, z * 0.6);
    P.setXYZ(i, x * k * 1.04, (y < 0 ? y * 0.62 : y * 0.86) * k, z * k);
  }
  g.computeVertexNormals();
  return paint(g, (_x, y) => blend(col(0xe08a00), col(0xffcf3a), smooth(-0.35, 0.4, y)));
}

/** two sticks of celery with their ribs */
function celery(): THREE.BufferGeometry {
  const stick = (long: number, seed: number): THREE.BufferGeometry => {
    const [rows, cols] = [18, 26];
    const g = new THREE.CylinderGeometry(1, 1, 1, cols, rows, false);
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const [x, y, z] = [P.getX(i), P.getY(i) + 0.5, P.getZ(i)];
      const a = Math.atan2(z, x);
      const r = Math.hypot(x, z);
      // ribbed outside, and hollow like a gutter on the other side
      const rib = 1 + 0.06 * Math.cos(a * 13) * (Math.sin(a) < 0.3 ? 1 : 0.2);
      const [w, d] = [Math.cos(a) * r * 0.2 * rib, Math.sin(a) * r * 0.16 * rib];
      const gutter = Math.sin(a) > 0 ? -0.2 * (1 - (w / 0.2) ** 2) * r : 0;
      const wide = 1.15 - 0.35 * y;
      P.setXYZ(i, w * wide + 0.05 * Math.sin(y * 3 + seed), (y - 0.5) * long, (d + gutter) * wide + 0.12 * (y - 0.5) ** 2);
    }
    g.computeVertexNormals();
    return paint(g, (x, y) => {
      const t = y / long + 0.5;
      return blend(blend(col(0xe9f5c4), col(0x9ccf4a), smooth(0, 0.35, t)), blend(col(0x76b52e), col(0xb9e06a), 0.5 + 0.5 * Math.cos(x * 70)), smooth(0.2, 1, t) * 0.75);
    });
  };
  const leafs = [0, 1, 2, 3, 4].map((i) => paint(new THREE.SphereGeometry(0.13, 10, 7).scale(1.1, 0.75, 0.6).translate(-0.05 + 0.1 * (i - 2), 0.72 + 0.06 * (i % 2), 0.05 * (i - 2)), (_x, y) => blend(col(0x2f7d22), col(0x6fb93a), clamp((y - 0.64) * 6, 0, 1))));
  return join([stick(1.34, 0).translate(-0.17, 0, 0).rotateZ(0.12), stick(1.16, 2).rotateZ(-0.16).translate(0.2, -0.05, 0.05), ...leafs.map((g) => g.rotateZ(0.12).translate(-0.17, 0, 0))]).rotateX(-0.5).rotateZ(0.5).scale(1.05, 1.05, 1.05);
}

/** a green leaf with its pale veins */
function leaf(): THREE.BufferGeometry {
  const [nx, ny] = [26, 30];
  const g = new THREE.PlaneGeometry(2, 1, nx, ny);
  const P = g.attributes.position;
  const hue = new Float32Array(P.count * 3);
  const [vein, green, dark] = [col(0xeaf6c8), col(0x57ad35), col(0x267326)];
  for (let i = 0; i < P.count; i++) {
    const [x, y] = [P.getX(i), P.getY(i) + 0.5];
    const w = 0.56 * Math.sin(Math.PI * clamp(y, 0.02, 0.985) ** 0.72) ** 0.8 * (1 + 0.05 * Math.sin(y * 34));
    const wave = 0.07 * Math.sin(y * 21 + x * 2) * Math.abs(x) ** 2;
    P.setXYZ(i, x * w, (y - 0.5) * 1.42, wave + 0.24 * x * x * w - 0.34 * (y - 0.45) ** 2);
    const side = Math.abs(((y * 7 - Math.abs(x) * 1.7 + 20) % 1) - 0.5) * 2;
    const c = blend(blend(dark, green, 0.45 + 0.55 * smooth(0.1, 0.8, side)), vein, Math.max(smooth(0.1, 0.03, Math.abs(x)), 0.75 * smooth(0.16, 0.04, side) * (1 - 0.6 * Math.abs(x))));
    hue.set(c, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(hue, 3));
  g.computeVertexNormals();
  // the other face of the leaf
  const under = g.clone();
  const idx = under.index!.array;
  for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
  under.computeVertexNormals();
  const stalk = paint(limb([[0, -0.68, -0.06, 0.045], [0.02, -0.86, -0.02, 0.055], [0.05, -1.0, 0.06, 0.06]], 8, 8), plain(0xd9efa8));
  return join([g, under, stalk]).rotateX(-0.62).rotateZ(-0.45).translate(0, 0.12, 0);
}

const EATEN: Record<Base, [() => THREE.BufferGeometry, () => THREE.BufferGeometry]> = { starch: [bread, rice], protein: [chicken, fish], fat: [butter, drop], fibre: [celery, leaf] };

/** how soft a food has become in each stage, 0 to 1. Fibre keeps its shape all the way. */
export const SOFT: Record<StageId, number> = { mouth: 0, stomach: 0.5, intestine: 0.8 };

/** The same food further down: rounder, smaller and rougher, but still to be told by its shape. */
function softened(g: THREE.BufferGeometry, k: number, base: Base): THREE.BufferGeometry {
  if (!k) return g;
  const P = g.attributes.position;
  const C = g.attributes.color;
  const wear = base === 'fibre' ? k * 0.25 : base === 'fat' ? k * 0.75 : k;
  const tint = col(0xd8b98a);
  for (let i = 0; i < P.count; i++) {
    let [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)];
    const r = Math.hypot(x, y, z) || 1;
    const q = lerp(1, 0.56 / r, wear * 0.42);
    const rough = 1 + wear * (0.13 * soft(x * 1.5, y * 1.5, z * 1.5) + 0.07 * soft(x * 4, z * 4, y * 4));
    [x, y, z] = [x * q * rough, y * q * rough, z * q * rough];
    const size = 1 - 0.14 * k;
    P.setXYZ(i, x * size, y * size, z * size);
    const c = blend([C.getX(i), C.getY(i), C.getZ(i)], tint, 0.24 * wear + 0.14 * wear * soft(x * 3, y * 3, z * 3));
    C.setXYZ(i, ...c);
  }
  return g;
}

/* ------------------------------------------------------------------------------------ models of the products */

const HEX = 0.3;
/** one unit of sugar: a flat six-sided ring */
function hexagon(x: number, y: number, z: number, ring: number, corner: number): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const at = (i: number): THREE.Vector3 => new THREE.Vector3(x + HEX * Math.cos((i / 6) * TAU), y + HEX * Math.sin((i / 6) * TAU), z);
  for (let i = 0; i < 6; i++) {
    const [a, b] = [at(i), at(i + 1)];
    const bar = new THREE.CylinderGeometry(0.075, 0.075, a.distanceTo(b), 9, 1, true);
    bar.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
    bar.translate(...a.clone().lerp(b, 0.5).toArray());
    out.push(paint(bar, plain(ring)), paint(new THREE.SphereGeometry(0.098, 11, 8).translate(...a.toArray()), plain(corner)));
  }
  return out;
}
const SUGAR = [0xe8f6ff, 0x3aa0ff] as const;
const glucose = (): THREE.BufferGeometry[] => hexagon(0, 0, 0, ...SUGAR);
/** two units joined */
const maltose = (): THREE.BufferGeometry[] => [...hexagon(-0.43, 0, 0, ...SUGAR), ...hexagon(0.43, 0, 0, ...SUGAR), paint(new THREE.SphereGeometry(0.12, 12, 9), plain(0xff6b4a))];
/** the amino acids of a protein are of many kinds */
const BEADS = [0x8d5bd8, 0xf2f0ff, 0xe05a9c, 0x35b39a, 0x6d7bea, 0xf5c04a];
const bead = (i: number, x: number, y: number, z: number, r = 0.17): THREE.BufferGeometry => paint(new THREE.SphereGeometry(r, 14, 10).translate(x, y, z), plain(BEADS[i % BEADS.length]));
function polypeptide(): THREE.BufferGeometry[] {
  const at = Array.from({ length: 6 }, (_, i) => [(i - 2.5) * 0.29, 0.13 * Math.sin(i * 1.9), 0.09 * Math.cos(i * 1.9)] as [number, number, number]);
  return [...at.map((p, i) => bead(i, ...p)), paint(limb(at.map((p) => [...p, 0.05] as [number, number, number, number]), 20, 7), plain(0xd9d4ee))];
}
/** glycerol, and one fatty acid with its long tail */
const glycerol = (): THREE.BufferGeometry[] => [paint(limb([[0, -0.3, 0, 0.09], [0, 0.3, 0, 0.09]], 6, 10), plain(0xff7a2e)), ...[-0.27, 0, 0.27].map((y) => paint(new THREE.SphereGeometry(0.125, 12, 9).translate(0.04, y, 0), plain(0xff7a2e)))];
function fatty(): THREE.BufferGeometry[] {
  const p: [number, number, number, number][] = [];
  for (let i = 0; i <= 9; i++) p.push([-0.62 + i * 0.138, (i % 2 ? 0.06 : -0.06) * (i ? 1 : 0), 0, 0.062]);
  return [paint(limb(p, 40, 8), plain(0xffd23a)), paint(new THREE.SphereGeometry(0.13, 12, 9).translate(-0.66, 0, 0), plain(0xe5482f))];
}
const crumb = (): THREE.BufferGeometry[] => [paint(new THREE.IcosahedronGeometry(0.1, 1), plain(0xffffff))];
const UNITS: Record<Unit, () => THREE.BufferGeometry[]> = { maltose, glucose, polypeptide, amino: () => [bead(0, 0, 0, 0, 0.21)], fatty, glycerol, crumb };

/** Several copies of a model lying together as one piece in a lane. */
function heap(one: () => THREE.BufferGeometry[], at: [x: number, y: number, z: number, turn: number, tip: number][], size: number): THREE.BufferGeometry {
  return join(at.map(([x, y, z, turn, tip]) => join(one()).rotateX(tip).rotateZ(turn).scale(size, size, size).translate(x, y, z)));
}

/** fat after bile: many small drops where one large one was */
function droplets(): THREE.BufferGeometry {
  const R = rng(33);
  const list: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 22; i++) {
    const a = i * 2.39996;
    const r = 0.13 + 0.55 * Math.sqrt((i + 0.4) / 22);
    const size = 0.1 + 0.05 * R();
    list.push(paint(new THREE.SphereGeometry(size, 12, 9).translate(Math.cos(a) * r, -0.2 + 0.36 * R() * (1 - r * 0.8) + size, Math.sin(a) * r * 0.8), (_x, y) => blend(col(0xe08a00), col(0xffd84a), smooth(-0.2, 0.2, y))));
  }
  return join(list);
}

/* --------------------------------------------------------------------------------------------- the enzymes */

/**
 * An enzyme as a flat round piece with its active site cut into its edge: a hexagon, two hexagons, a row of round
 * beads or a tail with its head, so that it can be seen which substrate fits. Bile has none: it is not an enzyme.
 */
function token(tank: Tank): THREE.BufferGeometry {
  if (tank === 'bile') return new THREE.SphereGeometry(0.26, 14, 10);
  const s = new THREE.Shape();
  const N = 72;
  const depth = (a: number): number => {
    const x = Math.atan2(Math.sin(a), Math.cos(a));
    if (tank === 'maltase') return 0.5 * smooth(0.62, 0.5, Math.abs(x));
    if (tank === 'amylase') return 0.4 * smooth(0.72, 0.62, Math.abs(x)) * (1 - 0.55 * bump(x, 0.13));
    if (tank === 'protease') return 0.36 * Math.max(...[-0.6, 0, 0.6].map((m) => Math.sqrt(Math.max(0, 1 - ((x - m) / 0.29) ** 2))));
    return 0.62 * smooth(0.24, 0.16, Math.abs(x)) + 0.18 * smooth(0.5, 0.4, Math.abs(x)) * (Math.abs(x) > 0.24 ? 1 : 0);
  };
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * TAU;
    const r = 0.34 * (1 - depth(a)) * (1 + 0.05 * Math.sin(a * 3 + 1));
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -0.065);
}

/** the colour of each tank, of its spray and of its button */
export const TANK_COLOURS: Record<Tank, number> = { amylase: 0x2b7de9, maltase: 0x18b7c9, protease: 0xd63384, lipase: 0xf08a12, bile: 0x8a9a1c };

/** Every shape of the meal, made when it is first wanted and thrown away with the ride. */
export class Larder {
  readonly solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, envMapIntensity: 0.75, emissive: 0xffffff, emissiveIntensity: 0.02 });
  readonly oily = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, envMapIntensity: 1.25, transparent: true, opacity: 0.9, emissive: 0xffa800, emissiveIntensity: 0.1 });
  readonly model = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, envMapIntensity: 0.8, emissive: 0xffffff, emissiveIntensity: 0.07 });
  private readonly made = new Map<string, THREE.BufferGeometry>();

  private keep(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
    let g = this.made.get(key);
    if (!g) {
      g = make();
      g.computeBoundingSphere();
      g.computeBoundingBox();
      this.made.set(key, g);
    }
    return g;
  }

  /** What a piece in a lane looks like. */
  piece(base: Base, kind: Kind, look: 0 | 1, stage: StageId): { geometry: THREE.BufferGeometry; material: THREE.Material } {
    if (kind === 'maltose') return { geometry: this.keep('p-maltose', () => heap(maltose, [[-0.1, 0.42, 0, 0.35, -0.2], [0.16, -0.02, 0.28, -0.3, -0.35], [-0.2, -0.24, -0.1, 0.1, -0.3]], 0.74)), material: this.model };
    if (kind === 'polypeptide') return { geometry: this.keep('p-poly', () => heap(polypeptide, [[0, 0.4, 0, 0.3, 0], [0.05, 0.02, 0.24, -0.25, 0], [-0.05, -0.28, -0.06, 0.12, 0]], 0.82)), material: this.model };
    if (kind === 'droplets') return { geometry: this.keep('p-droplets', droplets), material: this.oily };
    return { geometry: this.keep(`${base}-${look}-${stage}`, () => softened(EATEN[base][look](), SOFT[stage], base)), material: base === 'fat' && look === 1 ? this.oily : this.solid };
  }
  unit(unit: Unit): THREE.BufferGeometry {
    return this.keep(`u-${unit}`, () => join(UNITS[unit]()));
  }
  token(tank: Tank): THREE.BufferGeometry {
    return this.keep(`t-${tank}`, () => token(tank));
  }

  dispose(): void {
    for (const g of this.made.values()) g.dispose();
    for (const m of [this.solid, this.oily, this.model]) m.dispose();
  }
}
