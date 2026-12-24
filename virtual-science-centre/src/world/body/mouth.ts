// The giant's open mouth, all but the tongue (tongue.ts): lips, gums and teeth, the cheeks inside, and the roof.
// The lips below the cut and the lower teeth are always there. The upper lip, the upper teeth and the roof of the
// mouth belong to the lid, like the rest of the head above the cut; the cheeks belong to the organs under it.
import * as THREE from 'three';
import { lerp, smooth } from '../../core/math';
import { face, gape, lipAt, through } from './face';
import { east, north } from './layout';
import { egg, limb, rgb, sliced, type Mesher, type P3 } from './mesher';
import { nearest } from './rooms';
import { MOUTH } from './ways';

/** the skin of the giant is cut open at this height: what lies above belongs to the lid */
export const CUT = 1.75;
const LIP = 0xbe5f60;
const GUM = 0xc4566a;
const TOOTH = 0xfaf5ea;
/** the cheeks run into the carved walls of the mouth here (carve.ts begins them at BEHIND) */
export const BEHIND = 48.2;
const INTO = 48.45;
/** the lips are this thick, half through */
const THICK = 0.25;

/** half the width of the carved mouth at v, from the middle line to the foot of its wall */
export function wallAt(v: number): number {
  let b = 0;
  // no wall is nearer than d
  for (let i = 0; i < 60; i++) {
    const { d } = nearest(b, v, 0);
    if (d > -0.004) break;
    b += -d;
  }
  return b;
}

/** how far out the cheek's cut rim reaches at v, before the wall begins */
export const cheekRim = through([[46.6, 3.36], [47.5, 3.27], [INTO, 3.16]]);

/** the middle of the lower gum at v */
const gumAt = through([[46.9, 2.33], [47.5, 2.5], [48.1, 2.67], [48.6, 2.8], [49, 2.92], [49.6, 2.77], [50.3, 2.6]]);
const GUM_FROM = 47.12;
const GUM_TO = 50.2;
/** …and how much of it stands into the mouth: the student is stopped there, a little before the teeth */
const TEETH = 0.27;

/** the profile of a cheek as of the carved walls (SHAPE in carve.ts): metres outwards, metres up */
const PROFILE: [s: number, h: number][] = [[-0.12, 0], [0.04, 0.16], [0.12, 0.42], [0.16, 0.72], [0.12, 1.06], [0.06, 1.36], [0.1, 1.52], [0.25, 1.6], [0.42, 1.52]];

const at = (b: number, y: number, v: number): P3 => [east(b), y, north(v)];

/** One point of a cheek on the giant's left: `t` from the lip (0) to the carved wall (1), `i` up the profile. */
function cheek(t: number, i: number): [b: number, y: number, v: number] {
  const [s, h] = PROFILE[i];
  // the front edge lies inside the lip and leans out with it
  const y0 = Math.min(1.72, h * 1.1);
  const [lb, lv] = lipAt(y0);
  const front: [number, number, number] = [lb + (h > 1.5 ? (s - 0.1) * 0.3 : 0), i === PROFILE.length - 1 ? 1.62 : y0, lv];
  const back: [number, number, number] = [wallAt(INTO) + s, h, INTO];
  const k = smooth(0, 1, t);
  return [lerp(front[0], back[0], k), lerp(front[1], back[1], t), lerp(front[2], back[2], t)];
}

/** The cheeks inside, from the lips to the carved walls. They show, as those walls do, while the lid is off. */
export function buildCheeks(into: Mesher): void {
  const COLS = 7;
  const [wall, rim] = [rgb(0xd4606f), rgb(0xf0aea5)];
  for (const s of [-1, 1]) {
    const grid = Array.from({ length: COLS + 1 }, (_, c) => PROFILE.map((_2, i) => {
      const [b, y, v] = cheek(c / COLS, i);
      return at(s * b, y, v);
    }));
    const pos = grid.flat(2);
    const n = PROFILE.length;
    const index: number[] = [];
    for (let c = 0; c < COLS; c++) for (let i = 0; i < n - 1; i++) {
      const p = c * n + i;
      // seen from the middle of the mouth
      if (s > 0) index.push(p, p + 1, p + n + 1, p, p + n + 1, p + n);
      else index.push(p, p + n + 1, p + 1, p, p + n, p + n + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    into.add(g, wall, (_x, y) => {
      const t = Math.min(1, Math.max(0, (y - 1.42) / 0.14));
      const k = 0.62 + 0.38 * Math.min(1, y / 0.9);
      return [0, 1, 2].map((i) => wall[i] * k * (1 - t) + rim[i] * t) as P3;
    });
  }
}

export function buildMouth(low: Mesher, fine: Mesher, flesh: P3): void {
  /* ---- the lips, along the edge of the opening ---- */
  const edge: [number, number][] = [];
  for (let i = 0; i <= 5; i++) edge.push([gape((MOUTH.corner * i) / 5), (MOUTH.corner * i) / 5]);
  for (let i = 1; i <= 9; i++) {
    const a = (i / 9) * (Math.PI / 2);
    const y = MOUTH.corner + (MOUTH.high - MOUTH.corner) * Math.sin(a) ** 0.9;
    edge.push([i === 9 ? 0 : gape(y), y - (i > 7 ? 0.04 * (i - 7) : 0)]);
  }
  const lipLine = [...edge.map(([b, y]) => [b, y]), ...edge.slice(0, -1).reverse().map(([b, y]) => [-b, y])];
  const lip = limb(
    lipLine.map(([b, y]) => [...at(b, y, face(b, Math.max(0.05, y)) - 0.03), y < MOUTH.corner ? THICK : THICK + 0.1 * ((y - MOUTH.corner) / (MOUTH.high - MOUTH.corner))] as [number, number, number, number]),
    64,
    10,
  );
  // cut through by the lid, each side on its own, so that each has a clean round face of its own there
  const sides = sliced(lip, 0, east(0));
  sides.face.dispose();
  for (const side of [sides.below, sides.above]) {
    const cut = sliced(side, 1, CUT);
    low.add(cut.below, LIP);
    // (drawn in a hair, so that no line of it shows on the lip while the head is on)
    cut.face.computeBoundingBox();
    const m = cut.face.boundingBox!.getCenter(new THREE.Vector3());
    low.add(cut.face.translate(-m.x, -m.y - 0.004, -m.z).scale(0.98, 1, 0.98).translate(m.x, m.y, m.z), flesh);
    fine.add(cut.above, LIP);
  }

  /* ---- the lower teeth, one row down each side in a ridge of gum ---- */
  for (const s of [-1, 1]) {
    const gum: [number, number, number, number][] = [];
    for (let i = 0; i <= 7; i++) {
      const v = GUM_FROM + ((GUM_TO - GUM_FROM) * i) / 7;
      gum.push([...at(s * gumAt(v), 0.34, v), i === 7 ? 0.2 : 0.24]);
      if (i === 7) continue;
      const w = i > 3 ? 0.27 : 0.23;
      const u = v + 0.22;
      low.add(egg(...at(s * (gumAt(u) - 0.02), i > 3 ? 0.7 : 0.74, u), w, 0.36, 0.215, { across: 8, up: 5 }), TOOTH);
    }
    low.add(limb(gum, 16, 7), GUM);
  }

  /* ---- the upper teeth in their gum ---- */
  const gum: [number, number, number, number][] = [];
  for (let i = -4; i <= 4; i++) {
    const b = i * 0.64;
    const w = Math.abs(i) < 2 ? 0.32 : 0.29;
    const v = face(b, 3) + 0.4;
    fine.add(egg(...at(b, 2.86 - 0.012 * b * b, v), w, 0.46, 0.22, { across: 8, up: 6 }), TOOTH);
    gum.push([...at(b * 1.06, 3.28 - 0.05 * b * b, v + 0.04), 0.24]);
  }
  fine.add(limb(gum, 16, 7), GUM);

  /* ---- the roof of the mouth and the throat, as seen from outside while the head is on ---- */
  // rings from the lips back into the dark, open on the floor
  const RINGS = 14;
  const AROUND = 11;
  const BACK = 54.4;
  const roof = through([[46.4, 3.35], [47.4, 3.62], [48.6, 3.75], [50, 3.6], [51.6, 3.15], [53, 2.55], [BACK, 1.9]]);
  const wide = through([[46.4, 3.2], [47.4, 3.25], [48.6, 3.3], [50, 3.1], [51.6, 2.5], [53, 1.8], [BACK, 1.05]]);
  /** a point of a ring on the giant's left: `u` from the floor (0) over the side (0.5) to the middle of the roof (1) */
  const point = (r: number, u: number): [number, number, number] => {
    const t = r / RINGS;
    const a = Math.max(0, (u - 0.5) * 2) * (Math.PI / 2);
    // the edge of the mouth
    const y0 = u <= 0.5 ? MOUTH.corner * u * 2 : MOUTH.corner + (MOUTH.high - 0.06 - MOUTH.corner) * Math.sin(a) ** 0.9;
    const b0 = u === 1 ? 0 : gape(y0);
    const v0 = face(b0, Math.max(0.05, y0)) - 0.03;
    // and the mouth behind it
    const v = lerp(v0, BACK, t);
    const spring = roof(v) * 0.5;
    const [b1, y1] = u <= 0.5 ? [wide(v) * (0.86 + 0.14 * Math.sin(u * Math.PI)), spring * u * 2] : [wide(v) * Math.cos(a) ** 0.72, spring + (roof(v) - spring) * Math.sin(a) ** 0.72];
    const k = smooth(0, 0.3, t);
    return [lerp(b0, b1, k), lerp(y0, y1, k), v];
  };
  const pos: number[] = [];
  const index: number[] = [];
  const around = 2 * AROUND + 1;
  for (let r = 0; r <= RINGS; r++)
    for (let c = 0; c < around; c++) {
      const u = 1 - Math.abs(c - AROUND) / AROUND;
      const [b, y, v] = point(r, u);
      pos.push(...at((c < AROUND ? 1 : -1) * b, y, v));
      if (r < RINGS && c < around - 1) {
        const p = r * around + c;
        index.push(p, p + 1, p + around + 1, p, p + around + 1, p + around);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  const dark = (z: number): number => 0.03 + 0.97 * Math.min(1, Math.max(0, (z + 54.2) / 7.4)) ** 1.6;
  fine.add(g, 0x9c3644, (_x, y, z, c) => {
    // darker towards the throat
    const k = dark(z) * (0.7 + 0.3 * Math.min(1, (4.2 - y) / 2));
    return [c[0] * k, c[1] * k, c[2] * k];
  });
  fine.add(new THREE.PlaneGeometry(2.6, 2.4).translate(...at(0, 1.0, BACK - 0.02)), 0x070102);
  // the soft palate hangs down before the throat
  fine.add(limb([[...at(0, 3.6, 52.2), 0.42], [...at(0, 2.7, 52.1), 0.3], [...at(0, 2.25, 52.1), 0.27]], 8, 10), 0xa8434e);
}

/** how high the unseen sheets stand in the mouth: as high as its walls, since the tongue lifts the student */
export const MOUTH_HIGH = 1.62;
/** The line on the ground that stops the student at the lips and along the lower teeth, on the giant's left: (b, v) from the cheek outside to the carved wall inside. */
export const TEETH_LINE: [b: number, v: number][] = [
  [5.05, 48.4], [4.5, 47.55], [4.0, 46.95], [3.55, 46.5], [3.1, 46.38], [2.6, 46.42], [2.16, 46.6], [2.06, 46.95],
  ...[47.5, 48.1, 48.6, 49, 49.6, 50.2].map((v) => [gumAt(v) - TEETH, v] as [number, number]),
  [2.62, 50.5],
];
