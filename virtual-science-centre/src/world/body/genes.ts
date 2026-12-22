// The genes gallery: a giant DNA double helix with a spiral ramp winding up round it to a mezzanine.
//
// The helix in the middle is a model of DNA: two strands twisted round each other and joined by pairs of
// bases, ten pairs to a turn, A always with T and C always with G. It twists the way real DNA does (to the
// right). The ramp carries the same idea underfoot: its two rails stand for the two strands and each step is
// one pair of bases. A model only: in DNA the two strands lie at the same distance from the middle.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import { BODY as TEXT, FONT } from '../campus/base/signs';
import type { Batch } from '../campus/base/kit';
import type { Batches, Plates } from '../hall';
import { ROSE } from './building';
import { BASE_COLOURS, BASE_PAIR, HELIX, MEZZANINE, type Base } from './layout';
import { rod, sheet, tube, type P3 } from './shapes';

const STRAND_A = 0x4f66a8;
const STRAND_B = 0x8257a8;
const STEEL = 0x59626e;
const STONE = 0xcfc8bd;
/** the order of bases along one strand of the model and along the inner side of the ramp */
const SEQUENCE: Base[] = [...'ATGCCGTAAGCTTACGGATCCATG'] as Base[];
/** degrees of the circle for each piece of the ramp, and the height of its handrails */
const STEP = 5;
const RAIL = 1.05;
/** the outer rail stops here, where the deck meets the mezzanine */
const OPEN_FROM = 520;
/** below this many degrees the deck is too low to walk under, so the space beneath it is fenced */
const FENCED_TO = 250;

export function buildGenes(model: Batch, inn: Batches, signs: Plates, colliders: THREE.BufferGeometry[]): void {
  const X = HELIX;
  const total = X.climb + X.level;
  const N = total / STEP;
  const heightAt = (s: number): number => X.rise * Math.min(1, s / X.climb);
  /** a point `s` degrees along the ramp at radius r, `lift` above the deck */
  const at = (s: number, r: number, lift = 0): P3 => {
    const a = Math.PI / 2 - (s * Math.PI) / 180;
    return [X.x + r * Math.cos(a), heightAt(s) + lift, X.z + r * Math.sin(a)];
  };
  const down = (p: P3, y = 0): P3 => [p[0], y, p[2]];

  /* ---- the deck: each step is a pair of bases, one colour on the inner half and its partner on the outer ---- */
  const byColour = new Map<number, number[]>();
  const tris = (colour: number): number[] => {
    let list = byColour.get(colour);
    if (!list) byColour.set(colour, (list = []));
    return list;
  };
  /** two triangles for a four-sided piece, turned to look towards `towards` */
  const quad = (out: number[], a: P3, b: P3, c: P3, d: P3, towards: P3) => {
    const n = [
      (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
      (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
    ];
    if (n[0] * towards[0] + n[1] * towards[1] + n[2] * towards[2] >= 0) out.push(...a, ...b, ...c, ...a, ...c, ...d);
    else out.push(...a, ...c, ...b, ...a, ...d, ...c);
  };
  const TH = 0.12;
  const rm = (X.inner + X.outer) / 2;
  const walk: number[] = [];
  for (let i = 0; i < N; i++) {
    const s0 = i * STEP;
    const s1 = s0 + STEP;
    const base = SEQUENCE[Math.floor(i / 2) % SEQUENCE.length];
    const [i0, m0, o0, i1, m1, o1] = [at(s0, X.inner), at(s0, rm), at(s0, X.outer), at(s1, X.inner), at(s1, rm), at(s1, X.outer)];
    quad(tris(BASE_COLOURS[base]), i0, m0, m1, i1, [0, 1, 0]);
    quad(tris(BASE_COLOURS[BASE_PAIR[base]]), m0, o0, o1, m1, [0, 1, 0]);
    quad(walk, i0, o0, o1, i1, [0, 1, 0]);
    // the underside and the two edges
    const grey = tris(0xd8d3ca);
    const under = (p: P3): P3 => [p[0], p[1] - TH, p[2]];
    quad(grey, under(i0), under(o0), under(o1), under(i1), [0, -1, 0]);
    const outwards: P3 = [o0[0] - X.x, 0, o0[2] - X.z];
    quad(grey, o0, o1, under(o1), under(o0), outwards);
    quad(grey, i0, i1, under(i1), under(i0), [-outwards[0], 0, -outwards[2]]);
  }
  const mesh = (list: number[]): THREE.BufferGeometry => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
    return g;
  };
  for (const [colour, list] of byColour) model.add(mesh(list), colour);
  colliders.push(mesh(walk));

  /* ---- the two rails (the two strands), their uprights, and what stops the student ---- */
  const line = (r: number, to: number): P3[] => {
    const pts: P3[] = [];
    for (let s = 0; s <= to; s += 10) pts.push(at(s, r, RAIL));
    return pts;
  };
  const innerLine = line(X.inner, total);
  const outerLine = line(X.outer, OPEN_FROM);
  model.add(tube(innerLine, 0.055, innerLine.length * 2, 6), STRAND_A);
  model.add(tube(outerLine, 0.055, outerLine.length * 2, 6), STRAND_B);
  for (let s = 0; s <= total; s += 10) {
    model.add(rod(at(s, X.inner), at(s, X.inner, RAIL), 0.02, 5), STRAND_A);
    if (s <= OPEN_FROM) model.add(rod(at(s, X.outer), at(s, X.outer, RAIL), 0.02, 5), STRAND_B);
  }
  model.add(rod(at(OPEN_FROM, X.outer), at(OPEN_FROM, X.outer, RAIL), 0.03, 6), STRAND_B);
  // across the far end of the level stretch
  model.add(rod(at(total, X.inner, RAIL), at(total, X.outer, RAIL), 0.05, 6), STRAND_A);
  model.add(rod(at(total, X.outer), at(total, X.outer, RAIL), 0.03, 6), STRAND_A);
  model.add(rod(at(total, rm), at(total, rm, RAIL), 0.02, 5), STRAND_A);
  colliders.push(sheet(at(total, X.inner), at(total, X.outer), RAIL + 0.1));
  /** an upright four-sided sheet from the floor (or the deck) up to the rail: collision only */
  const fence = (a: P3, b: P3, fromFloor: boolean): THREE.BufferGeometry => {
    const a0 = fromFloor ? down(a) : a;
    const b0 = fromFloor ? down(b) : b;
    const a1: P3 = [a[0], a[1] + RAIL + 0.1, a[2]];
    const b1: P3 = [b[0], b[1] + RAIL + 0.1, b[2]];
    return mesh([...a0, ...b0, ...b1, ...a0, ...b1, ...a1]);
  };
  for (let i = 0; i < N; i++) {
    const s0 = i * STEP;
    const s1 = s0 + STEP;
    colliders.push(fence(at(s0, X.inner), at(s1, X.inner), false));
    if (s1 <= OPEN_FROM) colliders.push(fence(at(s0, X.outer), at(s1, X.outer), s1 <= FENCED_TO));
  }
  // under the low part of the ramp: thin bars down to the floor, and a fence across where it becomes high enough to walk under
  for (let s = 30; s <= FENCED_TO; s += 10) model.add(rod(down(at(s, X.outer)), at(s, X.outer, -TH), 0.022, 5), STEEL);
  for (const r of [X.inner + 0.15, rm - 0.3, rm + 0.3, X.outer - 0.15]) model.add(rod(down(at(FENCED_TO, r)), at(FENCED_TO, r, -TH), 0.022, 5), STEEL);
  colliders.push(mesh([...down(at(FENCED_TO, X.inner)), ...down(at(FENCED_TO, X.outer)), ...at(FENCED_TO, X.outer), ...down(at(FENCED_TO, X.inner)), ...at(FENCED_TO, X.outer), ...at(FENCED_TO, X.inner)]));
  // posts under the high part
  for (const s of [258, 300, 340, 380, 425, 470, 515, 555]) {
    const p = at(s, X.outer + 0.09);
    inn.steel.cyl(0.07, 0.07, p[1] - TH, p[0], 0, p[2], STEEL, 8);
    colliders.push(cylinderCollider(p[0], p[2], 0.1, p[1] - TH));
  }

  /* ---- the DNA model in the middle ---- */
  inn.stone.cyl(1.7, 1.85, 0.4, X.x, 0, X.z, STONE, 24);
  colliders.push(cylinderCollider(X.x, X.z, 1.9, 4.6));
  /** a point on strand k (0 or 1) at height y: the helix turns to the right as it rises */
  const on = (k: number, y: number, r = X.strand): P3 => {
    const a = k * Math.PI + (2 * Math.PI * y) / X.turn;
    return [X.x + r * Math.sin(a), y, X.z + r * Math.cos(a)];
  };
  for (const k of [0, 1]) {
    const pts: P3[] = [];
    for (let y = 0.4; y <= X.top + 0.001; y += 0.2) pts.push(on(k, y));
    model.add(tube(pts, 0.13, pts.length * 2, 7), k ? STRAND_B : STRAND_A);
  }
  // ten pairs of bases to each turn
  const gap = X.turn / 10;
  for (let j = 0; 0.6 + j * gap <= X.top - 0.1; j++) {
    const y = 0.6 + j * gap;
    const base = SEQUENCE[j % SEQUENCE.length];
    const mid: P3 = [X.x, y, X.z];
    model.add(rod(on(0, y), mid, 0.075, 6), BASE_COLOURS[base]);
    model.add(rod(mid, on(1, y), 0.075, 6), BASE_COLOURS[BASE_PAIR[base]]);
  }

  /* ---- the mezzanine ---- */
  const M = MEZZANINE;
  const mx = (M.minX + M.maxX) / 2;
  const mz = (M.minZ + M.maxZ) / 2;
  inn.stone.box(M.maxX - M.minX, 0.3, M.maxZ - M.minZ, mx, M.y - 0.15, mz, 0xe3ded5);
  inn.paint.box(M.maxX - M.minX, 0.5, 0.06, mx, M.y - 0.25, M.maxZ + 0.01, ROSE);
  colliders.push(boxCollider(mx, M.y - 0.15, mz, M.maxX - M.minX, 0.3, M.maxZ - M.minZ));
  // a tongue of floor that fills the gap between the round deck and the straight edge
  const half = 1.3;
  inn.stone.box(half * 2, 0.25, 0.92, X.x, M.y - 0.13, M.maxZ + 0.44, 0xe3ded5);
  colliders.push(boxCollider(X.x, M.y - 0.13, M.maxZ + 0.44, half * 2, 0.25, 0.92));
  for (const x of [-51.5, -45.5, -40.6, -33.4, -28.5, -22.5]) {
    inn.stone.cyl(0.2, 0.2, M.y - 0.3, x, 0, M.maxZ - 0.5, STONE, 12);
    colliders.push(cylinderCollider(x, M.maxZ - 0.5, 0.24, M.y - 0.3));
  }
  // its handrail, open where the ramp arrives
  for (const [a, b] of [[M.minX, X.x - half], [X.x + half, M.maxX]] as const) {
    const z = M.maxZ - 0.06;
    const posts = Math.round((b - a) / 1.6);
    for (let i = 0; i <= posts; i++) inn.steel.cyl(0.03, 0.03, RAIL, a + ((b - a) * i) / posts, M.y, z, STEEL, 6);
    inn.steel.beam([a, M.y + RAIL, z], [b, M.y + RAIL, z], 0.06, STEEL);
    inn.steel.beam([a, M.y + 0.55, z], [b, M.y + 0.55, z], 0.035, STEEL);
    colliders.push(boxCollider((a + b) / 2, M.y + 0.6, z, b - a, 1.2, 0.08));
  }

  /* ---- a board at the foot of the ramp ---- */
  const bx = X.x - 3.2;
  const bz = X.z + 5.0;
  inn.steel.cyl(0.05, 0.05, 1.0, bx, 0, bz, STEEL, 8);
  inn.paint.add(place(new THREE.BoxGeometry(1.6, 0.05, 1.0), bx, 1.06, bz, 0.6), 0x2a2f38);
  signs.add(1.52, 0.92, [bx, 1.06 + 0.03 * Math.cos(0.6), bz + 0.03 * Math.sin(0.6)], (c, w, h) => {
    c.fillStyle = '#fffaf2';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#b02e55';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.125}px ${FONT}`;
    c.fillText('Walk up the double helix', w * 0.05, h * 0.12);
    c.fillStyle = '#14213a';
    c.font = `500 ${h * 0.074}px ${TEXT}`;
    const lines = [
      'DNA is a double helix: two strands twisted',
      'round each other. On this ramp the two rails',
      'stand for the two strands, and each step is',
      'a pair of bases: A with T, and C with G.',
      'The ramp starts on the floor just behind',
      'this board and climbs to the mezzanine.',
    ];
    lines.forEach((t, i) => c.fillText(t, w * 0.05, h * (0.29 + i * 0.112)));
    // the four bases, in the colours used all over the gallery
    (['A', 'T', 'C', 'G'] as Base[]).forEach((b, i) => {
      c.fillStyle = `#${BASE_COLOURS[b].toString(16).padStart(6, '0')}`;
      c.fillRect(w * (0.62 + i * 0.09), h * 0.05, w * 0.075, h * 0.13);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.font = `800 ${h * 0.1}px ${FONT}`;
      c.fillText(b, w * (0.6575 + i * 0.09), h * 0.12);
    });
  }, { rx: -Math.PI / 2 + 0.6, px: 360 });
  colliders.push(cylinderCollider(bx, bz, 0.3, 1.1));
}
