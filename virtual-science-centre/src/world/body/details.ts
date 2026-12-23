// What makes each room of the body the organ it is: tongue and teeth, the rings of the windpipe, the bunches of
// alveoli, the valves of the heart with the platform of the red blood cell car, the pool in the stomach, the villi,
// and the liver, the gall bladder and the pancreas beside the way. Places are written as b (metres to the body's
// left, east) and v (metres north of z = 0), as in rooms.ts.
import * as THREE from 'three';
import { boxCollider } from '../../core/geo';
import { rng, TAU } from '../../core/math';
import type { Carved } from './carve';
import { ANCHORS, COASTER, east, north, UPPER } from './layout';
import { egg, limb, Mesher, type P3 } from './mesher';
import { AORTA, found, nearest, type Found } from './rooms';

export const W = (b: number, y: number, v: number): P3 => [east(b), y, north(v)];
export type Line = [b: number, y: number, v: number, r: number][];
const pipe = (line: Line, along = line.length * 5, round = 8, flat?: number): THREE.BufferGeometry => limb(line.map(([b, y, v, r]) => [...W(b, y, v), r]), along, round, { flat });

const CREAM = 0xf3e2cf;
const RED = 0xc8322f;
const BLUE = 0x3f67b8;
const CARTILAGE = 0xe9f0f1;
const STEEL = 0x8b929b;

/** turned inside out: a tube to look into */
function inward(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const o = g.index ? g.toNonIndexed() : g;
  const [p, n] = [o.attributes.position as THREE.BufferAttribute, o.attributes.normal as THREE.BufferAttribute];
  for (let i = 0; i < p.count; i += 3) {
    const a: P3 = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)];
    p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
    p.setXYZ(i + 2, ...a);
    const m: P3 = [n.getX(i + 1), n.getY(i + 1), n.getZ(i + 1)];
    n.setXYZ(i + 1, n.getX(i + 2), n.getY(i + 2), n.getZ(i + 2));
    n.setXYZ(i + 2, ...m);
  }
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return o;
}

/** Is this place taken by a station: its back, or the ground its visitor stands on? */
export function atStation(b: number, v: number, more = 0): boolean {
  for (const a of Object.values(ANCHORS)) {
    const [dx, dz] = [east(b) - a.x, north(v) - a.z];
    const side = dx * Math.cos(a.yaw) - dz * Math.sin(a.yaw);
    const front = dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw);
    if (Math.abs(side) < 1.55 + more && front > -1.25 - more && front < 1.1 + more) return true;
  }
  return false;
}

/** Everything that stands still goes into `still`, small things that need no shadow into `flat`, and what beats with the heart into `heart`. */
export function dress({ still, flat, heart, colliders }: Carved): void {
  mouth(flat);
  airways(still, flat);
  chest(still, flat, heart, colliders);
  glands(still, flat, colliders);
  stomach(flat);
}

/* ---------------------------------------------------------------------------------------------- the mouth */

function mouth(flat: Mesher): void {
  const at: Found = found();
  // the lower teeth, one row down each side, in a ridge of gum
  for (const s of [-1, 1]) {
    const gum: Line = [];
    for (let i = 0; i <= 9; i++) {
      const v = 46.0 + i * 0.46;
      // where the wall of the mouth is at this v
      let b = 1.6;
      while (nearest(s * b, v, 0, at).d < 0 && b < 4) b += 0.05;
      gum.push([s * (b + 0.02), 0.34, v, 0.24]);
      if (i === 9) continue;
      const wide = i > 5 ? 0.27 : 0.23;
      const tooth = egg(...W(s * (b - 0.02), 0.74 + (i > 5 ? -0.04 : 0), v + 0.2), wide, 0.36, 0.225, { across: 8, up: 5 });
      flat.add(tooth, 0xfbf6ec);
    }
    flat.add(pipe(gum, 18, 6), 0xc4566a);
    // a salivary gland beside the mouth, with its duct into the cheek
    const [gb, gv] = [s * 4.55, 51.4];
    for (const [db, dv, r] of [[0, 0, 0.62], [0.35, 0.5, 0.42], [-0.3, 0.55, 0.4], [0.15, -0.55, 0.42], [-0.35, -0.35, 0.36]] as const) flat.add(egg(...W(gb + db, 1.5 + r * 0.35, gv + dv), r, r * 0.8, r, { across: 9, up: 6 }), 0xe8b46f);
    flat.add(pipe([[gb, 1.75, gv - 0.4, 0.1], [s * 4.1, 1.8, 49.9, 0.1], [s * 3.35, 1.62, 49.2, 0.1], [s * 2.85, 1.15, 49.0, 0.1]], 14, 6), 0xf0c88e);
  }
}

/* -------------------------------------------------------------------------- the windpipe, bronchi and lungs */

function airways(still: Mesher, flat: Mesher): void {
  /** one ring of cartilage: a C whose open side is at the back, which is on top in this body */
  const ring = (b: number, v: number, yaw: number, w: number) => {
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    for (const side of [-1, 1]) {
      const line: Line = [[w + 0.1, 1.72, 0.1], [w + 0.1, 1.5, 0.12], [w - 0.02, 1.1, 0.12], [w - 0.04, 0.5, 0.12], [w - 0.12, 0.08, 0.1]].map(([o, y, r]) => [b + side * o * c, y, v + side * o * s, r] as [number, number, number, number]);
      still.add(pipe(line, 8, 6), CARTILAGE);
    }
    const band = new THREE.BoxGeometry(2 * w - 0.2, 0.02, 0.2).rotateY(yaw);
    flat.add(band.translate(...W(b, 0.045, v)), 0xe2d6cf);
  };
  for (let v = 56.6; v < 64.4; v += 0.86) ring(-1.85, v, 0, 1.3);
  ring(-3.7, 66.35, Math.PI / 2 - 0.35, 1.3);
  ring(3.95, 66.05, -Math.PI / 2 - 0.12, 1.27);

  // bronchioles: branches of the bronchi that run along the lungs' walls and end in bunches of alveoli
  const BRONCHIOLE = 0xeec3b6;
  const twig = (line: Line) => still.add(pipe(line, line.length * 3, 6), BRONCHIOLE);
  twig([[-4.4, 1.55, 68.7, 0.3], [-4.5, 2.5, 69.9, 0.27], [-5.6, 3.35, 71.2, 0.24], [-6.9, 3.5, 72.2, 0.22], [-7.85, 3.2, 72.6, 0.2]]);
  twig([[-4.42, 2.2, 69.5, 0.22], [-4.0, 1.95, 71, 0.18], [-3.9, 1.8, 73.2, 0.15], [-4.6, 1.8, 75.2, 0.12]]);
  twig([[-4.75, 1.55, 65.1, 0.28], [-4.35, 1.95, 63.8, 0.2], [-4.4, 1.85, 61.6, 0.16], [-5.4, 1.8, 59.3, 0.12]]);
  twig([[-11.1, 1.75, 66.5, 0.17], [-11.5, 1.85, 68.8, 0.2], [-11.75, 1.85, 71.5, 0.16], [-11.2, 1.8, 74.4, 0.12]]);
  twig([[4.7, 1.55, 64.4, 0.28], [4.45, 1.95, 63.2, 0.2], [4.3, 1.85, 61, 0.15], [5.2, 1.8, 58.9, 0.12]]);
  twig([[9.9, 1.75, 60.6, 0.13], [9.0, 1.85, 59.2, 0.16], [7.2, 1.8, 58.2, 0.13]]);
}

/** Where the bunches of alveoli sit: middle of each air sac and its radius. The first BIG_BUNCH are those to walk round. */
export const BIG_BUNCH = 30;
export function airSacs(): { at: P3; r: number }[] {
  const R = rng(4417);
  const out: { at: P3; r: number }[] = [];
  // the big bunch in the lower lobe of the right lung, to walk round
  const N = BIG_BUNCH;
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N;
    const y = 0.35 + 2.5 * t;
    const a = i * 2.39996;
    const wide = 0.62 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.1));
    const r = 0.44 + 0.1 * R();
    // at the height of a student nothing sticks out further than the pillar's collider
    const reach = Math.min(wide, y < 2.1 ? 1.16 - r : 2);
    out.push({ at: W(-7.85 + reach * Math.cos(a), y, 72.6 + reach * Math.sin(a)), r });
  }
  // small bunches along the walls
  const at: Found = found();
  const bunch = (b: number, v: number) => {
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + R();
      const r = 0.28 + 0.12 * R();
      const d = i === 0 ? 0 : 0.36;
      out.push({ at: W(b + d * Math.cos(a), 1.72 + (i === 0 ? 0.3 : 0.05 * R()), v + d * Math.sin(a)), r });
    }
  };
  for (const [side, b0] of [[-1, -7.8], [1, -7.8], [-1, 7.4], [1, 7.4]] as const) {
    for (let v = 59.6; v < (b0 < 0 ? 76.5 : 67); v += 1.75) {
      let b = b0;
      while (nearest(b, v, 0, at).d < 0.42 && Math.abs(b) < 13) b += side * 0.05;
      const near = nearest(b, v, 0, at);
      if (near.organ !== 'lung' || near.d2 < 1.0 || Math.abs(b) > 11.9 || atStation(b, v, 0.3)) continue;
      if (nearest(b, v, 1, at).d < 0.9) continue;
      bunch(b, v);
    }
  }
  return out;
}

/** The net of capillaries on an air sac: blue where the blood arrives, red where it leaves. */
export function capillaryNet(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f3a9ae';
  g.fillRect(0, 0, 512, 256);
  const R = rng(77);
  const [nx, ny] = [10, 6];
  const node = Array.from({ length: ny + 1 }, () => Array.from({ length: nx }, () => [(R() - 0.5) * 26, (R() - 0.5) * 20]));
  const at = (i: number, j: number): [number, number] => {
    const k = ((i % nx) + nx) % nx;
    return [((i + (j % 2) * 0.5) * 512) / nx + node[j][k][0], (j * 256) / ny + node[j][k][1]];
  };
  g.lineCap = 'round';
  for (const wide of [11, 6.5])
    for (let j = 0; j <= ny; j++)
      for (let i = -1; i <= nx; i++) {
        const [x, y] = at(i, j);
        for (const [di, dj] of [[1, 0], [j % 2, 1], [(j % 2) - 1, 1]]) {
          if (j + dj > ny || (dj === 1 && (i + j + di) % 3 === 0)) continue;
          const [x1, y1] = at(i + di, j + dj);
          const t = (Math.sin(((x + x1) / 1024) * TAU) + 1) / 2;
          g.strokeStyle = wide > 8 ? 'rgba(150,50,70,0.35)' : `rgb(${Math.round(70 + 140 * t)},${Math.round(74 - 36 * t)},${Math.round(176 - 130 * t)})`;
          g.lineWidth = wide;
          g.beginPath();
          g.moveTo(x, y);
          g.quadraticCurveTo((x + x1) / 2 + 8, (y + y1) / 2 - 6, x1, y1);
          g.stroke();
        }
      }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/* ------------------------------------------------------------------------------- the heart and its platform */

function chest(still: Mesher, flat: Mesher, heart: Mesher, colliders: THREE.BufferGeometry[]): void {
  /** a valve over a way between an atrium and a ventricle: a ring to walk through, its flaps folded back into the ventricle */
  const valve = (b: number, w: number, flaps: number) => {
    const arch: Line = [];
    for (let i = 0; i <= 14; i++) {
      const a = (Math.PI * i) / 14;
      arch.push([b + (w + 0.2) * Math.cos(a), 0.05 + 2.95 * Math.sin(a) ** 0.75, 74.85, 0.15]);
    }
    heart.add(pipe(arch, 28, 7), CREAM);
    for (const s of [-1, 1]) {
      heart.add(egg(...W(b + s * (w - 0.03), 1.0, 75.55), 0.1, 1.05, 0.68, { turn: [0, s * 0.16, 0], across: 12, up: 8 }), 0xf7ead9);
      // the strings that stop a flap from turning inside out, and the small muscle that holds them
      const foot: P3 = [b + s * (w + 0.1), 0.35, 77.0];
      for (const y of [0.35, 1.0, 1.6]) heart.add(pipe([[b + s * (w - 0.02), y, 76.15, 0.022], [b + s * (w + 0.02), (y + foot[1]) / 2, 76.6, 0.02], [foot[0], foot[1], foot[2], 0.03]], 3, 4), CREAM);
    }
    // the tricuspid valve has a third flap, here folded up out of the way
    if (flaps === 3) heart.add(egg(...W(b, 3.0, 75.5), 0.8, 0.08, 0.6, { turn: [-0.25, 0, 0], across: 14, up: 8 }), 0xf7ead9);
  };
  valve(3.1, 1.2, 3);
  valve(7.7, 1.25, 2);

  /* the big vessels, lying over the walls of the chambers */
  // the vena cava brings blood from the head and from the rest of the body into the right atrium. It dives under the
  // left bronchus, so that it is never in the way there
  still.add(pipe([[3.75, 1.0, 58.4, 0.34], [3.95, 1.36, 59.4, 0.36], [3.95, 1.36, 62.9, 0.36], [3.9, 0.8, 64.3, 0.36]], 20, 12), BLUE);
  still.add(pipe([[3.9, 0.7, 67.5, 0.34], [3.85, 1.3, 68.5, 0.36], [3.6, 1.34, 69.9, 0.38], [3.35, 1.15, 70.9, 0.38]], 18, 12), BLUE);
  still.add(pipe([[0.6, 0.9, 77.6, 0.38], [0.62, 1.34, 76.4, 0.4], [0.72, 1.34, 74.6, 0.4], [1.35, 1.15, 73.3, 0.38]], 18, 12), BLUE);
  // the pulmonary artery leaves the right ventricle, arches high over the visitors' gap and splits, one branch to each lung
  still.add(pipe([[4.75, 1.1, 76.5, 0.36], [5.2, 2.1, 75.8, 0.36], [5.5, 2.95, 74.6, 0.35], [5.55, 3.1, 72.9, 0.34], [5.5, 2.9, 71.2, 0.34], [5.5, 2.0, 70.0, 0.33], [5.5, 1.3, 68.5, 0.32]], 32, 10), BLUE);
  still.add(pipe([[5.45, 1.75, 69.8, 0.29], [4.7, 1.5, 69.4, 0.29], [3.3, 1.42, 69.2, 0.29], [2.3, 1.36, 69.2, 0.29], [1.3, 1.2, 69.2, 0.28]], 22, 10), BLUE);
  still.add(pipe([[-1.6, 1.3, 70.5, 0.3], [-2.8, 1.5, 70.6, 0.3], [-4.4, 1.4, 71.4, 0.28]], 12, 10), BLUE);
  // a vein from the right lung to the left atrium, under the oesophagus
  still.add(pipe([[-3.9, 1.55, 74.2, 0.28], [-3.5, 1.85, 74.0, 0.32], [-3.0, 1.55, 73.9, 0.32]], 10, 10), RED);

  /* the aorta: a dark round tunnel under the stomach, for the rails */
  const A = AORTA;
  const long = A.end - A.v;
  const bore = inward(new THREE.CylinderGeometry(A.r, A.r, long, 30, 6, true).rotateX(Math.PI / 2).translate(...W(A.b, A.y, A.v + long / 2)));
  flat.add(bore, 0x9c2422, (_x, _y, z, c) => {
    const k = Math.max(0.02, 1 - (-z - A.v) / (long * 0.62)) ** 1.6;
    return [c[0] * k, c[1] * k, c[2] * k];
  });
  flat.add(new THREE.CircleGeometry(A.r, 24).translate(...W(A.b, A.y, A.end - 0.02)), 0x050101);
  flat.add(new THREE.CylinderGeometry(A.r + 0.14, A.r + 0.14, 2.2, 30, 1, true).rotateX(Math.PI / 2).translate(...W(A.b, A.y, A.v + 1.1)), RED);
  flat.add(new THREE.TorusGeometry(A.r + 0.06, 0.17, 8, 32).translate(...W(A.b, A.y, A.v)), 0xe05a4e);
  // its valve: three pockets, pressed flat against the wall while blood is pumped out
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * TAU) / 3;
    flat.add(egg(...W(A.b + Math.cos(a) * (A.r - 0.03), A.y + Math.sin(a) * (A.r - 0.03), A.v + 0.42), 0.62, 0.07, 0.4, { turn: [0, 0, a + Math.PI / 2], across: 12, up: 8 }), CREAM);
  }

  /* the platform: rails, a striped edge, and a fence with a gate */
  const [cb, cv] = [COASTER.car.x - east(0), -COASTER.car.z];
  for (const s of [-1, 1]) flat.add(pipe([[cb + s * 0.42, 0.2, 75.95, 0.055], [cb + s * 0.42, 0.2, 79.5, 0.055], [cb + s * 0.42, 0.2, 83.2, 0.055]], 12, 7), STEEL);
  for (let v = 76.1; v < 83; v += 0.62) flat.add(new THREE.BoxGeometry(1.2, 0.09, 0.2).translate(...W(cb, 0.09, v)), v > A.v ? 0x3a1512 : 0x6d5148);
  const EDGE = 9.0;
  flat.add(new THREE.BoxGeometry(2.4, 0.05, 3.5).translate(...W(EDGE - 1.2, 0.045, 77.75)), 0xc9bcae);
  for (let i = 0; i < 14; i++) flat.add(new THREE.BoxGeometry(0.16, 0.056, 0.25).translate(...W(EDGE - 0.08, 0.045, 76.13 + i * 0.25)), i % 2 ? 0x24282e : 0xf2b81f);
  const gate = [cv - 0.8, cv + 0.8];
  const post = (v: number, h: number, colour: number) => still.add(new THREE.CylinderGeometry(0.055, 0.055, h, 10).translate(...W(EDGE + 0.06, h / 2, v)), colour);
  const bar = (v0: number, v1: number, y: number, colour: number, thick = 0.05) => still.add(new THREE.BoxGeometry(thick, thick, v1 - v0).translate(...W(EDGE + 0.06, y, (v0 + v1) / 2)), colour);
  for (const v of [75.75, gate[0], gate[1], 79.7]) post(v, 1.08, 0xb02e55);
  for (const [a, b] of [[75.75, gate[0]], [gate[1], 79.7]]) for (const y of [0.55, 1.05]) bar(a, b, y, 0xb02e55);
  for (const y of [0.45, 0.75, 1.0]) for (let i = 0; i < 6; i++) bar(gate[0] + 0.1 + (i * 1.4) / 6, gate[0] + 0.1 + ((i + 1) * 1.4) / 6, y, i % 2 ? 0xf6f0e4 : 0xf2b81f, 0.06);
  colliders.push(boxCollider(east(EDGE + 0.1), 0.6, north(77.7), 0.12, 1.2, 4.5));
}

/** The red blood cell that waits at the platform: a disc hollowed on both faces, with a seat in the hollow. Its origin is the floor under the seat. */
export function buildCar(material: THREE.Material): THREE.Group {
  const m = new Mesher();
  // half of the cut through a red blood cell, from the middle to the rim
  const cut: [number, number][] = [[0.0, 0.30], [0.25, 0.31], [0.5, 0.38], [0.74, 0.52], [0.9, 0.55], [1.04, 0.47], [1.1, 0.33], [1.04, 0.17], [0.9, 0.08], [0.7, 0.09], [0.4, 0.17], [0, 0.2]];
  m.add(new THREE.LatheGeometry(cut.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y)).reverse(), 28), 0xc4302c, (_x, y, _z, c) => {
    const k = 0.72 + 0.6 * y;
    return [c[0] * k, c[1] * k, c[2] * k];
  });
  // the seat's back, a bar to hold, and the wheels under the disc
  m.add(egg(0, 0.72, -0.62, 0.42, 0.36, 0.13, { turn: [-0.18, 0, 0] }), 0xe0645a);
  m.add(limb([[-0.5, 0.5, 0.42, 0.035], [-0.42, 0.86, 0.3, 0.035], [0, 0.93, 0.26, 0.04], [0.42, 0.86, 0.3, 0.035], [0.5, 0.5, 0.42, 0.035]], 20, 7), STEEL);
  for (const x of [-0.42, 0.42]) for (const z of [-0.55, 0.55]) m.add(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14).rotateZ(Math.PI / 2).translate(x, 0.0, z), 0x2f343b);
  const car = new THREE.Group();
  car.name = 'body-coaster-car';
  const mesh = m.build('body-coaster-cell', material);
  mesh.castShadow = true;
  car.add(mesh);
  car.position.set(COASTER.car.x, COASTER.car.y, COASTER.car.z);
  car.rotation.y = COASTER.car.yaw;
  return car;
}

/* ------------------------------------------------------------------- the liver, gall bladder and pancreas */

function glands(still: Mesher, flat: Mesher, colliders: THREE.BufferGeometry[]): void {
  const liver = (_x: number, y: number, z: number, c: P3): P3 => {
    const k = 0.62 + 0.42 * Math.min(1, Math.max(0, (y - 1.4) / 2.6)) + 0.04 * Math.sin(z * 3);
    return [c[0] * k, c[1] * k, c[2] * k];
  };
  still.add(egg(...W(-9.75, 1.5, 81.0), 2.5, 2.9, 3.95, { across: 26, up: 14 }), 0x8c3a2c, liver);
  still.add(egg(...W(-6.35, 1.5, 79.15), 2.55, 1.9, 1.75, { across: 20, up: 11 }), 0x8c3a2c, liver);
  // the camera stops at the liver too, when the student stands at the end of the right lung
  colliders.push(egg(...W(-9.75, 1.5, 81.0), 2.4, 2.8, 3.85, { across: 14, up: 7 }), egg(...W(-6.35, 1.5, 79.15), 2.45, 1.8, 1.65, { across: 14, up: 7 }));
  // the gall bladder under the liver's edge, and its duct to the duodenum
  still.add(pipe([[-7.75, 3.55, 82.6, 0.3], [-7.45, 3.6, 82.05, 0.46], [-7.2, 3.55, 81.45, 0.34], [-6.9, 3.75, 81.15, 0.14]], 18, 12), 0x5f9a4a);
  still.add(pipe([[-6.95, 3.75, 81.2, 0.12], [-6.2, 4.35, 81.75, 0.11], [-5.2, 4.62, 82.0, 0.11], [-4.4, 4.35, 82.25, 0.11], [-4.3, 3.75, 82.35, 0.12]], 20, 7), 0x6fae55);
  // the pancreas lies across, behind the stomach, with its own duct
  const knots: Line = [[-6.7, 3.05, 81.35, 0.42], [-6.1, 3.2, 81.3, 0.58], [-5.2, 3.3, 81.25, 0.52], [-4.3, 3.35, 81.25, 0.46], [-3.6, 3.3, 81.3, 0.3]];
  still.add(pipe(knots, 18, 10), 0xe6b563);
  const R = rng(91);
  for (let i = 0; i < 34; i++) {
    const t = i / 34;
    const a = R() * TAU;
    flat.add(egg(...W(-6.6 + 2.9 * t, 3.28 + 0.4 * Math.sin(a), 81.3 + 0.42 * Math.cos(a)), 0.2, 0.18, 0.2, { across: 6, up: 4 }), i % 3 ? 0xe9bd70 : 0xdca953);
  }
  still.add(pipe([[-3.9, 3.7, 81.4, 0.08], [-4.1, 4.4, 81.8, 0.09], [-4.35, 4.35, 82.2, 0.09]], 10, 6), 0xf2d58c);
}

/* -------------------------------------------------------------------------------------------- the stomach */

/** The pool of gastric juice: middle, half-widths, and the height of its surface. */
export const POOL = { b: 9.75, v: 83.25, rb: 0.82, rv: 1.45, y: UPPER + 0.09 } as const;

function stomach(flat: Mesher): void {
  const edge: Line = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * TAU;
    edge.push([POOL.b + (POOL.rb + 0.06) * Math.cos(a), UPPER + 0.06, POOL.v + (POOL.rv + 0.06) * Math.sin(a), 0.12]);
  }
  flat.add(pipe(edge, 40, 6), 0xd98a56);
  // half-digested bits of a meal in the juice
  const R = rng(12);
  for (let i = 0; i < 12; i++) {
    const a = R() * TAU;
    const r = Math.sqrt(R()) * 0.8;
    flat.add(egg(...W(POOL.b + POOL.rb * r * Math.cos(a), POOL.y + 0.01, POOL.v + POOL.rv * r * Math.sin(a)), 0.07 + 0.07 * R(), 0.05, 0.06 + 0.06 * R(), { across: 7, up: 4 }), [0xc98f4a, 0x7f9a45, 0xb35a3a, 0xe2c27a][i % 4]);
  }
}

/* ----------------------------------------------------------------------------------------------- the villi */

/** One finger-shaped villus, 0.3 m long, its foot at the origin and its tip along +y. */
export function villus(): THREE.BufferGeometry {
  const [round, rings] = [5, [[0.078, -0.03], [0.07, 0.22]]];
  const at = (k: number, i: number): THREE.Vector3 => {
    const a = (k / round) * TAU;
    return i === 2 ? new THREE.Vector3(0, 0.32, 0) : new THREE.Vector3(rings[i][0] * Math.cos(a), rings[i][1], -rings[i][0] * Math.sin(a));
  };
  const n = (k: number, i: number): THREE.Vector3 => (i === 2 ? new THREE.Vector3(0, 1, 0) : at(k, i).setY(i ? 0.035 : 0).normalize());
  const [pos, nor]: number[][] = [[], []];
  const point = (k: number, i: number): void => {
    pos.push(...at(k, i).toArray());
    nor.push(...n(k, i).toArray());
  };
  for (let k = 0; k < round; k++) for (const [a, i] of [[k, 0], [k + 1, 0], [k + 1, 1], [k, 0], [k + 1, 1], [k, 1], [k, 1], [k + 1, 1], [k, 2]]) point(a, i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

/** where they stand on a stretch of wall: metres out from its foot, height, how far each leans out of the wall */
const ROWS: [number, number, number][] = [0.4, 0.4, 0.22, 0.22].map((s) => [s, 0, 0.15 + (0.4 - s)] as [number, number, number]);
for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) ROWS.push([-0.02 - 0.12 * Math.min(1, i / 2), 0.14 + i * 0.17, 0.8 + 0.3 * Math.min(1, i / 2)]);

/** Where the villi stand: a carpet up the lower half of the small intestine's walls and along the edges of its floor. */
export function villi(lining: Carved['lining']): THREE.Matrix4[] {
  const R = rng(606);
  const out: THREE.Matrix4[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (const p of lining) {
    if (atStation(p.b, p.v, 0.1)) continue;
    for (const [i, [s, h, lean]] of ROWS.entries()) {
      // the rows stand in the gaps of the next
      const j = ((i % 4) - 1.5) * 0.045 + (((i >> 2) % 2) - 0.5) * 0.18 + (R() - 0.5) * 0.06;
      // rooted in the wall, but never through it
      const o = s > 0 ? s : Math.max(s, 0.06 - p.reach);
      const [b, v] = [p.b + p.nb * o - p.nv * j, p.v + p.nv * o + p.nb * j];
      const d = new THREE.Vector3(p.nb * Math.sin(lean), Math.cos(lean), -p.nv * Math.sin(lean)).add(new THREE.Vector3((R() - 0.5) * 0.3, 0, (R() - 0.5) * 0.3)).normalize();
      const k = 0.8 + 0.45 * R();
      out.push(new THREE.Matrix4().compose(new THREE.Vector3(...W(b, p.y + h, v)), new THREE.Quaternion().setFromUnitVectors(up, d), new THREE.Vector3(k, k, k)));
    }
  }
  // shuffled, so that drawing fewer of them thins the whole carpet
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
