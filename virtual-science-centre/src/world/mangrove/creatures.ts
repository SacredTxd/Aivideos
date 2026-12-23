// The mangrove's animals: their shapes and joints. Each is modelled standing at the origin, facing +z, in metres
// and in its rest pose. Bodies are lofts (a row of rings along a line), so a tail or a neck bends smoothly.
//
// How they are drawn: Herd puts every animal of the hall into one skinned mesh with its colours on the vertices,
// so all of them together are one draw call however many there are.
import * as THREE from 'three';
import { clamp, lerp, TAU } from '../../core/math';

export type V = [number, number, number];
type Paint = THREE.ColorRepresentation | ((p: V, a: number, u: number) => THREE.ColorRepresentation);

export interface Joint {
  name: string;
  parent: number;
  at: V;
}
/** one ring of a loft: its centre, its half width and half height, and the joint (or two, shared by `w`) that moves it */
export interface Ring {
  at: V;
  rx: number;
  ry: number;
  j: number;
  j2?: number;
  w?: number;
}
export interface Model {
  name: string;
  joints: Joint[];
  pos: number[];
  nor: number[];
  col: number[];
  idx: number[];
  si: number[];
  sw: number[];
}

/** a number from 0 to 1 that depends only on the two given */
const hash = (a: number, b: number): number => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const mix = (a: number, b: number, k: number): THREE.Color => new THREE.Color(a).lerp(new THREE.Color(b), clamp(k, 0, 1));

export class Maker {
  readonly m: Model;
  /** a new model by its name, or more pieces for a model that is there already */
  constructor(name: string | Model) {
    this.m = typeof name !== 'string' ? name : { name, joints: [{ name: 'root', parent: -1, at: [0, 0, 0] }], pos: [], nor: [], col: [], idx: [], si: [], sw: [] };
  }
  joint(name: string, parent: number, at: V): number {
    this.m.joints.push({ name, parent, at });
    return this.m.joints.length - 1;
  }
  private vertex(p: V, c: THREE.ColorRepresentation, j: number, j2 = j, w = 0): number {
    const m = this.m;
    m.pos.push(...p);
    m.nor.push(0, 0, 0);
    const k = new THREE.Color(c);
    m.col.push(k.r, k.g, k.b);
    m.si.push(j, j2, 0, 0);
    m.sw.push(1 - w, w, 0, 0);
    return m.pos.length / 3 - 1;
  }
  /** smooth normals over the vertices from `from` on */
  private shade(from: number, firstIndex: number): void {
    const { pos, nor, idx } = this.m;
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    for (let i = firstIndex; i < idx.length; i += 3) {
      a.fromArray(pos, idx[i] * 3);
      b.fromArray(pos, idx[i + 1] * 3).sub(a);
      c.fromArray(pos, idx[i + 2] * 3).sub(a);
      b.cross(c);
      for (let k = 0; k < 3; k++) {
        const v = idx[i + k] * 3;
        nor[v] += b.x;
        nor[v + 1] += b.y;
        nor[v + 2] += b.z;
      }
    }
    for (let v = from * 3; v < nor.length; v += 3) {
      const l = Math.hypot(nor[v], nor[v + 1], nor[v + 2]) || 1;
      nor[v] /= l;
      nor[v + 1] /= l;
      nor[v + 2] /= l;
    }
  }
  /** A body along a row of rings. `fine` rings are drawn for every one given. In `paint`, a is the angle from the top (0 to 2 pi) and u runs from 0 to 1 along the body. */
  loft(rings: Ring[], paint: Paint, sides = 8, fine = 1, ref: V = [0, 1, 0]): this {
    const n = rings.length;
    const at = (i: number): Ring => rings[clamp(i, 0, n - 1)];
    const cr = (a: number, b: number, c: number, d: number, f: number): number => 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f);
    const list: Ring[] = [];
    for (let i = 0; i < n - 1; i++)
      for (let k = 0; k < fine; k++) {
        const f = k / fine;
        const [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
        if (!f) {
          list.push(q);
          continue;
        }
        // weights between two rings: each ring's own joints, shared by nearness
        const wq = q.j2 === undefined ? [[q.j, 1]] : [[q.j, 1 - (q.w ?? 0.5)], [q.j2, q.w ?? 0.5]];
        const wr = r.j2 === undefined ? [[r.j, 1]] : [[r.j, 1 - (r.w ?? 0.5)], [r.j2, r.w ?? 0.5]];
        const sum = new Map<number, number>();
        for (const [j, w] of wq) sum.set(j, (sum.get(j) ?? 0) + w * (1 - f));
        for (const [j, w] of wr) sum.set(j, (sum.get(j) ?? 0) + w * f);
        const top = [...sum.entries()].sort((x, y) => y[1] - x[1]).slice(0, 2);
        const total = top.reduce((t, e) => t + e[1], 0);
        list.push({
          at: [0, 1, 2].map((c) => cr(p.at[c], q.at[c], r.at[c], s.at[c], f)) as V,
          rx: Math.max(0.0003, cr(p.rx, q.rx, r.rx, s.rx, f)),
          ry: Math.max(0.0003, cr(p.ry, q.ry, r.ry, s.ry, f)),
          j: top[0][0],
          j2: top[1]?.[0],
          w: top[1] ? top[1][1] / total : 0,
        });
      }
    list.push(rings[n - 1]);
    const from = this.m.pos.length / 3;
    const first = this.m.idx.length;
    const T = new THREE.Vector3();
    const S = new THREE.Vector3();
    const U = new THREE.Vector3();
    const R = new THREE.Vector3(...ref);
    const colour = (p: V, a: number, u: number): THREE.ColorRepresentation => (typeof paint === 'function' ? paint(p, a, u) : paint);
    list.forEach((r, k) => {
      const a = list[Math.max(0, k - 1)].at;
      const b = list[Math.min(list.length - 1, k + 1)].at;
      T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      S.crossVectors(R, T).normalize();
      U.crossVectors(T, S);
      for (let i = 0; i < sides; i++) {
        const an = (i / sides) * TAU;
        const s = Math.sin(an) * r.rx;
        const c = Math.cos(an) * r.ry;
        const p: V = [r.at[0] + S.x * s + U.x * c, r.at[1] + S.y * s + U.y * c, r.at[2] + S.z * s + U.z * c];
        this.vertex(p, colour(p, an, k / (list.length - 1)), r.j, r.j2 ?? r.j, r.j2 === undefined ? 0 : (r.w ?? 0.5));
      }
    });
    const { idx } = this.m;
    for (let k = 0; k < list.length - 1; k++)
      for (let i = 0; i < sides; i++) {
        const a = from + k * sides + i;
        const b = from + k * sides + ((i + 1) % sides);
        idx.push(a, a + sides, b, b, a + sides, b + sides);
      }
    for (const end of [0, list.length - 1]) {
      const r = list[end];
      const c = this.vertex(r.at, colour(r.at, end ? Math.PI : 0, end ? 1 : 0), r.j, r.j2 ?? r.j, r.j2 === undefined ? 0 : (r.w ?? 0.5));
      for (let i = 0; i < sides; i++) {
        const a = from + end * sides + i;
        const b = from + end * sides + ((i + 1) % sides);
        if (end) idx.push(c, b, a);
        else idx.push(c, a, b);
      }
    }
    this.shade(from, first);
    return this;
  }
  ball(j: number, at: V, r: V, paint: Paint, detail = 8): this {
    const from = this.m.pos.length / 3;
    const first = this.m.idx.length;
    const rows = Math.max(3, Math.round(detail * 0.6));
    for (let k = 0; k <= rows; k++) {
      const p = (k / rows) * Math.PI;
      for (let i = 0; i < detail; i++) {
        const a = (i / detail) * TAU;
        const v: V = [at[0] + Math.sin(a) * Math.sin(p) * r[0], at[1] + Math.cos(p) * r[1], at[2] + Math.cos(a) * Math.sin(p) * r[2]];
        this.vertex(v, typeof paint === 'function' ? paint(v, p, k / rows) : paint, j);
      }
    }
    for (let k = 0; k < rows; k++)
      for (let i = 0; i < detail; i++) {
        const a = from + k * detail + i;
        const b = from + k * detail + ((i + 1) % detail);
        if (k) this.m.idx.push(a, a + detail, b);
        if (k < rows - 1) this.m.idx.push(b, a + detail, b + detail);
      }
    this.shade(from, first);
    return this;
  }
  rod(j: number, a: V, b: V, r0: number, r1: number, paint: Paint, sides = 4): this {
    const up: V = Math.abs(b[1] - a[1]) > 0.9 * Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) ? [0, 0, 1] : [0, 1, 0];
    return this.loft([{ at: a, rx: r0, ry: r0, j }, { at: b, rx: r1, ry: r1, j }], paint, sides, 1, up);
  }
  /** A thin sheet with this outline, seen from both sides: fins, wings, feathers. */
  sheet(j: number, outline: V[], paint: Paint): this {
    const from = this.m.pos.length / 3;
    const first = this.m.idx.length;
    for (const turn of [0, 1]) {
      const at = this.m.pos.length / 3;
      outline.forEach((p, i) => this.vertex(p, typeof paint === 'function' ? paint(p, 0, i / (outline.length - 1)) : paint, j));
      for (let i = 1; i < outline.length - 1; i++) this.m.idx.push(at, at + (turn ? i + 1 : i), at + (turn ? i : i + 1));
    }
    this.shade(from, first);
    return this;
  }
}

/* ------------------------------ the animals ------------------------------ */

const SKIN = 0x74684c;
const STRIPE = 0x1d1b18;
const BELLY = 0xb8ac8f;
/**
 * A giant mudskipper (Periophthalmodon schlosseri), 0.25 m long: a blunt head with the eyes on top, a broad black
 * band from the eye to the tail, pale blue specks on the cheeks, a tall pointed fin on the back that folds, and
 * front fins on short arms. `fine` 1 for those on the mud, more for the big one on the bench.
 */
export function skipper(fine = 1): Model {
  const k = new Maker('skipper');
  const body = k.joint('body', 0, [0, 0.022, -0.02]);
  const head = k.joint('head', body, [0, 0.028, 0.052]);
  const tail = k.joint('tail', body, [0, 0.02, -0.035]);
  const tip = k.joint('tip', tail, [0, 0.016, -0.08]);
  const eyeL = k.joint('eyeL', head, [0.0105, 0.049, 0.08]);
  const eyeR = k.joint('eyeR', head, [-0.0105, 0.049, 0.08]);
  const armL = k.joint('armL', body, [0.018, 0.02, 0.04]);
  const armR = k.joint('armR', body, [-0.018, 0.02, 0.04]);
  const dorsal = k.joint('dorsal', body, [0, 0.043, 0.018]);
  const sail = k.joint('sail', body, [0, 0.036, -0.03]);
  const skin = (p: V, a: number): THREE.Color => {
    const side = Math.abs(a > Math.PI ? TAU - a : a);
    const grain = 0.86 + 0.28 * hash(Math.round(p[2] * 900), Math.round(a * 9));
    // cheeks: pale blue specks below the band
    if (p[2] > 0.045 && side > 1.65 && side < 2.5 && hash(Math.round(p[2] * 520), Math.round(a * 14) + 3) > (fine > 1 ? 0.72 : 0.6)) return new THREE.Color(0x9fd0e4);
    if (side > 1.0 && side < 1.75 && p[2] < 0.098) return new THREE.Color(STRIPE);
    if (side >= 1.75) return new THREE.Color(BELLY).multiplyScalar(grain);
    return new THREE.Color(SKIN).multiplyScalar(grain);
  };
  const r = (z: number, y: number, rx: number, ry: number, j: number, j2?: number, w?: number): Ring => ({ at: [0, y, z], rx, ry, j, j2, w });
  k.loft(
    [r(-0.112, 0.015, 0.0035, 0.008, tip), r(-0.09, 0.016, 0.007, 0.0105, tip, tail, 0.4), r(-0.062, 0.018, 0.0115, 0.0135, tail), r(-0.035, 0.0205, 0.015, 0.0165, tail, body, 0.5), r(-0.005, 0.0235, 0.018, 0.0185, body), r(0.028, 0.0265, 0.0205, 0.0205, body), r(0.055, 0.0285, 0.0225, 0.0225, body, head, 0.5), r(0.076, 0.0285, 0.0235, 0.0225, head), r(0.096, 0.0255, 0.0215, 0.0185, head), r(0.108, 0.0235, 0.016, 0.0125, head), r(0.1145, 0.022, 0.0075, 0.006, head)],
    skin,
    fine > 1 ? 28 : 10,
    fine,
  );
  // a wide mouth, low on the face
  const lips: V[] = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 6 - 0.5) * 2.5;
    return [Math.sin(a) * 0.0195, 0.0205 - Math.abs(a) * 0.0014, 0.094 + Math.cos(a) * 0.0195] as V;
  });
  for (let i = 0; i < 6; i++) k.rod(head, lips[i], lips[i + 1], 0.0011, 0.0011, 0x4a4030, 3);
  for (const [j, s] of [[eyeL, 1], [eyeR, -1]] as const) {
    k.ball(j, [s * 0.0105, 0.0515, 0.08], [0.0078, 0.0082, 0.0085], 0x8f7f55, fine > 1 ? 16 : 7);
    k.ball(j, [s * 0.0142, 0.0535, 0.0815], [0.0049, 0.0049, 0.0052], 0x0b0b0b, fine > 1 ? 14 : 6);
  }
  // the arm (a short muscular stalk) and the fan of the fin, flat on the ground
  for (const [j, s] of [[armL, 1], [armR, -1]] as const) {
    k.loft([{ at: [s * 0.015, 0.021, 0.04], rx: 0.0075, ry: 0.0085, j }, { at: [s * 0.027, 0.0135, 0.037], rx: 0.006, ry: 0.0062, j }, { at: [s * 0.036, 0.005, 0.0345], rx: 0.0052, ry: 0.0034, j }], SKIN, fine > 1 ? 12 : 6, fine);
    const fan: V[] = [[s * 0.034, 0.0045, 0.0345]];
    for (let i = 0; i <= 6; i++) {
      const a = -1.25 + (i / 6) * 2.3;
      fan.push([s * (0.034 + Math.cos(a) * 0.024), 0.0012, 0.0335 - Math.sin(a) * 0.024]);
    }
    k.sheet(j, s > 0 ? fan : [...fan].reverse(), (_, __, u) => mix(0x8f8160, 0x55503f, Math.abs(u - 0.5) * 1.6));
  }
  k.sheet(dorsal, [[0, 0.041, 0.034], [0, 0.082, 0.026], [0, 0.071, 0.015], [0, 0.059, 0.003], [0, 0.04, -0.008]], (p) => (p[1] > 0.066 ? 0xc9d4da : p[1] > 0.054 ? 0x23262e : 0x5b6377));
  k.sheet(sail, [[0, 0.036, -0.016], [0, 0.05, -0.022], [0, 0.047, -0.045], [0, 0.038, -0.07], [0, 0.028, -0.068]], (p) => (p[1] > 0.044 ? 0xb7c6cf : 0x3a3f49));
  k.sheet(tip, [[0, 0.022, -0.103], [0, 0.034, -0.122], [0, 0.026, -0.137], [0, 0.013, -0.139], [0, 0.002, -0.127], [0, 0.007, -0.103]], 0x544e40);
  return k.m;
}

/** A male orange fiddler crab (Gelasimus vocans), shell 3 cm across: one claw is as long as the rest of the crab. */
export function fiddler(): Model {
  const k = new Maker('fiddler');
  const claw = k.joint('claw', 0, [0.013, 0.013, 0.011]);
  const la = k.joint('legsA', 0, [0, 0.01, 0]);
  const lb = k.joint('legsB', 0, [0, 0.01, 0]);
  k.loft([{ at: [0, 0.012, -0.0105], rx: 0.009, ry: 0.004, j: 0 }, { at: [0, 0.0135, -0.005], rx: 0.0125, ry: 0.0072, j: 0 }, { at: [0, 0.014, 0.004], rx: 0.0155, ry: 0.0075, j: 0 }, { at: [0, 0.0135, 0.0105], rx: 0.0145, ry: 0.0048, j: 0 }], (p) => mix(0x6d6a5e, 0xb9b09a, hash(Math.round(p[0] * 700), Math.round(p[2] * 600))), 8);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const j = (i + (s > 0 ? 0 : 1)) % 2 ? la : lb;
      const z = 0.007 - i * 0.0055;
      const knee: V = [s * (0.026 + (i === 1 || i === 2 ? 0.004 : 0)), 0.019, z * 1.9];
      k.rod(j, [s * 0.012, 0.011, z], knee, 0.0028, 0.0022, 0x7a5f48, 3);
      k.rod(j, knee, [s * (0.037 + (i === 1 || i === 2 ? 0.005 : 0)), 0, z * 2.6], 0.0021, 0.0007, 0x8c7054, 3);
    }
    k.rod(0, [s * 0.0045, 0.018, 0.01], [s * 0.006, 0.031, 0.0115], 0.0009, 0.0009, 0xb8ad97, 3);
    k.ball(0, [s * 0.006, 0.032, 0.0115], [0.0018, 0.0026, 0.0018], 0x1a1614, 5);
  }
  // the big claw lies across the front: the palm, a pale upper finger and an orange lower one
  k.ball(claw, [0.012, 0.012, 0.0175], [0.0105, 0.0088, 0.0062], 0xe07a2a, 7);
  k.loft([{ at: [0.005, 0.0165, 0.02], rx: 0.004, ry: 0.0045, j: claw }, { at: [-0.012, 0.0205, 0.024], rx: 0.0028, ry: 0.0034, j: claw }, { at: [-0.027, 0.0155, 0.026], rx: 0.0008, ry: 0.001, j: claw }], 0xf4e6cc, 5);
  k.loft([{ at: [0.005, 0.0085, 0.02], rx: 0.004, ry: 0.0042, j: claw }, { at: [-0.012, 0.0068, 0.024], rx: 0.0026, ry: 0.003, j: claw }, { at: [-0.025, 0.0105, 0.026], rx: 0.0008, ry: 0.001, j: claw }], 0xf08a34, 5);
  k.rod(0, [-0.011, 0.011, 0.01], [-0.006, 0.0085, 0.0165], 0.0022, 0.0012, 0xc9a071, 3);
  return k.m;
}

/** A tree-climbing crab (Episesarma), its nearly square shell 4.5 cm across. */
export function climber(): Model {
  const k = new Maker('climber');
  const cl = k.joint('clawL', 0, [0.017, 0.012, 0.018]);
  const cr = k.joint('clawR', 0, [-0.017, 0.012, 0.018]);
  const la = k.joint('legsA', 0, [0, 0.012, 0]);
  const lb = k.joint('legsB', 0, [0, 0.012, 0]);
  const shell = (p: V): THREE.Color => mix(0x3b2a33, 0x6b5358, hash(Math.round(p[0] * 500), Math.round(p[2] * 480)) * 0.8);
  k.loft([{ at: [0, 0.014, -0.021], rx: 0.015, ry: 0.006, j: 0 }, { at: [0, 0.0155, -0.014], rx: 0.0205, ry: 0.0105, j: 0 }, { at: [0, 0.0165, 0.006], rx: 0.0235, ry: 0.0115, j: 0 }, { at: [0, 0.0155, 0.018], rx: 0.0225, ry: 0.009, j: 0 }, { at: [0, 0.0145, 0.021], rx: 0.019, ry: 0.006, j: 0 }], shell, 8);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const j = (i + (s > 0 ? 0 : 1)) % 2 ? la : lb;
      const z = 0.011 - i * 0.0095;
      const reach = i === 1 || i === 2 ? 1.15 : 0.95;
      const knee: V = [s * 0.045 * reach, 0.03, z * 2.1];
      k.rod(j, [s * 0.018, 0.014, z], knee, 0.0048, 0.0042, 0x54404a, 4);
      k.rod(j, knee, [s * 0.071 * reach, 0, z * 3], 0.0036, 0.001, 0x6d5548, 4);
    }
    const j = s > 0 ? cl : cr;
    k.rod(j, [s * 0.017, 0.012, 0.018], [s * 0.026, 0.013, 0.031], 0.004, 0.005, 0x6a3a4a, 4);
    k.ball(j, [s * 0.021, 0.013, 0.038], [0.0085, 0.0082, 0.0105], 0x8f3b4e, 6);
    k.rod(j, [s * 0.017, 0.017, 0.045], [s * 0.008, 0.013, 0.057], 0.0035, 0.0009, 0xe9dfd2, 4);
    k.rod(j, [s * 0.017, 0.0085, 0.045], [s * 0.008, 0.0105, 0.056], 0.0035, 0.0009, 0xe9dfd2, 4);
    k.rod(0, [s * 0.014, 0.018, 0.02], [s * 0.016, 0.025, 0.023], 0.0016, 0.002, 0x1a1614, 4);
  }
  return k.m;
}

/** A Malayan water monitor (Varanus salvator), 1.6 m long, more than half of it tail. */
export function monitor(): Model {
  const k = new Maker('monitor');
  const chest = k.joint('chest', 0, [0, 0.13, 0.12]);
  const neck = k.joint('neck', chest, [0, 0.145, 0.25]);
  const head = k.joint('head', neck, [0, 0.165, 0.4]);
  const hips = k.joint('hips', 0, [0, 0.125, -0.12]);
  const t1 = k.joint('tail1', hips, [0, 0.12, -0.26]);
  const t2 = k.joint('tail2', t1, [0, 0.085, -0.5]);
  const t3 = k.joint('tail3', t2, [0, 0.05, -0.78]);
  const tongue = k.joint('tongue', head, [0, 0.157, 0.54]);
  const skin = (p: V, a: number): THREE.Color => {
    const side = a > Math.PI ? TAU - a : a;
    if (side > 2.25) return new THREE.Color(0xb3a274);
    const row = Math.floor((p[2] + 2) / 0.075);
    const inRow = ((p[2] + 2) / 0.075) % 1;
    const spot = inRow > 0.35 && inRow < 0.75 && hash(row, Math.round(side * 3)) > 0.45;
    return p[2] > 0.41 ? mix(0x3a382e, 0x6d6444, hash(Math.round(p[2] * 80), Math.round(a * 4)) * 0.6) : new THREE.Color(spot ? 0xa8924a : 0x2d2b24);
  };
  const r = (z: number, y: number, rx: number, ry: number, j: number, j2?: number, w?: number): Ring => ({ at: [0, y, z], rx, ry, j, j2, w });
  k.loft(
    [r(-1.05, 0.012, 0.003, 0.006, t3), r(-0.85, 0.035, 0.011, 0.02, t3), r(-0.66, 0.062, 0.018, 0.03, t2, t3, 0.35), r(-0.48, 0.088, 0.026, 0.037, t2, t1, 0.5), r(-0.32, 0.112, 0.038, 0.042, t1), r(-0.21, 0.122, 0.058, 0.05, hips, t1, 0.25), r(-0.08, 0.126, 0.077, 0.061, hips, 0, 0.4), r(0.06, 0.13, 0.078, 0.062, chest, 0, 0.4), r(0.18, 0.138, 0.058, 0.052, chest), r(0.26, 0.148, 0.038, 0.037, neck, chest, 0.4), r(0.35, 0.16, 0.031, 0.032, neck), r(0.41, 0.166, 0.034, 0.031, head, neck, 0.3), r(0.46, 0.165, 0.032, 0.026, head), r(0.52, 0.16, 0.021, 0.018, head), r(0.555, 0.157, 0.009, 0.009, head)],
    skin,
    10,
    3,
  );
  for (const s of [-1, 1]) {
    k.ball(head, [s * 0.0285, 0.177, 0.455], [0.006, 0.0075, 0.0085], 0x120f0b, 6);
    k.sheet(tongue, [[0, 0.157, 0.54], [s * 0.001, 0.155, 0.59], [s * 0.009, 0.153, 0.625], [s * 0.004, 0.155, 0.59]], 0x5a4a66);
    for (const [name, z, parent] of [['fore', 0.17, chest], ['hind', -0.17, hips]] as const) {
      const side = s > 0 ? 'L' : 'R';
      const up = k.joint(name + side, parent, [s * 0.05, 0.115, z]);
      const low = k.joint(name + side + '2', up, [s * 0.145, 0.105, z - 0.02]);
      k.loft([{ at: [s * 0.04, 0.12, z], rx: 0.03, ry: 0.03, j: up }, { at: [s * 0.1, 0.116, z - 0.012], rx: 0.024, ry: 0.024, j: up }, { at: [s * 0.146, 0.102, z - 0.02], rx: 0.018, ry: 0.018, j: up }], 0x37342b, 6);
      k.loft([{ at: [s * 0.144, 0.108, z - 0.02], rx: 0.018, ry: 0.018, j: low }, { at: [s * 0.16, 0.05, z + 0.012], rx: 0.013, ry: 0.013, j: low }, { at: [s * 0.165, 0.01, z + 0.03], rx: 0.015, ry: 0.011, j: low }], 0x37342b, 6, 1, [0, 0, 1]);
      for (const a of [-0.5, 0, 0.5]) k.rod(low, [s * 0.165, 0.008, z + 0.035], [s * 0.165 + Math.sin(a) * 0.045, 0.002, z + 0.035 + Math.cos(a) * 0.05], 0.006, 0.0015, 0x26231c, 4);
    }
  }
  return k.m;
}

/** A smooth-coated otter (Lutrogale perspicillata), 1.1 m with its flat tail, stretched out as it swims. The line y = 0 is the middle of its back when it floats. */
export function otter(): Model {
  const k = new Maker('otter');
  const head = k.joint('head', 0, [0, 0, 0.24]);
  const hips = k.joint('hips', 0, [0, 0, -0.08]);
  const t1 = k.joint('tail1', hips, [0, 0, -0.24]);
  const t2 = k.joint('tail2', t1, [0, 0, -0.42]);
  const fur = (p: V, a: number): THREE.Color => {
    const side = a > Math.PI ? TAU - a : a;
    const shade = 0.85 + 0.3 * hash(Math.round(p[2] * 90), Math.round(a * 5));
    return side > 1.9 && p[2] > -0.2 ? new THREE.Color(0xb7a486).multiplyScalar(shade) : new THREE.Color(0x4f3a2a).multiplyScalar(shade);
  };
  const r = (z: number, y: number, rx: number, ry: number, j: number, j2?: number, w?: number): Ring => ({ at: [0, y, z], rx, ry, j, j2, w });
  k.loft(
    [r(-0.64, 0, 0.006, 0.004, t2), r(-0.5, 0, 0.02, 0.011, t2), r(-0.36, 0, 0.028, 0.019, t1, t2, 0.4), r(-0.24, 0, 0.04, 0.034, t1, hips, 0.5), r(-0.12, 0, 0.06, 0.056, hips), r(0.02, 0, 0.068, 0.064, 0, hips, 0.4), r(0.14, 0, 0.06, 0.058, 0), r(0.23, 0.004, 0.05, 0.048, head, 0, 0.5), r(0.31, 0.012, 0.053, 0.045, head), r(0.37, 0.01, 0.043, 0.034, head), r(0.412, 0.004, 0.028, 0.021, head), r(0.43, 0.002, 0.012, 0.01, head)],
    fur,
    10,
    2,
  );
  for (const s of [-1, 1]) {
    k.ball(head, [s * 0.047, 0.038, 0.29], [0.011, 0.012, 0.007], 0x3a291d, 6);
    k.ball(head, [s * 0.027, 0.038, 0.368], [0.006, 0.0065, 0.006], 0x0d0a08, 6);
    k.rod(0, [s * 0.045, -0.03, 0.12], [s * 0.075, -0.075, 0.04], 0.018, 0.01, 0x3f2d20, 5);
    k.rod(hips, [s * 0.045, -0.02, -0.14], [s * 0.075, -0.04, -0.25], 0.02, 0.01, 0x3f2d20, 5);
  }
  k.ball(head, [0, 0.008, 0.43], [0.011, 0.007, 0.006], 0x15100d, 6);
  return k.m;
}

/** A collared kingfisher (Todiramphus chloris), 0.24 m from bill to tail, perched. Its spread wings are joints of their own, folded away (scale 0) while it sits. */
export function kingfisher(): Model {
  const BLUE = 0x1f95ab;
  const WHITE = 0xf3f2ea;
  const k = new Maker('kingfisher');
  const body = k.joint('body', 0, [0, 0.055, 0]);
  const head = k.joint('head', body, [0, 0.105, 0.018]);
  const wl = k.joint('wingL', body, [0.028, 0.088, 0.006]);
  const wr = k.joint('wingR', body, [-0.028, 0.088, 0.006]);
  k.loft([{ at: [0, 0.022, -0.03], rx: 0.013, ry: 0.012, j: body }, { at: [0, 0.042, -0.018], rx: 0.029, ry: 0.029, j: body }, { at: [0, 0.07, -0.002], rx: 0.037, ry: 0.036, j: body }, { at: [0, 0.095, 0.012], rx: 0.031, ry: 0.03, j: body, j2: head, w: 0.3 }, { at: [0, 0.112, 0.018], rx: 0.026, ry: 0.026, j: head, j2: body, w: 0.3 }], (_, a) => (Math.cos(a) > 0.2 ? BLUE : WHITE), 10, 2, [0, 0, -1]);
  // the head: blue crown, a black line through the eye, a white collar and throat
  k.ball(head, [0, 0.13, 0.022], [0.029, 0.026, 0.032], (p) => (p[1] < 0.121 ? WHITE : p[1] < 0.1335 ? 0x16201f : BLUE), 12);
  k.loft([{ at: [0, 0.128, 0.046], rx: 0.0095, ry: 0.0095, j: head }, { at: [0, 0.127, 0.075], rx: 0.0062, ry: 0.0068, j: head }, { at: [0, 0.126, 0.108], rx: 0.0008, ry: 0.0008, j: head }], (_, a) => (Math.cos(a) < -0.45 ? 0xb9a58c : 0x23272a), 8);
  for (const s of [-1, 1]) {
    k.ball(head, [s * 0.0262, 0.131, 0.036], [0.0035, 0.0042, 0.0042], 0x050505, 6);
    // the folded wing against its side
    k.loft([{ at: [s * 0.026, 0.1, 0.014], rx: 0.008, ry: 0.013, j: body }, { at: [s * 0.036, 0.075, -0.012], rx: 0.0065, ry: 0.024, j: body }, { at: [s * 0.022, 0.034, -0.046], rx: 0.004, ry: 0.011, j: body }], (p) => mix(0x1a7f9c, 0x176a8c, hash(Math.round(p[1] * 300), 2)), 6, 2, [0, 0.4, -1]);
    k.rod(0, [s * 0.009, 0, 0.004], [s * 0.01, 0.034, -0.002], 0.0022, 0.003, 0x5c5048, 4);
    const j = s > 0 ? wl : wr;
    const wing: V[] = [[s * 0.022, 0.088, 0.03], [s * 0.085, 0.09, 0.036], [s * 0.15, 0.088, 0.012], [s * 0.165, 0.086, -0.02], [s * 0.1, 0.086, -0.038], [s * 0.026, 0.086, -0.034]];
    k.sheet(j, s > 0 ? wing : [...wing].reverse(), (p) => (Math.abs(p[0]) > 0.12 ? 0x155a78 : 0x2aa3ba));
  }
  k.loft([{ at: [0, 0.034, -0.036], rx: 0.014, ry: 0.0035, j: body }, { at: [0, 0.012, -0.075], rx: 0.015, ry: 0.0026, j: body }, { at: [0, -0.006, -0.104], rx: 0.012, ry: 0.002, j: body }], 0x1a7f9c, 6);
  return k.m;
}

/** A grey heron (Ardea cinerea) standing 0.95 m tall. */
export function heron(): Model {
  const GREY = 0x98a3ab;
  const PALE = 0xe9ebe8;
  const DARK = 0x2b3238;
  const k = new Maker('heron');
  const body = k.joint('body', 0, [0, 0.52, -0.02]);
  const n1 = k.joint('neck1', body, [0, 0.6, 0.13]);
  const n2 = k.joint('neck2', n1, [0, 0.75, 0.2]);
  const head = k.joint('head', n2, [0, 0.9, 0.13]);
  k.loft([{ at: [0, 0.45, -0.33], rx: 0.012, ry: 0.012, j: body }, { at: [0, 0.49, -0.23], rx: 0.055, ry: 0.045, j: body }, { at: [0, 0.535, -0.1], rx: 0.09, ry: 0.082, j: body }, { at: [0, 0.57, 0.02], rx: 0.09, ry: 0.092, j: body }, { at: [0, 0.6, 0.11], rx: 0.056, ry: 0.062, j: body, j2: n1, w: 0.3 }, { at: [0, 0.64, 0.158], rx: 0.03, ry: 0.032, j: n1 }], (p, a) => {
    const side = a > Math.PI ? TAU - a : a;
    if (p[2] < -0.18 || (side > 1.1 && side < 1.7 && p[2] < 0.03)) return DARK;
    return side > 2.3 ? PALE : GREY;
  }, 10, 2);
  k.loft([{ at: [0, 0.61, 0.13], rx: 0.036, ry: 0.036, j: n1 }, { at: [0, 0.68, 0.19], rx: 0.026, ry: 0.026, j: n1 }, { at: [0, 0.755, 0.2], rx: 0.022, ry: 0.022, j: n1, j2: n2, w: 0.5 }, { at: [0, 0.83, 0.155], rx: 0.02, ry: 0.02, j: n2 }, { at: [0, 0.895, 0.13], rx: 0.02, ry: 0.021, j: n2, j2: head, w: 0.5 }], (_, a) => (Math.cos(a) > 0.93 ? 0x4b545b : PALE), 8, 2, [0, 0, 1]);
  k.ball(head, [0, 0.915, 0.15], [0.025, 0.025, 0.043], PALE, 9);
  k.loft([{ at: [0, 0.915, 0.182], rx: 0.013, ry: 0.013, j: head }, { at: [0, 0.905, 0.25], rx: 0.0085, ry: 0.0095, j: head }, { at: [0, 0.893, 0.325], rx: 0.001, ry: 0.001, j: head }], 0xcf9d3c, 6);
  for (const s of [-1, 1]) {
    k.loft([{ at: [s * 0.017, 0.929, 0.165], rx: 0.005, ry: 0.006, j: head }, { at: [s * 0.018, 0.934, 0.12], rx: 0.007, ry: 0.007, j: head }, { at: [s * 0.006, 0.915, 0.05], rx: 0.003, ry: 0.004, j: head }, { at: [s * 0.003, 0.885, -0.02], rx: 0.0008, ry: 0.001, j: head }], 0x15181b, 5);
    k.ball(head, [s * 0.0215, 0.92, 0.172], [0.004, 0.005, 0.005], 0xe2b93a, 6);
    const leg = k.joint(s > 0 ? 'legL' : 'legR', body, [s * 0.04, 0.48, -0.03]);
    k.rod(leg, [s * 0.04, 0.49, -0.03], [s * 0.04, 0.27, -0.045], 0.011, 0.0075, 0x9b8551, 5);
    k.ball(leg, [s * 0.04, 0.265, -0.045], [0.01, 0.012, 0.01], 0x86703f, 5);
    k.rod(leg, [s * 0.04, 0.265, -0.045], [s * 0.04, 0.012, -0.02], 0.0075, 0.007, 0x9b8551, 5);
    for (const a of [-0.55, 0, 0.55, Math.PI]) k.rod(leg, [s * 0.04, 0.01, -0.02], [s * 0.04 + Math.sin(a) * 0.075, 0.003, -0.02 + Math.cos(a) * (a > 3 ? 0.045 : 0.085)], 0.005, 0.002, 0x86703f, 4);
  }
  return k.m;
}

/** A banded archerfish (Toxotes jaculatrix), 0.2 m long. Its back is a straight line from the snout to the fin, so it can lie just under the surface. The jet of water is a joint: 1 m long along +z from the mouth, scaled to reach. */
export function archer(): Model {
  const k = new Maker('archer');
  const tail = k.joint('tail', 0, [0, -0.03, -0.045]);
  const jet = k.joint('jet', 0, [0, -0.004, 0.1]);
  const scale = (p: V, a: number): THREE.ColorRepresentation => {
    const up = Math.cos(a);
    // four or five black wedges, widest on the back
    const at = ((p[2] + 0.2) % 0.036) / 0.036;
    if (up > -0.25 && p[2] < 0.082 && Math.abs(at - 0.5) < 0.13 + 0.16 * Math.max(0, up)) return 0x14171a;
    return up > 0.75 ? 0xa39d74 : up < -0.6 ? 0xeef1ee : 0xc6ccc9;
  };
  const r = (z: number, rx: number, ry: number, j: number, drop = 0, j2?: number): Ring => ({ at: [0, -ry - drop, z], rx, ry, j, j2, w: j2 === undefined ? undefined : 0.5 });
  k.loft([r(-0.082, 0.004, 0.013, tail, 0.018), r(-0.062, 0.007, 0.018, tail, 0.012), r(-0.038, 0.013, 0.036, 0, 0.004, tail), r(-0.005, 0.0175, 0.047, 0), r(0.035, 0.0175, 0.04, 0), r(0.068, 0.0135, 0.024, 0), r(0.09, 0.008, 0.012, 0), r(0.102, 0.003, 0.004, 0)], scale, 12, 3);
  for (const s of [-1, 1]) {
    k.ball(0, [s * 0.0125, -0.014, 0.072], [0.004, 0.0068, 0.0068], 0xd8cf9b, 7);
    k.ball(0, [s * 0.0152, -0.014, 0.073], [0.0026, 0.0045, 0.0045], 0x0a0a0a, 6);
    const fin: V[] = [[s * 0.017, -0.045, 0.045], [s * 0.034, -0.058, 0.03], [s * 0.03, -0.066, 0.018], [s * 0.016, -0.055, 0.035]];
    k.sheet(0, fin, 0xb9bda9);
  }
  k.sheet(0, [[0, -0.003, 0.0], [0, 0.026, -0.022], [0, 0.012, -0.05], [0, -0.006, -0.062]], 0x3c4042);
  k.sheet(0, [[0, -0.09, 0.0], [0, -0.115, -0.03], [0, -0.09, -0.055], [0, -0.062, -0.055]], 0x3c4042);
  k.sheet(tail, [[0, -0.02, -0.08], [0, 0.0, -0.118], [0, -0.031, -0.108], [0, -0.062, -0.118], [0, -0.042, -0.08]], 0xb9b48d);
  k.loft([{ at: [0, -0.004, 0.1], rx: 0.0022, ry: 0.0022, j: jet }, { at: [0, -0.004, 0.85], rx: 0.0035, ry: 0.0035, j: jet }, { at: [0, -0.004, 1.1], rx: 0.006, ry: 0.006, j: jet }], 0xeaf6fa, 5);
  return k.m;
}

/** A small fly with its wings half open, 1.4 cm long. */
export function fly(): Model {
  const k = new Maker('fly');
  k.ball(0, [0, 0.005, -0.002], [0.0032, 0.003, 0.006], 0x1f2a24, 6);
  k.ball(0, [0, 0.0055, 0.0055], [0.003, 0.0026, 0.0024], 0x7a2f25, 5);
  for (const s of [-1, 1]) k.sheet(0, [[s * 0.001, 0.008, 0.002], [s * 0.009, 0.01, -0.006], [s * 0.005, 0.0095, -0.012]], 0xc9d6d6);
  return k.m;
}

/** A mangrove pit viper (Trimeresurus purpureomaculatus), coiled on a branch about 20 cm across: purplish brown, like the bark. */
export function viper(): Model {
  const k = new Maker('viper');
  const head = k.joint('head', 0, [0.02, 0.075, 0.05]);
  const rings: Ring[] = [];
  const N = 46;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const a = u * TAU * 2.55;
    const rad = lerp(0.098, 0.042, u);
    const thick = 0.0155 * Math.min(1, 0.25 + u * 5) * (1 - 0.25 * u);
    rings.push({ at: [Math.sin(a) * rad, 0.014 + Math.pow(u, 1.2) * 0.056, Math.cos(a) * rad], rx: thick, ry: thick, j: 0 });
  }
  const skin = (_: V, a: number, u: number): THREE.Color => {
    const side = a > Math.PI ? TAU - a : a;
    if (side > 2) return new THREE.Color(0x8d8a6c);
    return Math.sin(u * 150) > 0.35 ? new THREE.Color(0x3c2f33) : mix(0x6a5a59, 0x7d6f66, hash(Math.round(u * 90), Math.round(a * 3)));
  };
  k.loft(rings, skin, 7);
  const e = rings[N].at;
  k.loft([{ at: [e[0], e[1], e[2]], rx: 0.0115, ry: 0.0115, j: 0, j2: head, w: 0.5 }, { at: [0.022, 0.082, 0.052], rx: 0.009, ry: 0.009, j: head }, { at: [0.03, 0.086, 0.075], rx: 0.0185, ry: 0.011, j: head }, { at: [0.037, 0.085, 0.094], rx: 0.0155, ry: 0.01, j: head }, { at: [0.043, 0.082, 0.112], rx: 0.008, ry: 0.0065, j: head }], (_, a) => (Math.cos(a) < -0.3 ? 0x9b9779 : 0x5a4a4c), 8, 2);
  k.ball(head, [0.052, 0.088, 0.09], [0.0028, 0.0032, 0.0034], 0xc9b063, 5);
  k.ball(head, [0.022, 0.088, 0.099], [0.0028, 0.0032, 0.0034], 0xc9b063, 5);
  return k.m;
}

/** A mangrove horseshoe crab (Carcinoscorpius rotundicauda): a smooth round shield 13 cm wide, a hinged rear part and a long tail spine. */
export function horseshoe(): Model {
  const k = new Maker('horseshoe');
  const rear = k.joint('rear', 0, [0, 0.03, -0.025]);
  const spine = k.joint('spine', rear, [0, 0.018, -0.085]);
  const shell = (p: V): THREE.Color => mix(0x4d4426, 0x7a6a3c, 0.5 + 0.5 * Math.sin(p[2] * 60) * Math.cos(p[0] * 40));
  k.loft([{ at: [0, 0.004, -0.04], rx: 0.052, ry: 0.022, j: 0 }, { at: [0, 0.004, -0.015], rx: 0.066, ry: 0.039, j: 0 }, { at: [0, 0.004, 0.015], rx: 0.065, ry: 0.041, j: 0 }, { at: [0, 0.004, 0.045], rx: 0.047, ry: 0.031, j: 0 }, { at: [0, 0.004, 0.062], rx: 0.02, ry: 0.012, j: 0 }], shell, 14, 2);
  k.loft([{ at: [0, 0.008, -0.03], rx: 0.044, ry: 0.024, j: rear }, { at: [0, 0.008, -0.06], rx: 0.035, ry: 0.018, j: rear }, { at: [0, 0.01, -0.09], rx: 0.013, ry: 0.009, j: rear }], shell, 10);
  k.rod(spine, [0, 0.015, -0.085], [0, 0.008, -0.225], 0.0045, 0.0012, 0x4a4024, 6);
  for (const s of [-1, 1]) k.ball(0, [s * 0.04, 0.032, 0.012], [0.004, 0.003, 0.006], 0x17130c, 6);
  return k.m;
}

/* ------------------------------ the herd ------------------------------ */

export interface Animal {
  kind: string;
  root: THREE.Bone;
  j: Record<string, THREE.Bone>;
  /** where a joint sits at rest, in its parent */
  rest: Record<string, V>;
  shown: boolean;
}

/** Every animal in one skinned mesh. Move an animal's joints, then call `pose(animal)`; `hide(animal)` takes it off the picture. */
export class Herd {
  readonly mesh: THREE.SkinnedMesh;
  readonly animals: Animal[] = [];
  /** each animal's part of the list of triangles, and whether it is left out at low quality */
  private readonly spans: { from: number; count: number; extra: boolean }[] = [];
  /** the whole list of triangles; the mesh is given the parts of it that are to be drawn */
  private readonly all: Uint32Array;
  private low = false;
  private drawn = '';
  private readonly box = new THREE.Box3();

  /** `extra` marks animals that are left out at low quality */
  constructor(list: { model: Model; count: number; extra?: boolean }[], material: THREE.Material) {
    const pos: number[] = [];
    const nor: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const si: number[] = [];
    const sw: number[] = [];
    const bones: THREE.Bone[] = [];
    const inverse: THREE.Matrix4[] = [];
    for (const { model: m, count, extra } of list) {
      for (let n = 0; n < count; n++) {
        const first = bones.length;
        const v0 = pos.length / 3;
        for (const x of m.pos) pos.push(x);
        for (const x of m.nor) nor.push(x);
        for (const x of m.col) col.push(x);
        for (const x of m.sw) sw.push(x);
        for (let i = 0; i < m.si.length; i += 4) si.push(m.si[i] + first, m.si[i + 1] + first, first, first);
        this.spans.push({ from: idx.length, count: m.idx.length, extra: !!extra });
        for (const x of m.idx) idx.push(x + v0);
        const animal: Animal = { kind: m.name, root: null as unknown as THREE.Bone, j: {}, rest: {}, shown: true };
        m.joints.forEach((jt, i) => {
          const b = new THREE.Bone();
          const p = jt.parent < 0 ? [0, 0, 0] : m.joints[jt.parent].at;
          b.position.set(jt.at[0] - p[0], jt.at[1] - p[1], jt.at[2] - p[2]);
          animal.rest[jt.name] = [b.position.x, b.position.y, b.position.z];
          if (jt.parent >= 0) bones[first + jt.parent].add(b);
          if (!i) animal.root = b;
          animal.j[jt.name] = b;
          bones.push(b);
          inverse.push(new THREE.Matrix4().makeTranslation(-jt.at[0], -jt.at[1], -jt.at[2]));
        });
        this.animals.push(animal);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    g.setIndex(idx);
    this.all = Uint32Array.from(idx);
    this.mesh = new THREE.SkinnedMesh(g, material);
    this.mesh.name = 'mangrove-animals';
    this.mesh.bind(new THREE.Skeleton(bones, inverse), new THREE.Matrix4());
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = true;
    for (const a of this.animals) this.pose(a);
  }
  of(kind: string): Animal[] {
    return this.animals.filter((a) => a.kind === kind);
  }
  pose(a: Animal): void {
    a.shown = true;
    a.root.updateMatrixWorld(true);
  }
  hide(a: Animal): void {
    if (!a.shown) return;
    a.root.scale.setScalar(0);
    a.root.updateMatrixWorld(true);
    a.shown = false;
  }
  setLow(low: boolean): void {
    this.low = low;
  }
  /** Draw only the animals that are out and near enough to `at` to be made out: `reach` gives the metres for each kind. */
  pick(at: { x: number; z: number }, reach: Record<string, number>): void {
    const on = this.animals.map((a, i) => a.shown && !(this.low && this.spans[i].extra) && Math.hypot(a.root.position.x - at.x, a.root.position.z - at.z) < (reach[a.kind] ?? 30));
    // the mesh is as large as the space its animals stand in, with a metre and a half to spare for the animals themselves
    this.box.makeEmpty();
    on.forEach((yes, i) => yes && this.box.expandByPoint(this.animals[i].root.position));
    this.mesh.visible = !this.box.isEmpty();
    this.mesh.frustumCulled = true;
    this.mesh.boundingSphere = this.box.getBoundingSphere(this.mesh.boundingSphere ?? new THREE.Sphere());
    this.mesh.boundingSphere.radius += 1.5;
    const key = on.map(Number).join('');
    if (key === this.drawn) return;
    this.drawn = key;
    const index = this.mesh.geometry.index!;
    let n = 0;
    on.forEach((yes, i) => {
      if (!yes) return;
      const { from, count } = this.spans[i];
      (index.array as Uint16Array | Uint32Array).set(this.all.subarray(from, from + count), n);
      n += count;
    });
    index.needsUpdate = true;
    this.mesh.geometry.setDrawRange(0, n);
  }
  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.skeleton.dispose();
  }
}
