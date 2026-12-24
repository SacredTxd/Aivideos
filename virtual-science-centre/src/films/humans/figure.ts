// The people of the film, and the apes. One builder makes them all from a table of measurements (kinds.ts), so that a body can
// stand anywhere between an ape and ourselves. A body is one skin of soft forms over a set of loose bones that are put in place
// again for every moment of the film; the legs are worked out from where the feet stand, so that no foot slides, and a hand
// can be told where to be. A figure looks along +z, its left side is +x, and it stands on y = 0. Sizes are in metres.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, lerp, smooth, TAU } from '../../core/math';
import { makeNoise } from '../../world/campus/base/kit';
import { blob, hairs, mirrored, type Form, type P3 } from '../kit/blob';

export interface Kind {
  /** thigh, shin, height of the ankle, length of the foot */
  thigh: number;
  shin: number;
  ankle: number;
  foot: number;
  /** from the hips to the base of the neck, and the neck */
  torso: number;
  neck: number;
  upper: number;
  fore: number;
  hand: number;
  /** half widths: shoulder joints, hip joints, ribs, waist; and half the depth of the ribs and the waist */
  shoulder: number;
  hip: number;
  ribs: number;
  waist: number;
  deep: number;
  belly: number;
  /** thickness of the limbs: 1 for a slim person of today */
  bulk: number;
  /** how far the knees stay bent and the back leans when it stands, 0..1 */
  stoop: number;
  /** the size of the face, and the half width, height and length of the braincase; how high its middle is above the base of the skull, and how far behind */
  face: number;
  brain: P3;
  crown: number;
  back: number;
  /** 0..1 each: the ridge above the eyes, the jaws pushed forward, the outer nose, the chin, the weight of the jaw */
  brow: number;
  snout: number;
  nose: number;
  chin: number;
  jaw: number;
  /** how far the big toe stands off to the side, 0..1 */
  grip: number;
  /** hair on the body 0..1, and hair on the head: how long, in metres */
  hairy: number;
  locks: number;
  skin: number;
  bare: number;
  hair: number;
  cloth?: Cloth;
  /** 0..1 each, for the people seen from near: fuller cheeks, and the corners of the mouth turned up */
  cheek?: number;
  smile?: number;
}
export type Cloth = { kind: 'wrap' | 'tunic' | 'today'; top: number; low?: number };

/** a kind that stands between two others */
export function between(a: Kind, b: Kind, k: number): Kind {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(a) as (keyof Kind)[]) {
    const [x, y] = [a[key], b[key]];
    if (key === 'skin' || key === 'bare' || key === 'hair') out[key] = new THREE.Color(x as number).lerp(new THREE.Color(y as number), k).getHex();
    else if (Array.isArray(x)) out[key] = x.map((v, i) => lerp(v, (y as number[])[i], k));
    else if (typeof x === 'number') out[key] = lerp(x, y as number, k);
  }
  const cloth = (k < 0.5 ? a : b).cloth;
  if (cloth) out.cloth = cloth;
  return out as unknown as Kind;
}

/* ---- the bones ---- */
const PELVIS = 0, BELLY = 1, CHEST = 2, NECK = 3, HEAD = 4, JAW = 5, ARM = 6, FORE = 7, HAND = 8, THIGH = 12, SHIN = 13, FOOT = 14, TOES = 15;
const LID = 20;
const BONES = 22;
/** the partner of a bone on the other side */
const partner = (b: number): number => (b >= 6 && b < 9 ? b + 3 : b >= 12 && b < 16 ? b + 4 : b);
/** how far the arms hang out in the rest position */
const OUT = 0.42;

/** what a form is made of, for the painter */
const enum Tag { body, face, lip, palm, sole, hair, cloth, ear, shoe }

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const noise = makeNoise(23);

export interface Joints {
  hipY: number;
  rest: THREE.Vector3[];
  height: number;
  leg: number;
}
const eye = (k: Kind, o: THREE.Vector3, s: number): THREE.Vector3 => V(o.x + s * 0.031 * k.face, o.y + 0.052 * k.face, o.z + (0.0715 + 0.004 * k.brow) * k.face);
export function joints(k: Kind): Joints {
  const hipY = k.thigh + k.shin + k.ankle;
  const top = hipY + k.torso;
  const rest = Array.from({ length: BONES }, () => V());
  rest[PELVIS].set(0, hipY, 0);
  rest[BELLY].set(0, hipY + k.torso * 0.24, 0);
  rest[CHEST].set(0, hipY + k.torso * 0.5, -0.005);
  rest[NECK].set(0, top, -0.012);
  rest[HEAD].set(0, top + k.neck, 0.004);
  rest[JAW].copy(rest[HEAD]).add(V(0, 0.012 * k.face, 0.012 * k.face));
  for (const [s, o] of [[1, 0], [-1, 3]] as const) {
    const a = V(s * k.shoulder, hipY + k.torso * 0.87, -0.012);
    const d = V(s * Math.sin(OUT), -Math.cos(OUT), 0);
    rest[ARM + o].copy(a);
    rest[FORE + o].copy(a).addScaledVector(d, k.upper);
    rest[HAND + o].copy(a).addScaledVector(d, k.upper + k.fore);
  }
  for (const [s, o] of [[1, 0], [-1, 4]] as const) {
    rest[THIGH + o].set(s * k.hip, hipY, 0);
    rest[SHIN + o].set(s * k.hip, hipY - k.thigh, 0);
    rest[FOOT + o].set(s * k.hip, k.ankle, 0);
    rest[TOES + o].set(s * k.hip, 0.016, k.foot * 0.44);
  }
  for (const s of [0, 1]) rest[LID + s].copy(eye(k, rest[HEAD], s ? -1 : 1));
  const height = top + k.neck + k.crown + k.brain[1];
  return { hipY, rest, height, leg: k.thigh + k.shin };
}

/* ---- the forms ---- */
function bodyForms(k: Kind, j: Joints): Form[] {
  const { rest } = j;
  const T = k.torso;
  const b = k.bulk;
  const y = j.hipY;
  const half: Form[] = [];
  const [S, E, W] = [rest[ARM], rest[FORE], rest[HAND]];
  const on = (p: THREE.Vector3, q: THREE.Vector3, t: number, dz = 0, dx = 0): P3 => [lerp(p.x, q.x, t) + dx, lerp(p.y, q.y, t), lerp(p.z, q.z, t) + dz];
  const [H, K, A] = [rest[THIGH], rest[SHIN], rest[FOOT]];
  half.push(
    { a: on(S, E, 0.04), r: 0.055 * b, bone: ARM, soft: 0.05 },
    { a: on(S, E, 0.05), b: on(S, E, 0.96), r: 0.045 * b, r2: 0.035 * b, bone: ARM, soft: 0.045 },
    { a: on(S, E, 0.52, 0.012), size: [0.036 * b, 0.075, 0.038 * b], r: 0, turn: [0, 0, OUT], bone: ARM, soft: 0.03 },
    { a: on(E, W, 0), b: on(E, W, 0.98), r: 0.036 * b, r2: 0.022 * b, bone: FORE, soft: 0.02 },
    { a: on(E, W, 0.26, 0.004), size: [0.036 * b, 0.07, 0.036 * b], r: 0, turn: [0, 0, OUT], bone: FORE, soft: 0.03 },
    // the muscles between the neck and the shoulder
    { a: [0.022, y + T * 1.06, -0.022], b: [k.shoulder * 0.85, y + T * 0.9, -0.016], r: 0.026 * b, r2: 0.04 * b, bone: CHEST, soft: 0.06 },
    { a: [k.shoulder * 0.5, y + T * 0.72, k.deep * 0.62], size: [k.ribs * 0.56, T * 0.12, 0.034 * b], r: 0, bone: CHEST, soft: 0.05 },
    { a: [k.hip * 0.72, y - 0.02, -0.05 * b], r: 0.078 * b, bone: PELVIS, soft: 0.06 },
    { a: on(H, K, 0.02), b: on(H, K, 0.98), r: 0.077 * b, r2: 0.047 * b, bone: THIGH, soft: 0.05 },
    { a: on(H, K, 0.4, 0.02), size: [0.066 * b, 0.13, 0.062 * b], r: 0, bone: THIGH, soft: 0.04 },
    { a: on(K, A, 0, 0.004), b: on(K, A, 1), r: 0.044 * b, r2: 0.027 * b, bone: SHIN, soft: 0.025 },
    { a: on(K, A, 0.27, -0.022), size: [0.042 * b, 0.1 * (k.shin / 0.4), 0.04 * b], r: 0, bone: SHIN, soft: 0.035 },
  );
  return [
    { a: [0, y + 0.035, -0.005], size: [k.hip + 0.058 * b, 0.088, 0.082 * b], r: 0, bone: PELVIS, soft: 0.05 },
    { a: [0, y + T * 0.34, 0.008 + (k.belly - k.deep) * 0.3], size: [k.waist, T * 0.29, k.belly], r: 0, bone: BELLY, soft: 0.07 },
    { a: [0, y + T * 0.63, -0.006], size: [k.ribs, T * 0.33, k.deep], r: 0, bone: CHEST, soft: 0.07 },
    { a: [-k.shoulder * 0.86, y + T * 0.86, -0.016], b: [k.shoulder * 0.86, y + T * 0.86, -0.016], r: 0.046 * b, bone: CHEST, soft: 0.06 },
    { a: [0, y + T * 0.9, -0.018], b: [0, j.rest[HEAD].y, 0.0], r: 0.05 * b, r2: 0.045 * (0.5 + 0.5 * b), bone: NECK, soft: 0.045 },
    ...half,
    ...mirrored(half, partner),
  ];
}

function headForms(k: Kind, j: Joints): Form[] {
  const o = j.rest[HEAD];
  const f = k.face;
  // places in the face, in metres of a face of today: x to its left, y up from the base of the skull, z forward
  const push = 0.04 * k.snout;
  const at = (x: number, y: number, z: number): P3 => [o.x + x * f, o.y + y * f, o.z + z * f];
  const half: Form[] = [
    // the arch over the eye, and the cheekbone
    { a: at(0.008, 0.073 + 0.002 * k.brow, 0.084 + 0.012 * k.brow), b: at(0.044, 0.07, 0.064 + 0.008 * k.brow), r: (0.007 + 0.008 * k.brow) * f, r2: (0.006 + 0.006 * k.brow) * f, bone: HEAD, soft: 0.018, tag: Tag.face },
    { a: at(0.044, 0.032, 0.054 + push * 0.25), size: [0.02 * f, 0.016 * f, 0.026 * f], r: 0, bone: HEAD, soft: 0.03, tag: Tag.face },
    ...(k.cheek ? [{ a: at(0.0315, 0.009, 0.047), size: [0.0205 * f, 0.0265 * f, 0.0225 * f] as P3, r: 0, bone: HEAD, soft: 0.03, tag: Tag.face }] : []),
    // the branch of the lower jaw
    { a: at(0.05 + 0.004 * k.jaw, 0.022, 0.006), b: at(0.043 + 0.006 * k.jaw, -0.02, 0.022), r: (0.014 + 0.006 * k.jaw) * f, bone: HEAD, soft: 0.03, tag: Tag.face },
    { a: at(0.043 + 0.006 * k.jaw, -0.02, 0.022), b: at(0.008, -0.034, 0.076 + push), r: (0.015 + 0.006 * k.jaw) * f, r2: 0.014 * f, bone: JAW, soft: 0.024, tag: Tag.face },
  ];
  const nose = 0.15 + 0.85 * k.nose;
  const up = 0.0042 * (k.smile ?? 0);
  const parts: Form[] = [
    { a: [o.x, o.y + k.crown, o.z - k.back], size: k.brain, r: 0, bone: HEAD, soft: 0.03, tag: Tag.face },
    { a: at(0, 0.032, 0.036), size: [0.056 * f, 0.062 * f, 0.05 * f], r: 0, bone: HEAD, soft: 0.05, tag: Tag.face },
    // the upper jaw, further forward in an ape
    { a: at(0, 0.006, 0.058 + push * 0.9), size: [(0.033 + 0.008 * k.snout) * f, (0.026 + 0.01 * k.snout) * f, (0.032 + 0.02 * k.snout) * f], r: 0, bone: HEAD, soft: 0.03, tag: Tag.face },
    { a: at(0, -0.024, 0.056 + push * 0.8), size: [0.03 * f, 0.02 * f, (0.032 + 0.018 * k.snout) * f], r: 0, bone: JAW, soft: 0.03, tag: Tag.face },
    { a: at(0, -0.038, 0.076 + push * 0.4), r: (0.006 + 0.009 * k.chin) * f, bone: JAW, soft: 0.024, tag: Tag.face },
    // the nose: its bridge, its tip and its wings
    { a: at(0, 0.062, 0.082), b: at(0, 0.027, 0.09 + 0.016 * nose + push * 0.75), r: 0.007 * f, r2: (0.007 + 0.005 * nose) * f, bone: HEAD, soft: 0.016, tag: Tag.face },
    { a: at(0.0095, 0.023, 0.087 + 0.006 * nose + push * 0.8), r: 0.0085 * f, bone: HEAD, soft: 0.01, tag: Tag.face },
    { a: at(-0.0095, 0.023, 0.087 + 0.006 * nose + push * 0.8), r: 0.0085 * f, bone: HEAD, soft: 0.01, tag: Tag.face },
    // lips
    ...(up
      ? [1, -1].flatMap((s): Form[] => [
          { a: at(0, -0.004, 0.0845 + push * 1.18), b: at(s * 0.019, -0.0045 + up * 0.8, 0.0765 + push * 1.18), r: 0.0056 * f, r2: 0.003 * f, bone: HEAD, soft: 0.011, tag: Tag.lip },
          { a: at(0, -0.0145, 0.0825 + push * 1.16), b: at(s * 0.017, -0.0135 + up * 0.8, 0.0745 + push * 1.16), r: 0.006 * f, r2: 0.003 * f, bone: JAW, soft: 0.011, tag: Tag.lip },
        ])
      : [
          { a: at(-0.017, -0.004, 0.083 + push * 1.18), b: at(0.017, -0.004, 0.083 + push * 1.18), r: 0.0058 * f, bone: HEAD, soft: 0.012, tag: Tag.lip } as Form,
          { a: at(-0.015, -0.0145, 0.081 + push * 1.16), b: at(0.015, -0.0145, 0.081 + push * 1.16), r: 0.006 * f, bone: JAW, soft: 0.012, tag: Tag.lip } as Form,
        ]),
    ...half,
    ...mirrored(half, partner),
  ];
  const cuts: Form[] = [];
  for (const s of [1, -1]) {
    parts.push({ a: [o.x + s * (k.brain[0] * 0.86 + 0.012 * f), o.y + 0.036 * f, o.z - 0.004 * f], size: [0.007 * f, (0.027 + 0.008 * (1 - k.nose)) * f, 0.018 * f], r: 0, turn: [0.15, s * -0.45, 0], bone: HEAD, soft: 0.01, tag: Tag.ear });
    cuts.push({ a: at(s * 0.031, 0.052, 0.09 + 0.004 * k.brow), size: [0.0165 * f, 0.0095 * f, 0.016 * f], r: 0, cut: true, soft: 0.012 });
    cuts.push({ a: at(s * 0.006, 0.018, 0.092 + 0.008 * nose + push * 0.85), r: 0.0032 * f, cut: true, soft: 0.004 });
  }
  // the line of the mouth goes round the front of the jaws: an ape's is long
  for (const s of [1, -1]) cuts.push({ a: at(0, -0.0095, 0.0915 + push * 1.3), b: at(s * (0.021 + 0.017 * k.snout), -0.0105 + up * 1.15, 0.0885 + push * 1.05 - 0.02 * k.snout), r: 0.0026 * f, cut: true, soft: 0.007 });
  return [...parts, ...cuts];
}

/** how the fingers are held: 0 straight, 1 a fist; and 1 spread wide */
export interface Grip {
  curl?: number;
  spread?: number;
}
function handForms(k: Kind, j: Joints, g: Grip = {}): Form[] {
  // fingers hang along the arm; the palm faces the thigh
  const W = j.rest[HAND];
  const d = V(Math.sin(OUT), -Math.cos(OUT), 0);
  const n = V(-Math.cos(OUT), -Math.sin(OUT), 0);
  const h = k.hand / 0.18;
  const b = 0.75 + 0.25 * k.bulk;
  const curl = g.curl ?? 0.17;
  const spread = g.spread ?? 0;
  const at = (down: number, front: number, into: number): P3 => [W.x + (d.x * down + n.x * into) * h, W.y + (d.y * down + n.y * into) * h, W.z + front * h];
  const out: Form[] = [
    { a: at(-0.02, 0, 0), b: at(0.02, 0, 0), r: 0.022 * b * h, r2: 0.021 * b * h, bone: HAND, soft: 0.01, tag: Tag.palm },
    { a: at(0.052, 0.002, 0), size: [0.016 * b * h, 0.05 * h, 0.036 * b * h], r: 0, turn: [0, 0, OUT], bone: HAND, soft: 0.02, tag: Tag.palm },
  ];
  const long = 1 + 0.12 * k.grip;
  [[0.027, 0.073, 0.24], [0.009, 0.082, 0.05], [-0.01, 0.077, -0.13], [-0.027, 0.061, -0.36]].forEach(([front, l, fan]) => {
    let [x, y, z] = [0.088, front, 0];
    let bend = 0;
    const side = fan * (0.12 + spread);
    [0.46, 0.3, 0.24].forEach((part, i) => {
      bend += curl * [1.15, 1.7, 1.0][i];
      const step = l * long * part;
      const [x2, y2, z2] = [x + Math.cos(bend) * Math.cos(side) * step, y + Math.sin(side) * step, z + Math.sin(bend) * step];
      const r = [0.009, 0.0083, 0.0074, 0.0062];
      out.push({ a: at(x, y, z), b: at(x2, y2, z2), r: r[i] * b * h, r2: r[i + 1] * b * h, bone: HAND, soft: i ? 0.0025 : 0.006, tag: Tag.palm });
      [x, y, z] = [x2, y2, z2];
    });
  });
  const t = 1 - 0.3 * k.grip;
  // the thumb lies beside the palm, stands off when the hand is spread, and closes over it when it grips
  const away = 0.55 + 0.5 * spread;
  const over = Math.min(1, curl * 1.3);
  const k1 = [0.022 + Math.cos(away) * 0.042, 0.024 + Math.sin(away) * 0.036, 0.01 + 0.02 * over];
  const k2 = [k1[0] + Math.cos(away * (1 - 0.7 * over)) * 0.036 * t, k1[1] + Math.sin(away * (1 - 1.5 * over)) * 0.03 * t, k1[2] + 0.006 + 0.016 * over];
  out.push(
    { a: at(0.018, 0.022, 0.005), b: at(k1[0], k1[1], k1[2]), r: 0.0135 * b * h, r2: 0.0105 * b * h, bone: HAND, soft: 0.012, tag: Tag.palm },
    { a: at(k1[0], k1[1], k1[2]), b: at(k2[0], k2[1], k2[2]), r: 0.01 * b * h, r2: 0.0075 * b * h, bone: HAND, soft: 0.004, tag: Tag.palm },
  );
  return out;
}

/** the shoe of a person of today */
function shoeForms(k: Kind, j: Joints): Form[] {
  const L = k.foot;
  const x = j.rest[FOOT].x;
  return [
    { a: [x, k.ankle * 0.8, 0], b: [x, 0.036, -L * 0.1], r: 0.036, r2: 0.035, bone: FOOT, soft: 0.03, tag: Tag.shoe },
    { a: [x, k.ankle * 0.7, 0.01], b: [x, 0.034, L * 0.42], r: 0.036, r2: 0.032, bone: FOOT, soft: 0.04, tag: Tag.shoe },
    { a: [x - 0.004, 0.03, L * 0.52], size: [L * 0.18, 0.03, L * 0.17], r: 0, bone: TOES, soft: 0.04, tag: Tag.shoe },
    { a: [x, 0.012, -L * 0.1], b: [x, 0.012, L * 0.5], r: L * 0.15, r2: L * 0.17, bone: FOOT, soft: 0.01, tag: Tag.shoe },
    { a: [x, -0.05, L * 0.2], size: [0.2, 0.052, 0.4], r: 0, cut: true, soft: 0.004 },
  ];
}
function footForms(k: Kind, j: Joints): Form[] {
  const A = j.rest[FOOT];
  const L = k.foot;
  const b = 0.8 + 0.2 * k.bulk;
  const at = (x: number, y: number, z: number): P3 => [A.x + x, y, z];
  const wide = L * 0.17;
  const out: Form[] = [
    { a: at(0, k.ankle, 0), b: at(0, 0.034, -L * 0.1), r: 0.027 * b, r2: 0.03 * b, bone: FOOT, soft: 0.02, tag: Tag.sole },
    { a: at(0, k.ankle - 0.008, 0.008), b: at(-0.003, 0.03, L * 0.32), r: 0.029 * b, r2: 0.021 * b, bone: FOOT, soft: 0.03, tag: Tag.sole },
    { a: at(0, 0.02, L * 0.36), size: [wide, 0.018, L * 0.15], r: 0, bone: FOOT, soft: 0.03, tag: Tag.sole },
  ];
  // the big toe is on the inner side, towards the other foot
  const side = lerp(0.12, 0.98, k.grip);
  const root = lerp(L * 0.44, L * 0.24, k.grip);
  const long = L * lerp(0.23, 0.26, k.grip);
  out.push({ a: at(-wide * 0.66, 0.017, root), b: at(-wide * 0.66 - Math.sin(side) * long, 0.0135, root + Math.cos(side) * long), r: 0.0145 * b, r2: 0.0125 * b, bone: k.grip > 0.5 ? FOOT : TOES, soft: 0.012, tag: Tag.sole });
  for (let i = 0; i < 4; i++) {
    const x = wide * (-0.2 + 0.31 * i);
    const l = L * (0.21 - 0.025 * i) * (1 + 0.35 * k.grip);
    out.push({ a: at(x, 0.016, L * (0.45 - 0.018 * i)), b: at(x * 1.12, 0.0095, L * (0.45 - 0.018 * i) + l), r: 0.0105 * b, r2: 0.0085 * b, bone: TOES, soft: 0.008, tag: Tag.sole });
  }
  return out;
}

/** a cloth that lies a finger's breadth over some of the forms */
const over = (forms: Form[], by: number, soft?: number): Form[] => forms.map((f) => ({ ...f, r: f.r ? f.r + by : 0, r2: f.r2 === undefined ? undefined : f.r2 + by, size: f.size && (f.size.map((v) => v + by) as P3), soft: soft ?? f.soft, tag: Tag.cloth }));

export interface Model {
  kind: Kind;
  j: Joints;
  skin: THREE.BufferGeometry;
  hair: THREE.BufferGeometry | null;
}

/** Make the body of a kind once; `figure` then puts as many of them on the stage as are needed. `fine`: 1 for close views, 0.5 for a crowd. */
export function model(k: Kind, fine = 1, o: { seed?: number; left?: Grip; right?: Grip } = {}): Model {
  const seed = o.seed ?? 1;
  const j = joints(k);
  const skinC = new THREE.Color(k.skin);
  const bareC = new THREE.Color(k.bare);
  const hairC = new THREE.Color(k.hair);
  const lipC = new THREE.Color(k.bare).multiply(new THREE.Color(0.86, 0.68, 0.66));
  const headAt = j.rest[HEAD];
  const furry = (tag: number): number => (tag === Tag.body ? k.hairy : 0);
  const paint = (p: THREE.Vector3, n: THREE.Vector3, tag: number, c: THREE.Color): void => {
    const w = noise(p.x * 9 + 4, p.y * 9 + p.z * 7, 2) - 0.5;
    const [x, y, z] = [(p.x - headAt.x) / k.face, (p.y - headAt.y) / k.face, (p.z - headAt.z) / k.face];
    if (tag === Tag.shoe) c.setHex(p.y < 0.016 ? 0xd8d4c8 : 0x4a4f58);
    else if (tag === Tag.palm) c.copy(skinC).lerp(bareC, 0.45);
    else if (tag === Tag.sole) c.copy(skinC).lerp(bareC, 0.3);
    else if (tag === Tag.face || tag === Tag.ear || tag === Tag.lip) {
      // in an ape the face is bare and the rest of the head is covered
      const face = smooth(0.025, 0.05, z) * (1 - smooth(0.074, 0.09, y)) * (1 - smooth(0.05, 0.066, Math.abs(x)));
      c.copy(hairC).lerp(skinC, Math.max(1 - k.hairy, 0.15)).lerp(bareC, tag === Tag.ear ? 0.6 : face);
      // a little warmer round the eyes and the nose
      if (tag !== Tag.ear) c.lerp(lipC, (1 - smooth(0.55, 1.05, Math.hypot(x / 0.027, (y + 0.0095) / 0.0115))) * smooth(0.06, 0.075, z));
      // eyebrows, for those who have no ridge of bone there
      if (k.brow < 0.5 && k.hairy < 0.3) c.lerp(hairC, 0.72 * Math.exp(-(((y - 0.0755 + 0.12 * Math.max(0, Math.abs(x) - 0.034)) / 0.0042) ** 2)) * smooth(0.009, 0.016, Math.abs(x)) * (1 - smooth(0.043, 0.051, Math.abs(x))) * smooth(0.045, 0.06, z));
      c.multiplyScalar(1 - 0.2 * Math.exp(-(((Math.abs(x) - 0.031) / 0.014) ** 2) - ((y - 0.052) / 0.012) ** 2) * smooth(0.05, 0.07, z));
    } else c.copy(skinC).lerp(hairC, furry(tag) * 0.9);
    c.multiplyScalar(1 + w * 0.22 - 0.12 * smooth(0.2, 1, -n.y));
  };
  const cell = 0.0145 / Math.max(0.35, fine);
  const body = bodyForms(k, j);
  const parts: THREE.BufferGeometry[] = [blob(body, cell, paint, 0.02)];
  const headCell = (fine < 0.6 ? 0.012 : 0.0056 / Math.min(1.25, Math.max(1, fine))) * Math.min(1, k.face + 0.1);
  const head = blob(headForms(k, j), headCell, paint, 0.007);
  parts.push(head);
  if (fine >= 0.6) {
    const ff = k.cloth?.kind === 'today' ? shoeForms(k, j) : footForms(k, j);
    for (const f of [handForms(k, j, o.left), mirrored(handForms(k, j, o.right), partner), ff, mirrored(ff, partner)]) parts.push(blob(f, 0.0046, paint, 0.006));
  } else {
    // in a crowd a hand is a mitten
    const hf = handForms(k, j).filter((_f, i) => i < 2 || (i - 2) % 3 !== 2);
    const ff = k.cloth?.kind === 'today' ? shoeForms(k, j) : footForms(k, j).slice(0, 4);
    for (const f of [hf, mirrored(hf, partner), ff, mirrored(ff, partner)]) parts.push(blob(f, 0.011, paint, 0.01));
  }
  // eyes, each between two lids; the upper lid has a bone of its own, to blink with
  const only = (g: THREE.BufferGeometry, bone: number, at: THREE.Vector3): void => {
    const n = g.attributes.position.count;
    g.translate(at.x, at.y, at.z);
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(n * 4).map((_, i) => (i % 4 ? 0 : bone)), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 ? 0 : 1)), 4));
    g.deleteAttribute('uv');
    parts.push(g);
  };
  const rough = fine < 0.6;
  for (const s of [1, -1]) {
    const r = 0.0118 * k.face;
    const at = eye(k, headAt, s);
    const e = new THREE.SphereGeometry(r, rough ? 8 : 20, rough ? 6 : 16);
    const n = e.attributes.position.count;
    const c = new Float32Array(n * 3);
    const white = k.hairy > 0.6 ? [0.13, 0.08, 0.05] : [0.6, 0.55, 0.5];
    for (let i = 0; i < n; i++) {
      const off = Math.hypot(e.attributes.position.getX(i), e.attributes.position.getY(i)) / r;
      const front = e.attributes.position.getZ(i) > 0;
      c.set(front && off < 0.26 ? [0.004, 0.0035, 0.003] : front && off < 0.58 ? [0.05, 0.024, 0.011] : white, i * 3);
    }
    e.setAttribute('color', new THREE.BufferAttribute(c, 3));
    only(e, HEAD, at);
    const face = new THREE.Color(k.bare).lerp(new THREE.Color(k.skin), 0.2).multiplyScalar(0.82);
    for (const up of [1, -1]) {
      const l = new THREE.SphereGeometry(r * 1.13, rough ? 10 : 20, rough ? 4 : 9, 0, TAU, 0, Math.PI / 2);
      if (up < 0) l.rotateX(Math.PI);
      l.rotateX(up > 0 ? -0.2 : 0.3);
      l.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: l.attributes.position.count }, () => face.toArray()).flat(), 3));
      only(l, up > 0 ? LID + (s > 0 ? 0 : 1) : HEAD, at);
    }
  }
  /* ---- hair and clothes ---- */
  const tufts: THREE.BufferGeometry[] = [];
  const many = (n: number): number => Math.round(n * (fine < 0.6 ? 0.16 : fine));
  if (k.hairy > 0.3) {
    const size = j.height / 1.4;
    tufts.push(
      hairs(parts[0], many(15000), seed, 0.0032 * size * (fine < 0.6 ? 2 : 1), (p, n, tint, comb) => {
        tint.copy(hairC).multiplyScalar(0.8 + 0.5 * noise(p.x * 14, p.y * 14 + p.z * 9, 2));
        const front = smooth(0.2, 0.9, n.z) * smooth(j.hipY + k.torso * 0.2, j.hipY + k.torso * 0.5, p.y) * (1 - smooth(j.hipY + k.torso, j.hipY + k.torso * 1.1, p.y));
        if (Math.abs(p.x) > k.shoulder * 1.05) comb.set(Math.sign(p.x) * 0.45, -1, -0.35);
        return k.hairy * 0.052 * size * (1 - 0.55 * front);
      }),
      hairs(head, many(4200), seed + 1, 0.0021 * (fine < 0.6 ? 2 : 1), (p, _n, tint, comb) => {
        const [x, y, z] = [(p.x - headAt.x) / k.face, (p.y - headAt.y) / k.face, (p.z - headAt.z) / k.face];
        const face = smooth(0.03, 0.05, z) * (1 - smooth(0.076, 0.088, y)) * (1 - smooth(0.052, 0.066, Math.abs(x)));
        if (face > 0.35) return 0;
        tint.copy(hairC).multiplyScalar(0.85 + 0.4 * noise(p.x * 20, p.y * 20, 2));
        comb.set(x * 6, -0.6, -0.9);
        return k.hairy * 0.034 * k.face;
      }),
    );
  }
  if (k.locks > 0) {
    // the hair of the head: a soft cap that leaves the face free, and strands over it
    const o = headAt;
    const f = k.face;
    const [bw, bh, bl] = k.brain;
    const cy = o.y + k.crown;
    const thick = 0.006 + Math.min(0.022, k.locks * 0.14);
    const cap: Form[] = [{ a: [o.x, cy + 0.004, o.z - k.back - 0.006], size: [bw + thick, bh + thick, bl + thick * 0.8], r: 0, bone: HEAD, soft: 0.02, tag: Tag.hair }];
    if (k.locks > 0.09) {
      const down = k.locks;
      for (const s of [1, -1]) cap.push({ a: [o.x + s * (bw * 0.86), o.y + 0.06 * f, o.z - 0.03 * f], b: [o.x + s * (bw * 0.7), o.y + 0.05 * f - down * 0.8, o.z - 0.045 * f], r: 0.026 * f, r2: 0.018 * f, bone: HEAD, soft: 0.05, tag: Tag.hair });
      cap.push({ a: [o.x, o.y + 0.06 * f, o.z - 0.07 * f], b: [o.x, o.y + 0.04 * f - down, o.z - 0.066 * f], r: 0.05 * f, r2: 0.034 * f, bone: HEAD, soft: 0.05, tag: Tag.hair });
    }
    // the forehead and the face are cut out of it
    cap.push({ a: [o.x, o.y + 0.02 * f, o.z + 0.1 * f], size: [0.06 * f, 0.088 * f, 0.075 * f], r: 0, cut: true, soft: 0.014 });
    const g = blob(cap, headCell * 1.5, (p, _n, _t, c) => void c.copy(hairC).multiplyScalar(0.55 + 0.5 * noise(p.x * 60, p.y * 12, 2)), 0.01);
    parts.push(g);
    tufts.push(
      hairs(g, many(4200), seed + 2, 0.0014 * (fine < 0.6 ? 2.4 : 1), (p, _n, tint, comb) => {
        tint.copy(hairC).multiplyScalar(0.8 + 0.7 * noise(p.x * 40, p.y * 9, 2));
        // short hair curls every way; long hair hangs
        if (k.locks < 0.08) comb.set(noise(p.x * 90, p.y * 90, 1) - 0.5, noise(p.y * 90 + 9, p.z * 90, 1) - 0.5, noise(p.z * 90 + 5, p.x * 90, 1) - 0.5);
        else comb.set((p.x - o.x) * 2, -1, -0.15);
        return k.locks < 0.08 ? 0.014 : Math.min(0.06, k.locks * 0.6);
      }, k.locks < 0.08 ? 2 : 0.35),
    );
  }
  if (k.cloth) parts.push(...clothes(k, j, body, fine));
  for (const g of [...parts, ...tufts]) for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'skinIndex', 'skinWeight'].includes(a)) g.deleteAttribute(a);
  const skin = mergeGeometries(parts)!;
  const hair = tufts.length ? mergeGeometries(tufts)! : null;
  for (const g of [...parts, ...tufts]) g.dispose();
  return { kind: k, j, skin, hair };
}

function clothes(k: Kind, j: Joints, body: Form[], fine: number): THREE.BufferGeometry[] {
  const { kind, top, low } = k.cloth!;
  const y = j.hipY;
  const T = k.torso;
  const [topC, lowC] = [new THREE.Color(top), new THREE.Color(low ?? top)];
  const cell = fine < 0.6 ? 0.03 : 0.0135;
  const hide = (c0: THREE.Color) => (p: THREE.Vector3, _n: THREE.Vector3, _t: number, c: THREE.Color): void => {
    c.copy(c0).multiplyScalar(0.7 + 0.5 * noise(p.x * 13 + 7, p.y * 11 + p.z * 13, 3));
  };
  const cloth = (c0: THREE.Color) => (p: THREE.Vector3, _n: THREE.Vector3, _t: number, c: THREE.Color): void => {
    c.copy(c0).multiplyScalar(0.92 + 0.14 * noise(p.x * 9 + 7, p.y * 9 + p.z * 9, 2));
  };
  const has = (...b: number[]): Form[] => body.filter((f) => b.includes(f.bone ?? 0));
  const skirt = (from: number, to: number, flare: number): Form[] => {
    const out: Form[] = [];
    // a tube of hide round both thighs: forms of the pelvis at its top, of each thigh below
    for (const s of [1, -1]) out.push({ a: [s * k.hip * 0.72, from, 0], b: [s * (k.hip * 0.8 + flare), to, 0.004], r: 0.098 * k.bulk, r2: 0.098 * k.bulk + flare * 0.7, bone: s > 0 ? THIGH : THIGH + 4, soft: 0.13, tag: Tag.cloth });
    out.push(...over(has(PELVIS), 0.018, 0.09), { a: [0, from + 0.02, 0], size: [k.hip + 0.082 * k.bulk, 0.085, 0.104 * k.bulk], r: 0, bone: PELVIS, soft: 0.05, tag: Tag.cloth });
    // open below
    out.push({ a: [0, to - 0.13, 0], size: [0.5, 0.13, 0.4], r: 0, cut: true, soft: 0.004 });
    return out;
  };
  if (kind === 'wrap') return [blob(skirt(y, y - k.thigh * 0.72, 0.02), cell, hide(topC), 0.05)];
  if (kind === 'tunic') {
    const chest = [...over(has(BELLY, CHEST, PELVIS), 0.014, 0.08), ...over(has(ARM, ARM + 3).filter((f) => !f.b && !f.size), 0.016, 0.05)];
    const g = blob([...chest, { a: [0, y + T * 1.09, 0.01], size: [0.075, 0.06, 0.1], r: 0, cut: true, soft: 0.01 }], cell, hide(topC), 0.03);
    return [g, blob(skirt(y, y - k.thigh * 0.8, 0.03), cell, hide(lowC), 0.05)];
  }
  // a T-shirt and trousers of today
  const sleeves = has(ARM, ARM + 3).flatMap((f) => (f.b ? [{ ...f, b: [lerp(f.a[0], f.b[0], 0.52), lerp(f.a[1], f.b[1], 0.52), 0] as P3 }] : f.size ? [] : [f]));
  const hem = [1, -1].map((s): Form => ({ a: [s * k.hip * 0.7, y + 0.06, -0.006], b: [s * k.hip * 0.8, y - 0.1, -0.006], r: 0.098 * k.bulk, r2: 0.112 * k.bulk, bone: PELVIS, soft: 0.1, tag: Tag.cloth }));
  const shirt = [...over(has(CHEST, BELLY, PELVIS), 0.013), ...hem, ...over(sleeves, 0.013), { a: [0, y + T * 1.08, 0.008] as P3, size: [0.062, 0.05, 0.07] as P3, r: 0, cut: true, soft: 0.008 }, { a: [0, y - 0.19, 0] as P3, size: [0.5, 0.13, 0.4] as P3, r: 0, cut: true, soft: 0.004 }];
  const legs = [...over(has(THIGH, THIGH + 4), 0.013), ...over(has(SHIN, SHIN + 4), 0.02), ...over(has(PELVIS), 0.008), { a: [0, k.ankle - 0.085, 0] as P3, size: [0.6, 0.1, 0.5] as P3, r: 0, cut: true, soft: 0.004 }];
  return [blob(shirt, cell, cloth(topC), 0.02), blob(legs, cell, cloth(lowC), 0.02)];
}

/* ---- the poses ---- */
/** An arm as angles in radians: lifted forward, out to the side, the elbow bent; or the place where the wrist is, in the figure's own space, and which way the elbow points. */
export type ArmPose = [lift: number, out: number, elbow: number] | { at: THREE.Vector3Like; elbow?: THREE.Vector3Like; /** which way the fingers point, and which way the palm looks; left out, the hand follows the arm */ fingers?: THREE.Vector3Like; palm?: THREE.Vector3Like };
export interface FigurePose {
  x?: number;
  y?: number;
  z?: number;
  /** 0 looks along +z; a quarter turn looks along +x */
  yaw?: number;
  /** seconds, for breathing */
  t?: number;
  /** metres walked: drives the feet; and how much it walks, 0 (stands) to 1 */
  gone?: number;
  walk?: number;
  /** how far the hips sink, as a part of the length of the legs, and how far they are moved forward, in metres */
  sink?: number;
  shift?: number;
  /** radians, forward: the hips, the back above them; to its left: the turn of the chest */
  tip?: number;
  bend?: number;
  twist?: number;
  turn?: number;
  nod?: number;
  tilt?: number;
  jaw?: number;
  left?: ArmPose;
  right?: ArmPose;
  /** where the ankles are when it does not walk: x, height above standing, z, and the pitch of the foot */
  feet?: { left?: [number, number, number, number?]; right?: [number, number, number, number?] };
  /** 0 eyes open, 1 shut; left out, they blink by themselves */
  blink?: number;
  /** which way the knees point: 0 ahead, 1 out to the sides */
  open?: number;
}

export interface Figure {
  object: THREE.Group;
  height: number;
  j: Joints;
  pose(p: FigurePose): void;
  /** a place that moves with a bone, in the world: 'head', 'handL', 'handR' */
  place(bone: 'head' | 'chest' | 'handL' | 'handR', offset: THREE.Vector3Like, out: THREE.Vector3): THREE.Vector3;
  /** the middle of a palm, so far off its skin, in the world */
  palm(side: 'L' | 'R', out: THREE.Vector3, off?: number, down?: number): THREE.Vector3;
  materials: THREE.MeshStandardMaterial[];
  /** the bone of the head: what is hung on it goes with it, from the base of the skull */
  head: THREE.Bone;
}

const _a = V();
const _b = V();
const _c = V();
const _pole = V();
const _x = V();
const _y = V();
const _z = V();
const _r0 = new THREE.Matrix4();
const _r1 = new THREE.Matrix4();
const _q1 = new THREE.Quaternion();
const _eu = new THREE.Euler();

/** the turn that takes a limb from its rest line to a new one, keeping its front to the front */
function aimed(rest: THREE.Vector3, restFront: THREE.Vector3, now: THREE.Vector3, front: THREE.Vector3, out: THREE.Quaternion): THREE.Quaternion {
  const basis = (m: THREE.Matrix4, d: THREE.Vector3, f: THREE.Vector3): void => {
    _y.copy(d).normalize();
    _z.copy(f).addScaledVector(_y, -f.dot(_y)).normalize();
    _x.crossVectors(_y, _z);
    m.makeBasis(_x, _y, _z);
  };
  basis(_r0, rest, restFront);
  basis(_r1, now, front);
  return out.setFromRotationMatrix(_r1.multiply(_r0.transpose()));
}

/** walking, from the side: where an ankle is ahead of the hip and above the ground, for u in one stride, and the pitch of the foot */
function step(u: number, reach: number, lift: number, out: { z: number; y: number; pitch: number }): void {
  const DUTY = 0.62;
  if (u < DUTY) {
    const k = u / DUTY;
    out.z = reach * (1 - 2 * k);
    out.pitch = -0.28 * (1 - smooth(0, 0.16, k)) + 0.72 * Math.pow(Math.max(0, (k - 0.55) / 0.45), 1.6);
    out.y = 0;
  } else {
    const k = (u - DUTY) / (1 - DUTY);
    const e = k * k * (3 - 2 * k);
    out.z = -reach + 2 * reach * (e + 0.12 * Math.sin(k * Math.PI) * (k - 0.35));
    out.pitch = lerp(0.72, -0.28, smooth(0.05, 0.85, k)) + 0.35 * Math.sin(Math.min(1, k * 2) * Math.PI) * (1 - k);
    out.y = lift * Math.sin(Math.PI * Math.pow(k, 0.8));
  }
}

export function figure(m: Model, o: { rough?: number; shadow?: boolean } = {}): Figure {
  const { kind: k, j } = m;
  const { rest } = j;
  const bones = Array.from({ length: BONES }, () => new THREE.Bone());
  const object = new THREE.Group();
  object.name = 'figure';
  const skeleton = new THREE.Skeleton(bones, rest.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)));
  for (const b of bones) object.add(b);
  const skinMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? 0.72 });
  const materials = [skinMat];
  const add = (g: THREE.BufferGeometry, mat: THREE.Material, cast: boolean): void => {
    const s = new THREE.SkinnedMesh(g, mat);
    s.bind(skeleton, new THREE.Matrix4());
    s.frustumCulled = false;
    s.castShadow = cast;
    s.receiveShadow = true;
    object.add(s);
  };
  add(m.skin, skinMat, o.shadow ?? true);
  if (m.hair) {
    const hairMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
    // a hair is lit by the skin it grows on, whichever side of the blade is seen
    hairMat.onBeforeCompile = (s) => void (s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'));
    materials.push(hairMat);
    add(m.hair, hairMat, false);
  }
  const on = (bone: number, from: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 => out.copy(from).sub(rest[bone]).applyQuaternion(bones[bone].quaternion).add(bones[bone].position);
  const FRONT = V(0, 0, 1);
  const BACK = V(0, 0, -1);
  const foot = { z: 0, y: 0, pitch: 0 };
  const restArm = [V(Math.sin(OUT), -Math.cos(OUT), 0), V(-Math.sin(OUT), -Math.cos(OUT), 0)];
  const restPalm = [V(-Math.cos(OUT), -Math.sin(OUT), 0), V(Math.cos(OUT), -Math.sin(OUT), 0)];
  const DOWN = V(0, -1, 0);

  /** two bars from p to q: the middle joint goes the way of the pole */
  const elbowAt = (p: THREE.Vector3, q: THREE.Vector3, A: number, B: number, pole: THREE.Vector3, out: THREE.Vector3): void => {
    const d = _c.copy(q).sub(p);
    let l = d.length();
    const most = (A + B) * 0.998;
    if (l > most) {
      q.copy(p).addScaledVector(d, most / l);
      l = most;
    }
    d.normalize();
    const f = _pole.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
    const cos = clamp((A * A + l * l - B * B) / (2 * A * l), -1, 1);
    out.copy(p).addScaledVector(d, cos * A).addScaledVector(f, Math.sqrt(1 - cos * cos) * A);
  };

  return {
    object,
    height: j.height,
    j,
    materials,
    head: bones[HEAD],
    place(bone, offset, out) {
      const b = { head: HEAD, chest: CHEST, handL: HAND, handR: HAND + 3 }[bone];
      out.set(offset.x, offset.y, offset.z).applyQuaternion(bones[b].quaternion).add(bones[b].position);
      return object.localToWorld(out);
    },
    palm(side, out, off = 0.03, down = 0.06) {
      const s = side === 'L' ? 0 : 1;
      const h = k.hand / 0.18;
      out.copy(restArm[s]).multiplyScalar(down * h).addScaledVector(restPalm[s], off).applyQuaternion(bones[HAND + s * 3].quaternion).add(bones[HAND + s * 3].position);
      return object.localToWorld(out);
    },
    pose(p) {
      const walk = p.walk ?? 0;
      const t = p.t ?? 0;
      const reach = j.leg * 0.36 * walk;
      // one stride: both feet once
      const stride = (j.leg * 0.36 * 4) / (2 * 0.62);
      const phase = (p.gone ?? 0) / stride;
      const beat = phase * TAU;
      object.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0);
      object.rotation.set(0, p.yaw ?? 0, 0);
      const stoop = k.stoop;
      const breath = Math.sin(t * 1.5 + (p.x ?? 0) * 3) * 0.5 + 0.5;
      /* the trunk */
      const pel = bones[PELVIS];
      const sink = (p.sink ?? 0) + 0.012 + 0.07 * stoop + walk * (0.035 + 0.018 * Math.cos(beat * 2));
      pel.position.copy(rest[PELVIS]);
      pel.position.y -= sink * j.leg;
      pel.position.z += p.shift ?? 0;
      pel.position.x += walk * Math.sin(beat) * -0.018;
      pel.quaternion.setFromEuler(_eu.set((p.tip ?? 0) + 0.16 * stoop, walk * Math.cos(beat) * 0.11, walk * Math.sin(beat) * 0.04, 'YXZ'));
      const bend = (p.bend ?? 0) + 0.26 * stoop + walk * 0.03;
      const chain: [number, number, number, number, number][] = [
        [BELLY, PELVIS, bend * 0.4, (p.twist ?? 0) * 0.4 - walk * Math.cos(beat) * 0.1, 0],
        [CHEST, BELLY, bend * 0.6 - 0.012 * breath, (p.twist ?? 0) * 0.6 - walk * Math.cos(beat) * 0.13, 0],
        [NECK, CHEST, -bend * 0.35 + 0.3 * stoop, (p.turn ?? 0) * 0.4 + walk * Math.cos(beat) * 0.09, (p.tilt ?? 0) * 0.4],
        [HEAD, NECK, -bend * 0.5 - (p.tip ?? 0) * 0.6 - 0.7 * stoop + (p.nod ?? 0), (p.turn ?? 0) * 0.6, (p.tilt ?? 0) * 0.6],
        [JAW, HEAD, p.jaw ?? 0, 0, 0],
      ];
      for (const [i, from, rx, ry, rz] of chain) {
        on(from, rest[i], bones[i].position);
        bones[i].quaternion.copy(bones[from].quaternion).multiply(_q1.setFromEuler(_eu.set(rx, ry, rz, 'YXZ')));
      }
      const beatOf = (t * 0.27 + (p.x ?? 0) * 1.7 + (p.z ?? 0) * 0.9 + 40) % 1;
      const shut = p.blink ?? (beatOf < 0.04 ? Math.sin((beatOf / 0.04) * Math.PI) : 0);
      for (const s of [0, 1]) {
        on(HEAD, rest[LID + s], bones[LID + s].position);
        bones[LID + s].quaternion.copy(bones[HEAD].quaternion).multiply(_q1.setFromAxisAngle(_x.set(1, 0, 0), shut * 0.62));
      }
      /* the arms */
      for (const s of [0, 1] as const) {
        const [arm, fore, hand] = [ARM + s * 3, FORE + s * 3, HAND + s * 3];
        const sign = s ? -1 : 1;
        const a = (s ? p.right : p.left) ?? [walk * Math.cos(beat) * (s ? 0.42 : -0.42) * (1 - 0.3 * stoop) + 0.02 + 0.12 * stoop, 0.13 + 0.1 * k.hairy, 0.2 + walk * 0.18 + 0.35 * stoop];
        const S = on(CHEST, rest[arm], bones[arm].position);
        const E = _a;
        const W = _b;
        const pole = V();
        if (Array.isArray(a)) {
          const [lift, out, elbow] = a;
          const u = V(sign * Math.sin(out), -Math.cos(out) * Math.cos(lift), Math.cos(out) * Math.sin(lift));
          const f = V(0, Math.sin(lift), Math.cos(lift));
          f.addScaledVector(u, -f.dot(u)).normalize();
          const w = V().copy(u).multiplyScalar(Math.cos(elbow)).addScaledVector(f, Math.sin(elbow));
          for (const v of [u, f, w]) v.applyQuaternion(bones[CHEST].quaternion);
          E.copy(S).addScaledVector(u, k.upper);
          W.copy(E).addScaledVector(w, k.fore);
          pole.copy(f).negate();
        } else {
          W.set(a.at.x, a.at.y, a.at.z);
          pole.set(sign * 0.5, -0.5, -0.8);
          if (a.elbow) pole.set(a.elbow.x, a.elbow.y, a.elbow.z);
          elbowAt(S, W, k.upper, k.fore, pole, E);
        }
        aimed(restArm[s], BACK, _c.copy(E).sub(S), pole, bones[arm].quaternion);
        bones[fore].position.copy(E);
        aimed(restArm[s], BACK, _c.copy(W).sub(E), pole, bones[fore].quaternion);
        bones[hand].position.copy(W);
        bones[hand].quaternion.copy(bones[fore].quaternion);
        if (!Array.isArray(a) && a.fingers && a.palm) aimed(restArm[s], restPalm[s], _c.set(a.fingers.x, a.fingers.y, a.fingers.z), V(a.palm.x, a.palm.y, a.palm.z), bones[hand].quaternion);
      }
      /* the legs, from the feet up */
      for (const s of [0, 1] as const) {
        const [thigh, shin, ft, toes] = [THIGH + s * 4, SHIN + s * 4, FOOT + s * 4, TOES + s * 4];
        const sign = s ? -1 : 1;
        const H = on(PELVIS, rest[thigh], bones[thigh].position);
        const given = s ? p.feet?.right : p.feet?.left;
        const A = _b.copy(rest[ft]);
        let pitch = 0;
        if (given) {
          A.set(given[0], k.ankle + given[1], given[2]);
          pitch = given[3] ?? 0;
        } else if (walk > 0) {
          step((((phase + s * 0.5) % 1) + 1) % 1, reach, j.leg * 0.05, foot);
          A.x -= sign * k.hip * 0.35 * walk;
          A.z += foot.z;
          A.y += foot.y * walk;
          pitch = foot.pitch * walk;
        } else A.z += sign * 0.03;
        // the foot turns about the ball when the heel lifts, about the heel when the toes do
        const ball = k.foot * 0.44;
        const heel = -k.foot * 0.16;
        if (pitch > 0) {
          A.y += Math.sin(pitch) * ball - (1 - Math.cos(pitch)) * k.ankle;
          A.z += ball * (1 - Math.cos(pitch)) + Math.sin(pitch) * k.ankle * 0.9;
        } else {
          A.y += Math.sin(pitch) * heel;
          A.z += Math.sin(pitch) * k.ankle * 0.8;
        }
        const pole = _x.set(sign * (0.08 + 0.12 * stoop + (p.open ?? 0) * 1.2), 0.1 + 0.4 * (p.open ?? 0), 1).clone();
        const K = _a;
        elbowAt(H, A, k.thigh, k.shin, pole, K);
        aimed(DOWN, FRONT, _c.copy(K).sub(H), pole, bones[thigh].quaternion);
        bones[shin].position.copy(K);
        aimed(DOWN, FRONT, _c.copy(A).sub(K), pole, bones[shin].quaternion);
        bones[ft].position.copy(A);
        bones[ft].quaternion.setFromEuler(_eu.set(pitch, sign * (0.1 + (p.open ?? 0) * 0.5), 0, 'YXZ'));
        on(ft, rest[toes], bones[toes].position);
        bones[toes].quaternion.setFromEuler(_eu.set(pitch > 0 ? pitch * 0.12 : pitch, sign * (0.1 + (p.open ?? 0) * 0.5), 0, 'YXZ'));
      }
      object.updateMatrixWorld(true);
      skeleton.update();
    },
  };
}

/** A figure in its pose as a still thing, without bones: for a crowd that is drawn many times. */
export function still(f: Figure): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  const v = V();
  f.object.updateMatrixWorld(true);
  for (const o of f.object.children) {
    const s = o as THREE.SkinnedMesh;
    if (!s.isSkinnedMesh) continue;
    s.skeleton.update();
    const g = s.geometry.clone();
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      s.applyBoneTransform(i, v.fromBufferAttribute(pos, i));
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    g.deleteAttribute('skinIndex');
    g.deleteAttribute('skinWeight');
    list.push(g);
  }
  const g = mergeGeometries(list)!;
  g.computeVertexNormals();
  for (const x of list) x.dispose();
  return g;
}
