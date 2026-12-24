// The genes gallery: a cell nucleus to step into, with a giant DNA double helix in the middle and a spiral ramp
// winding up round it to a look-out.
//
// The helix is a model of DNA: two strands twisted round each other and joined by pairs of bases, ten pairs to a
// turn, A always with T and C always with G. It twists the way real DNA does (to the right). The ramp carries the
// same idea underfoot: its two rails stand for the two strands and each step is one pair of bases. A model only: in
// DNA the two strands lie at the same distance from the middle.
import * as THREE from 'three';
import { boxCollider, cylinderCollider } from '../../core/geo';
import { fitText } from '../../core/lettering';
import { BODY as TEXT, FONT } from '../campus/base/signs';
import type { Batches } from '../hall';
import { BASE_COLOURS, BASE_PAIR, NUCLEUS, type Base } from './layout';
import { limb, type Mesher, type P3 } from './mesher';

const STRAND_A = 0x4f66a8;
const STRAND_B = 0x8257a8;
const LILAC = 0xb7a3d6;
const STEEL = 0x59626e;
/** the order of bases along one strand of the model and along the inner side of the ramp */
const SEQUENCE: Base[] = [...'ATGCCGTAAGCTTACGGATCCATG'] as Base[];
/** degrees of the circle for each piece of the ramp, and the height of its handrails */
const STEP = 5;
const RAIL = 1.05;
const DECK = 0.12;
/** below this many degrees the deck is too low to walk under, so the space beneath it is closed */
const CLOSED_TO = 300;

/** the height of the ramp's deck, s degrees along it */
export const rampAt = (s: number): number => NUCLEUS.rise * Math.min(1, s / NUCLEUS.climb);

export function buildNucleus(model: Mesher, out: Batches, colliders: THREE.BufferGeometry[]): void {
  const X = NUCLEUS;
  const total = X.climb + X.level;
  /** a point `s` degrees along the ramp at radius r, `lift` above the deck */
  const at = (s: number, r: number, lift = 0): P3 => {
    const a = Math.PI / 2 - (s * Math.PI) / 180;
    return [X.x + r * Math.cos(a), rampAt(Math.max(0, s)) + lift, X.z + r * Math.sin(a)];
  };
  const floor = (p: P3, y = 0): P3 => [p[0], y, p[2]];
  const raw = (list: P3[]): THREE.BufferGeometry => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3));
    return g;
  };
  /** four corners as two triangles that look towards `towards` */
  const quad = (a: P3, b: P3, c: P3, d: P3, towards: P3): THREE.BufferGeometry => {
    const [u, w] = [new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), new THREE.Vector3(...c).sub(new THREE.Vector3(...a))];
    return raw(u.cross(w).dot(new THREE.Vector3(...towards)) >= 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]);
  };

  /* ---- the ramp: each step is a pair of bases, one colour on the inner half and its partner on the outer ---- */
  const middle = (X.inner + X.outer) / 2;
  for (let i = 0; i < total / STEP; i++) {
    const [s0, s1] = [i * STEP, (i + 1) * STEP];
    const base = SEQUENCE[Math.floor(i / 2) % SEQUENCE.length];
    const [i0, m0, o0, i1, m1, o1] = [at(s0, X.inner), at(s0, middle), at(s0, X.outer), at(s1, X.inner), at(s1, middle), at(s1, X.outer)];
    model.add(quad(i0, m0, m1, i1, [0, 1, 0]), BASE_COLOURS[base]);
    model.add(quad(m0, o0, o1, m1, [0, 1, 0]), BASE_COLOURS[BASE_PAIR[base]]);
    colliders.push(quad(i0, o0, o1, i1, [0, 1, 0]));
    const under = (p: P3): P3 => [p[0], p[1] - DECK, p[2]];
    const outwards: P3 = [o0[0] - X.x, 0, o0[2] - X.z];
    model.add(quad(under(i0), under(o0), under(o1), under(i1), [0, -1, 0]), 0xd8d3ca);
    // the low part of the ramp stands on a solid base
    const solid = s1 <= CLOSED_TO;
    model.add(quad(o0, o1, solid ? floor(o1) : under(o1), solid ? floor(o0) : under(o0), outwards), solid ? LILAC : 0xd8d3ca);
    model.add(quad(i0, i1, under(i1), under(i0), [-outwards[0], 0, -outwards[2]]), 0xd8d3ca);
    // what stops the student: both rails, and the base
    const fence = (r: number, down: boolean): THREE.BufferGeometry => {
      const [a, b] = [at(s0, r), at(s1, r)];
      return raw([down ? floor(a) : a, down ? floor(b) : b, [b[0], b[1] + RAIL + 0.1, b[2]], down ? floor(a) : a, [b[0], b[1] + RAIL + 0.1, b[2]], [a[0], a[1] + RAIL + 0.1, a[2]]]);
    };
    colliders.push(fence(X.inner, false), fence(X.outer, solid));
  }
  const end = at(CLOSED_TO, X.inner);
  const endOut = at(CLOSED_TO, X.outer);
  const back = at(CLOSED_TO - 10, middle);
  const face = quad(floor(end), floor(endOut), endOut, end, [end[0] - back[0] + (endOut[0] - end[0]) / 2, 0, end[2] - back[2] + (endOut[2] - end[2]) / 2]);
  colliders.push(face.clone());
  model.add(face, LILAC);

  /* ---- the two rails (the two strands) and their uprights ---- */
  const rail = (r: number, colour: number) => {
    const line: [number, number, number, number][] = [];
    for (let s = 0; s <= total; s += 15) line.push([...at(s, r, RAIL), 0.055]);
    model.add(limb(line, line.length * 2, 6), colour);
    for (let s = 0; s <= total; s += 30) model.add(limb([[...at(s, r), 0.02], [...at(s, r, RAIL), 0.02]], 1, 5), colour);
  };
  rail(X.inner, STRAND_A);
  rail(X.outer, STRAND_B);
  model.add(limb([[...at(total, X.inner, RAIL), 0.05], [...at(total, X.outer, RAIL), 0.05]], 2, 7), STRAND_A);
  for (const r of [X.inner + 0.6, X.inner + 1.2, X.inner + 1.8]) model.add(limb([[...at(total, r), 0.02], [...at(total, r, RAIL), 0.02]], 1, 5), STRAND_A);
  const [ea, eb] = [at(total, X.inner), at(total, X.outer)];
  colliders.push(raw([ea, eb, [eb[0], eb[1] + 1.15, eb[2]], ea, [eb[0], eb[1] + 1.15, eb[2]], [ea[0], ea[1] + 1.15, ea[2]]]));
  // posts under the high part, at the rim
  for (const s of [330, 372, 412, 446]) {
    const p = at(s, X.outer + 0.09);
    out.steel.cyl(0.07, 0.07, p[1] - 0.05, p[0], 0, p[2], STEEL, 8);
    colliders.push(cylinderCollider(p[0], p[2], 0.1, p[1] - 0.05));
  }

  /* ---- the DNA model in the middle ---- */
  model.add(new THREE.CylinderGeometry(1.24, 1.32, 0.36, 32).translate(X.x, 0.18, X.z), 0xd9d0e6);
  colliders.push(cylinderCollider(X.x, X.z, X.inner - 0.03, 3));
  /** a point on strand k (0 or 1) at height y: the helix turns to the right as it rises */
  const on = (k: number, y: number, r: number = X.strand): P3 => {
    const a = k * Math.PI + (2 * Math.PI * y) / X.turn;
    return [X.x + r * Math.sin(a), y, X.z + r * Math.cos(a)];
  };
  for (const k of [0, 1]) {
    const line: [number, number, number, number][] = [];
    for (let y = 0.35; y <= X.top + 0.001; y += 0.2) line.push([...on(k, y), 0.11]);
    model.add(limb(line, Math.round(line.length * 1.6), 7), k ? STRAND_B : STRAND_A);
  }
  const gap = X.turn / 10;
  for (let j = 0; 0.55 + j * gap <= X.top - 0.1; j++) {
    const y = 0.55 + j * gap;
    const base = SEQUENCE[j % SEQUENCE.length];
    const mid: [number, number, number, number] = [X.x, y, X.z, 0.07];
    model.add(limb([[...on(0, y), 0.07], mid], 1, 6), BASE_COLOURS[base]);
    model.add(limb([mid, [...on(1, y), 0.07]], 1, 6), BASE_COLOURS[BASE_PAIR[base]]);
  }

  /* ---- the nuclear envelope: a low double wall with pores, and ribs that carry its round shape on overhead ---- */
  model.add(new THREE.CircleGeometry(X.envelope + 0.1, 56).rotateX(-Math.PI / 2).translate(X.x, 0.024, X.z), 0xc9bbe2);
  const from = X.open[1] + 3;
  const to = 360 + X.open[0];
  for (const [r, side] of [[X.envelope + 0.11, 1], [X.envelope - 0.05, -1]] as const) {
    for (let s = from; s < to - 0.1; s += (to - from) / 54) {
      const s1 = s + (to - from) / 54;
      const a = floor(at(s, r));
      const b = floor(at(s1, r));
      model.add(quad(a, b, [b[0], X.wall, b[2]], [a[0], X.wall, a[2]], [side * (a[0] - X.x), 0, side * (a[2] - X.z)]), LILAC);
      if (side > 0) colliders.push(raw([a, b, [b[0], 1.2, b[2]], a, [b[0], 1.2, b[2]], [a[0], 1.2, a[2]]]));
    }
  }
  const lip: [number, number, number, number][] = [];
  for (let i = 0; i <= 40; i++) lip.push([...floor(at(from + ((to - from) * i) / 40, X.envelope + 0.03), X.wall), 0.13]);
  model.add(limb(lip, 44, 6), 0xcfc0ea);
  for (const s of [from, to]) model.add(limb([[...floor(at(s, X.envelope + 0.03), 0.05), 0.13], [...floor(at(s, X.envelope + 0.03), X.wall), 0.13]], 3, 8), 0xcfc0ea);
  // the pores, where messages from the genes leave the nucleus
  for (let s = from + 14; s < to - 6; s += 19) {
    const a = Math.PI / 2 - (s * Math.PI) / 180;
    const p = floor(at(s, X.envelope + 0.13), 0.55);
    model.add(new THREE.TorusGeometry(0.2, 0.05, 4, 12).rotateY(Math.PI / 2 - a).translate(...p), 0x8f77bd);
    model.add(new THREE.CircleGeometry(0.18, 12).rotateY(Math.PI / 2 - a).translate(...p), 0x3c2f5c);
  }
  const TOP = 6.9;
  for (let i = 0; i < 9; i++) {
    const s = from + 6 + ((to - from - 12) * i) / 8;
    const rib: [number, number, number, number][] = [];
    for (let k = 0; k <= 8; k++) {
      const t = (k / 8) * 1.32;
      const p = at(s, (X.envelope + 0.03) * (0.12 + 0.88 * Math.cos(t)));
      rib.push([p[0], X.wall + ((TOP - X.wall) * Math.sin(t)) / Math.sin(1.32), p[2], 0.05]);
    }
    model.add(limb(rib, 12, 5), 0xcfc0ea);
  }
  model.add(new THREE.TorusGeometry((X.envelope + 0.03) * (0.12 + 0.88 * Math.cos(1.32)), 0.07, 7, 32).rotateX(Math.PI / 2).translate(X.x, TOP, X.z), 0xcfc0ea);

  /* ---- a board beside the opening, clear of the envelope ---- */
  const [bx, , bz] = at(-58, 5.1);
  const yaw = -0.3;
  out.steel.cyl(0.05, 0.05, 1.0, bx, 0, bz, STEEL, 8);
  const plate = new THREE.BoxGeometry(1.7, 0.05, 1.08).rotateX(0.6).rotateY(yaw).translate(bx, 1.06, bz);
  out.paint.add(plate, 0xf4eee6);
  const lift = new THREE.Vector3(0, Math.cos(0.6), Math.sin(0.6)).multiplyScalar(0.032).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  out.plates.add(1.62, 1.0, [bx + lift.x, 1.06 + lift.y, bz + lift.z], (c, w, h) => {
    c.fillStyle = '#fffaf2';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#6a4a9c';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.115}px ${FONT}`;
    // (as far as the four letters beside it)
    fitText(c, 'Inside a cell nucleus', w * 0.05, h * 0.11, w * 0.565);
    c.fillStyle = '#14213a';
    c.font = `500 ${h * 0.074}px ${TEXT}`;
    const lines = [
      'The nucleus of a cell holds its DNA.',
      'DNA is a double helix: two strands twisted',
      'round each other. On this ramp the two rails',
      'stand for the two strands, and each step is',
      'a pair of bases: A with T, and C with G.',
      'Walk up to the look-out at the top.',
    ];
    lines.forEach((t, i) => c.fillText(t, w * 0.05, h * (0.29 + i * 0.118)));
    // the four bases, in the colours used all over the gallery
    (['A', 'T', 'C', 'G'] as Base[]).forEach((b, i) => {
      c.fillStyle = `#${BASE_COLOURS[b].toString(16).padStart(6, '0')}`;
      c.fillRect(w * (0.64 + i * 0.085), h * 0.045, w * 0.072, h * 0.125);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.font = `800 ${h * 0.095}px ${FONT}`;
      c.fillText(b, w * (0.676 + i * 0.085), h * 0.112);
    });
  }, { rx: -Math.PI / 2 + 0.6, ry: yaw, px: 330 });
  colliders.push(boxCollider(bx, 0.65, bz, 1.7, 1.3, 0.85, yaw));
}
