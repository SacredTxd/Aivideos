// The head and face. Head coordinates are in metres with y measured up from the chin, x to the character's left
// and z forwards; frame.p() turns them into mesh space.
import * as THREE from 'three';
import { smooth } from '../../core/math';
import type { MeshBuilder, W } from './builder';
import type { Spec } from './options';
import { B, type Build } from './rig';

/** cross-sections of the head from chin to crown: [y, half-width, half-depth, centre z] */
const ROWS: [number, number, number, number][] = [
  [0.008, 0.026, 0.022, 0.05],
  [0.022, 0.043, 0.04, 0.039],
  [0.045, 0.056, 0.058, 0.026],
  [0.07, 0.064, 0.073, 0.012],
  [0.095, 0.07, 0.085, 0.002],
  [0.12, 0.074, 0.092, -0.004],
  [0.148, 0.076, 0.096, -0.007],
  [0.175, 0.074, 0.094, -0.009],
  [0.198, 0.065, 0.083, -0.01],
  [0.214, 0.047, 0.06, -0.01],
  [0.223, 0.024, 0.031, -0.01],
];
export const HEAD_TOP = 0.226;
export const EYE_Y = 0.118;
export const EYE_X = 0.0305;

export interface Section {
  rx: number;
  rz: number;
  cz: number;
}

/** the head's cross-section at a height above the chin */
export function headAt(y: number): Section {
  if (y <= ROWS[0][0]) return { rx: ROWS[0][1], rz: ROWS[0][2], cz: ROWS[0][3] };
  for (let i = 1; i < ROWS.length; i++) {
    if (y <= ROWS[i][0]) {
      const a = ROWS[i - 1];
      const b = ROWS[i];
      const t = (y - a[0]) / (b[0] - a[0]);
      return { rx: a[1] + (b[1] - a[1]) * t, rz: a[2] + (b[2] - a[2]) * t, cz: a[3] + (b[3] - a[3]) * t };
    }
  }
  const l = ROWS[ROWS.length - 1];
  return { rx: l[1], rz: l[2], cz: l[3] };
}

/** z of the face surface at a height and a distance from the centre line */
export function faceZ(y: number, x: number): number {
  const s = headAt(y);
  return s.cz + s.rz * Math.sqrt(Math.max(0, 1 - (x / s.rx) ** 2));
}

export interface HeadFrame {
  /** head coordinates to mesh space */
  p(x: number, y: number, z: number): THREE.Vector3;
  /** scale of the head */
  k: number;
}

export function headFrame(build: Build): HeadFrame {
  const pivot = build.at.head;
  const k = build.headK;
  return { k, p: (x, y, z) => new THREE.Vector3(pivot.x + x * k, pivot.y + (y - 0.03) * k, pivot.z + (z + 0.015) * k) };
}

const HEAD: W = [[B.head, 1]];
const EYES: W = [[B.eyes, 1]];

export function buildHead(mb: MeshBuilder, spec: Spec, build: Build): void {
  const H = headFrame(build);
  const k = H.k;
  const skin = spec.skin;
  const rosy = skin.clone().lerp(new THREE.Color('#d9665a'), 0.16);
  const shade = skin.clone().multiplyScalar(0.93);

  // skull and face, with a little warmth on the cheeks
  mb.loft(
    ROWS.map(([y, rx, rz, cz]) => ({
      c: H.p(0, y, cz),
      u: new THREE.Vector3(0, 0, rz * k),
      v: new THREE.Vector3(rx * k, 0, 0),
      colour: (a: number) => {
        const side = Math.min(Math.abs(a - 0.72), Math.abs(a - (Math.PI * 2 - 0.72)));
        const cheek = y > 0.05 && y < 0.1 ? Math.max(0, 1 - side / 0.45) : 0;
        return cheek > 0 ? skin.clone().lerp(rosy, cheek) : skin;
      },
      w: HEAD,
    })),
    { seg: 20, capStart: H.p(0, 0, 0.05), capEnd: H.p(0, HEAD_TOP, -0.01), rough: 0.6 },
  );

  // ears
  for (const s of [1, -1]) mb.ellipsoid(H.p(s * (headAt(0.108).rx + 0.002), 0.108, -0.004), [0.0075 * k, 0.02 * k, 0.012 * k], shade, HEAD, { seg: 8, rings: 5, rot: new THREE.Euler(0, 0, s * -0.12), rough: 0.6 });

  // nose: a soft bump with a rounder tip
  mb.ellipsoid(H.p(0, 0.094, faceZ(0.094, 0) + 0.001), [0.0085 * k, 0.019 * k, 0.011 * k], skin, HEAD, { seg: 8, rings: 5, rot: new THREE.Euler(-0.32, 0, 0), rough: 0.6 });
  mb.ellipsoid(H.p(0, 0.083, faceZ(0.083, 0) + 0.005), [0.0115 * k, 0.0085 * k, 0.0095 * k], shade, HEAD, { seg: 8, rings: 5, rough: 0.6 });

  // eyes: white, a large dark iris and a highlight. They hang on their own bone so a blink can hide them.
  const white = new THREE.Color('#f3efe8');
  const iris = new THREE.Color('#2b1a12');
  const lash = new THREE.Color('#1c1512');
  const glint = new THREE.Color('#ffffff');
  for (const s of [1, -1]) {
    const x = s * EYE_X;
    const z = faceZ(EYE_Y, x);
    const tilt = new THREE.Euler(0, s * 0.3, 0);
    mb.ellipsoid(H.p(x, EYE_Y, z - 0.003), [0.0128 * k, 0.0088 * k, 0.0062 * k], white, EYES, { seg: 10, rings: 6, rot: tilt, rough: 0.35 });
    mb.ellipsoid(H.p(x - s * 0.0008, EYE_Y - 0.0004, z + 0.0012), [0.0066 * k, 0.0072 * k, 0.0034 * k], iris, EYES, { seg: 10, rings: 5, rot: tilt, rough: 0.2 });
    mb.ellipsoid(H.p(x + 0.0022, EYE_Y + 0.0026, z + 0.0041), [0.0017 * k, 0.0017 * k, 0.001 * k], glint, EYES, { seg: 6, rings: 4, rough: 0.1 });
    // upper lash line
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6 - 0.5;
      const px = x + t * 0.027;
      pts.push(H.p(px, EYE_Y + 0.0082 - t * t * 0.022 + s * t * 0.002, faceZ(EYE_Y + 0.006, px) + 0.0012));
    }
    mb.tube(pts, (t) => 0.0014 * k * (0.6 + Math.sin(t * Math.PI) * 0.6), lash, EYES, { seg: 5, rough: 0.5 });
    // the line of a closed eye. It sits on the skin behind the eyeball, and shows when a blink draws the eye in.
    const shut: THREE.Vector3[] = [];
    for (let i = 0; i <= 4; i++) {
      const t = i / 4 - 0.5;
      const px = x + t * 0.017;
      shut.push(H.p(px, EYE_Y - 0.0034 + t * t * 0.012, faceZ(EYE_Y - 0.002, px) + 0.0002));
    }
    mb.tube(shut, (t) => 0.0011 * k * Math.sin(t * Math.PI) + 0.0001, lash, HEAD, { seg: 4, rough: 0.5 });
  }

  // brows, in the hair colour (kept dark enough to read on every skin tone)
  const brow = spec.hair.clone().lerp(new THREE.Color('#1c1512'), 0.35);
  for (const s of [1, -1]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 5; i++) {
      const t = i / 5;
      const px = s * (0.013 + t * 0.034);
      const py = 0.139 + Math.sin(t * Math.PI * 0.8) * 0.0055 - t * 0.0015;
      pts.push(H.p(px, py, faceZ(py, px) + 0.0015));
    }
    mb.tube(pts, (t) => 0.003 * k * (0.75 + Math.sin(t * Math.PI) * 0.4), brow, HEAD, { seg: 6, flat: 0.45, up: new THREE.Vector3(0, 0, 1), rough: 0.7 });
  }

  // mouth: a small closed smile
  const lip = skin.clone().lerp(new THREE.Color('#a23c3a'), 0.5);
  const mouth: THREE.Vector3[] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8 - 0.5;
    const px = t * 0.04;
    const py = 0.0515 + t * t * 0.022;
    mouth.push(H.p(px, py, faceZ(py, px) + 0.0006));
  }
  mb.tube(mouth, (t) => 0.0029 * k * (0.35 + Math.sin(t * Math.PI) * 0.75), lip, HEAD, { seg: 6, flat: 0.5, up: new THREE.Vector3(0, 0, 1), rough: 0.45 });

  if (spec.extras.has('moustache')) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8 - 0.5;
      const px = t * 0.046;
      const py = 0.067 - t * t * 0.03;
      pts.push(H.p(px, py, faceZ(py, px) + 0.003));
    }
    mb.tube(pts, (t) => 0.0052 * k * (0.5 + Math.sin(t * Math.PI) * 0.6), spec.hair, HEAD, { seg: 6, flat: 0.6, up: new THREE.Vector3(0, 0, 1), rough: 0.7 });
  }

  buildGlasses(mb, spec, H);
}

function buildGlasses(mb: MeshBuilder, spec: Spec, H: HeadFrame): void {
  if (spec.glasses === 'none') return;
  const k = H.k;
  const frame = new THREE.Color('#1d1f24');
  const round = spec.glasses === 'round';
  const z = faceZ(EYE_Y, EYE_X) + 0.0125;
  const hw = round ? 0.0205 : 0.024;
  const hh = round ? 0.0205 : 0.0155;
  const cx = 0.032;
  for (const s of [1, -1]) {
    const pts: THREE.Vector3[] = [];
    const n = 18;
    const e = round ? 1 : 0.42;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const c = Math.cos(a);
      const sn = Math.sin(a);
      const px = s * cx + Math.sign(c) * Math.abs(c) ** e * hw;
      // the lenses wrap a little round the face
      pts.push(H.p(px, EYE_Y + 0.001 + Math.sign(sn) * Math.abs(sn) ** e * hh, z - Math.abs(px) * 0.12));
    }
    mb.tube(pts, 0.0021 * k, frame, HEAD, { seg: 5, closed: true, up: new THREE.Vector3(0, 0, 1), rough: 0.3 });
    // side arm back to the ear
    const ear = headAt(0.122).rx + 0.003;
    mb.tube([H.p(s * (cx + hw), EYE_Y + 0.006, z - (cx + hw) * 0.12), H.p(s * (ear + 0.002), EYE_Y + 0.008, 0.03), H.p(s * ear, EYE_Y + 0.004, -0.012)], 0.0016 * k, frame, HEAD, { seg: 4, rough: 0.3 });
  }
  mb.tube([H.p(-(cx - hw), EYE_Y + 0.004, z - (cx - hw) * 0.12), H.p(0, EYE_Y + 0.006, z + 0.001), H.p(cx - hw, EYE_Y + 0.004, z - (cx - hw) * 0.12)], 0.002 * k, frame, HEAD, { seg: 5, rough: 0.3 });
}

/** weights for something that hangs from the head down onto the neck and chest (long hair, a headscarf) */
export function drapeWeights(y: number, hang = 0.7): W {
  const f = smooth(0.01, -0.12, y) * hang;
  return [
    [B.head, 1 - f],
    [B.chest, f],
  ];
}
