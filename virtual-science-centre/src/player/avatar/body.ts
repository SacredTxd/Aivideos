// The body and its clothes. Clothes are the body surface itself, coloured and made a little thicker,
// so nothing is drawn twice and the whole character stays one mesh.
import * as THREE from 'three';
import { smooth } from '../../core/math';
import type { ColourAt, MeshBuilder, Ring, W, WeightsAt } from './builder';
import type { Spec } from './options';
import { B, BALL, KNUCKLES, type Build } from './rig';

const CLOTH = 0.86;
const SKIN = 0.6;

/** torso cross-sections on a student, bottom to top: [height, half-width, half-depth, centre z] */
const TORSO: [number, number, number, number][] = [
  [0.765, 0.05, 0.048, 0],
  [0.8, 0.116, 0.088, 0],
  [0.845, 0.137, 0.099, -0.002],
  [0.9, 0.14, 0.102, -0.004],
  [0.96, 0.131, 0.094, -0.002],
  [1.02, 0.118, 0.086, 0],
  [1.09, 0.124, 0.091, 0],
  [1.17, 0.135, 0.1, -0.002],
  [1.25, 0.146, 0.098, -0.006],
  [1.3, 0.157, 0.088, -0.01],
  [1.33, 0.146, 0.074, -0.012],
  [1.35, 0.108, 0.062, -0.012],
  [1.365, 0.052, 0.052, -0.012],
];

/** leg cross-sections: [height, half-width, half-depth] */
const LEG: [number, number, number][] = [
  [0.878, 0.056, 0.064],
  [0.835, 0.066, 0.072],
  [0.78, 0.069, 0.076],
  [0.7, 0.065, 0.072],
  [0.6, 0.057, 0.064],
  [0.52, 0.05, 0.056],
  [0.455, 0.047, 0.052],
  [0.4, 0.045, 0.05],
  [0.33, 0.047, 0.053],
  [0.23, 0.04, 0.044],
  [0.14, 0.031, 0.035],
  [0.095, 0.029, 0.033],
];

/** arm radius along its length: [metres from the shoulder, radius] */
const ARM: [number, number][] = [
  [0, 0.041],
  [0.05, 0.043],
  [0.14, 0.04],
  [0.22, 0.036],
  [0.262, 0.035],
  [0.31, 0.036],
  [0.38, 0.032],
  [0.45, 0.027],
  [0.494, 0.024],
];

function sample(rows: number[][], t: number): number[] {
  const up = rows[0][0] < rows[rows.length - 1][0];
  const list = up ? rows : [...rows].reverse();
  if (t <= list[0][0]) return list[0];
  for (let i = 1; i < list.length; i++) {
    if (t <= list[i][0]) {
      const a = list[i - 1];
      const b = list[i];
      const f = (t - a[0]) / (b[0] - a[0]);
      return a.map((v, k) => v + (b[k] - v) * f);
    }
  }
  return list[list.length - 1];
}

/** stations to put rings at: the rows that fall inside the span, plus its two ends */
function stations(rows: number[][], from: number, to: number, extra: number[] = []): number[] {
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  const set = new Set<number>([lo, hi]);
  for (const r of rows) if (r[0] > lo + 0.004 && r[0] < hi - 0.004) set.add(r[0]);
  for (const e of extra) if (e > lo + 0.004 && e < hi - 0.004) set.add(e);
  const list = [...set].sort((a, b) => a - b);
  return from <= to ? list : list.reverse();
}

interface Wear {
  topThick: number;
  sleeve: 'short' | 'long';
  /** where the top ends, as a student height */
  hem: number;
  legs: 'trousers' | 'shorts' | 'skirt';
  collar: 'polo' | 'hood' | 'lapel' | 'crew';
  coat: boolean;
}

const WEAR: Record<Spec['outfit'], Wear> = {
  'polo-trousers': { topThick: 0.008, sleeve: 'short', hem: 0.862, legs: 'trousers', collar: 'polo', coat: false },
  'polo-shorts': { topThick: 0.008, sleeve: 'short', hem: 0.862, legs: 'shorts', collar: 'polo', coat: false },
  'polo-skirt': { topThick: 0.008, sleeve: 'short', hem: 0.875, legs: 'skirt', collar: 'polo', coat: false },
  hoodie: { topThick: 0.019, sleeve: 'long', hem: 0.835, legs: 'trousers', collar: 'hood', coat: false },
  labcoat: { topThick: 0.017, sleeve: 'long', hem: 0.6, legs: 'trousers', collar: 'lapel', coat: true },
  'tshirt-shorts': { topThick: 0.007, sleeve: 'short', hem: 0.855, legs: 'shorts', collar: 'crew', coat: false },
};

export function buildBody(mb: MeshBuilder, spec: Spec, build: Build): void {
  const { k, wide, thick, at } = build;
  const wear = WEAR[spec.outfit];
  const skin = spec.skin;
  const top = spec.top;
  const bottom = spec.bottom;
  const coat = new THREE.Color('#f1f0ea');
  const body = wear.coat ? coat : top;
  const trim = body.clone().multiplyScalar(0.82);
  const sock = new THREE.Color('#ecebe6');
  const shoe = spec.adult ? new THREE.Color('#2b2a2c') : new THREE.Color('#e9e7e1');
  const sole = spec.adult ? new THREE.Color('#17171a') : new THREE.Color('#8f9298');

  /** half-width and half-depth of the torso at a student height, for this build */
  const torso = (y: number) => {
    const [, rx, rz, cz] = sample(TORSO, y);
    const w = 1 + (wide - 1) * smooth(0.95, 1.25, y) + (build.adult ? 0.03 : 0);
    return { rx: rx * w, rz: rz * thick, cz };
  };
  const torsoW = (y: number): W => {
    if (y < 0.93) return [[B.hips, 1]];
    if (y < 1.06) {
      const f = (y - 0.93) / 0.13;
      return [[B.hips, 1 - f], [B.spine, f]];
    }
    if (y < 1.2) {
      const f = (y - 1.06) / 0.14;
      return [[B.spine, 1 - f], [B.chest, f]];
    }
    return [[B.chest, 1]];
  };
  /** cloth that hangs below the hips follows the legs, from just under the joint, so a knee does not come through it */
  const hangW = (y: number, most: number): WeightsAt => {
    const f = smooth(0.875, 0.74, y) * most;
    if (f <= 0) return [[B.hips, 1]];
    return (_a, p) => {
      const left = smooth(-0.07, 0.07, p.x);
      return [[B.hips, 1 - f], [B.legL, f * left], [B.legR, f * (1 - left)]];
    };
  };
  const ring = (y: number, rx: number, rz: number, cz: number, colour: ColourAt, w: WeightsAt, more: Partial<Ring> = {}): Ring => ({ c: new THREE.Vector3(0, y * k, cz), u: new THREE.Vector3(0, 0, rz), v: new THREE.Vector3(rx, 0, 0), colour, w, n: 2.35, rough: CLOTH, ...more });
  /** z of the front of the top at a student height, on the centre line or x metres to one side */
  const front = (y: number, x = 0) => {
    const t = torso(y);
    const reach = Math.min(1, Math.abs(x) / (t.rx + wear.topThick));
    return t.cz + (t.rz + wear.topThick) * (1 - reach ** 2.35) ** (1 / 2.35);
  };
  /** a strap from the chest, over one shoulder, round the back of the neck and down the other side */
  const strapPath = (ends: [number, number][]): THREE.Vector3[] => {
    const half = (s: number): THREE.Vector3[] => [
      ...ends.map(([x, y]) => new THREE.Vector3(s * x, y * k, front(y, x) + 0.005)),
      new THREE.Vector3(s * 0.05 * thick, 1.338 * k, front(1.338, 0.05 * thick) + 0.006),
      new THREE.Vector3(s * 0.066 * thick, 1.364 * k, 0.002),
      new THREE.Vector3(s * 0.05 * thick, 1.376 * k, -0.05 * thick),
    ];
    return [...half(1), new THREE.Vector3(0, 1.38 * k, -0.074 * thick), ...half(-1).reverse()];
  };

  // ---- pelvis, in the colour of the trousers, shorts or skirt
  const seat = wear.legs === 'skirt' ? bottom.clone().multiplyScalar(0.8) : bottom;
  // Above the hem it sits just inside the top. Below, it narrows so the legs stand clear of it and meet it in a
  // clean crease, as trousers do.
  const SEAT: [number, number, number][] = [[0.795, 0.094, 0.07], [0.83, 0.116, 0.085], [0.862, 0.131, 0.095]];
  mb.loft(
    [...SEAT.map(([y, rx, rz]) => ring(y, rx * (build.adult ? 1.04 : 1), rz * thick, 0, seat, torsoW(y), { n: 2.2 })), ...[0.9, 0.935].map((y) => {
      const t = torso(y);
      return ring(y, t.rx + (y < 0.92 ? 0.001 : -0.004), t.rz + (y < 0.92 ? 0.001 : -0.004), t.cz, seat, torsoW(y));
    })],
    { seg: 18, capStart: new THREE.Vector3(0, 0.772 * k, 0) },
  );

  // ---- the top: from its hem up to the neck
  const hemFrom = wear.coat ? 0.6 : wear.hem;
  const topAt = (y: number, i: number) => {
    const t = torso(Math.max(y, 0.845));
    let grow = wear.topThick;
    if (y < 0.845) grow += (0.845 - y) * 0.09 + 0.014; // a coat widens a little below the hips
    if (i === 0) grow += wear.collar === 'hood' ? -0.004 : 0.005; // hem: a hoodie's band pulls in, the rest flare
    if (y > 1.33) grow *= 0.6;
    return { t, grow };
  };
  const topW = (y: number) => (y < 0.87 ? hangW(y, 0.94) : torsoW(y));
  const topYs = stations(TORSO, hemFrom, 1.365, wear.coat ? [0.72, 0.915] : []);
  if (!wear.coat) {
    mb.loft(topYs.map((y, i) => {
      const { t, grow } = topAt(y, i);
      return ring(y, t.rx + grow, t.rz + grow, t.cz, body, topW(y));
    }), { seg: 20 });
  } else {
    // The coat hangs open down the front. It is a sheet that stops either side of the opening, with its edges
    // turned in, and a panel behind shows the polo down to the waist and the trousers below.
    const open = (y: number) => 0.2 + smooth(1.05, 1.34, y) * 0.2;
    const sheet = 22;
    mb.loft(topYs.map((y, i) => {
      const { t, grow } = topAt(y, i);
      const g = open(y);
      const angles = [g - 0.012, ...Array.from({ length: sheet + 1 }, (_, n) => g + ((Math.PI * 2 - 2 * g) * n) / sheet), Math.PI * 2 - g + 0.012];
      return ring(y, t.rx + grow, t.rz + grow, t.cz, body, topW(y), { angles, warp: (p, a) => void (a < g - 0.006 || a > Math.PI * 2 - g + 0.006 ? (p.z -= 0.012) : 0) });
    }));
    const panel = (ys: number[], colour: THREE.Color) =>
      mb.loft(ys.map((y) => {
        const { t, grow } = topAt(y, 1);
        const g = open(y) + 0.09;
        return ring(y, t.rx + grow - 0.008, t.rz + grow - 0.008, t.cz, colour, topW(y), { angles: Array.from({ length: 7 }, (_, n) => -g + (2 * g * n) / 6) });
      }));
    panel(topYs.filter((y) => y >= 0.915), top);
    panel(topYs.filter((y) => y <= 0.915), bottom);
  }

  // ---- neck
  mb.loft(
    [1.34, 1.372, 1.405, 1.44].map((y, i) => ({
      c: new THREE.Vector3(0, y * k, -0.012 + i * 0.003),
      u: new THREE.Vector3(0, 0, (0.054 - i * 0.003) * thick),
      v: new THREE.Vector3((0.054 - i * 0.003) * thick, 0, 0),
      colour: skin,
      w: (i === 0 ? [[B.chest, 1]] : i === 1 ? [[B.chest, 0.5], [B.neck, 0.5]] : i === 2 ? [[B.neck, 0.7], [B.head, 0.3]] : [[B.head, 1]]) as W,
      rough: SKIN,
    })),
    { seg: 12 },
  );

  // ---- collars
  const neckY = 1.368;
  const CHEST: W = [[B.chest, 1]];
  /** the inside edge of a collar, tucked into the neck so nothing shows through from above */
  const lip = (y: number, colour: THREE.Color): Ring => ring(y, 0.044 * thick, 0.044 * thick, -0.01, colour, CHEST);
  if (wear.collar === 'polo' || wear.collar === 'lapel') {
    const c = wear.collar === 'lapel' ? coat.clone().multiplyScalar(0.94) : trim;
    const drop = wear.collar === 'lapel' ? 0.045 : 0.03;
    mb.loft(
      [
        lip(neckY + 0.012, c),
        ring(neckY + 0.014, 0.057 * thick, 0.058 * thick, -0.012, c, CHEST),
        ring(neckY - 0.012, 0.09 * thick, 0.076 * thick, -0.008, c, CHEST, {
          // the collar opens at the throat and its points drop down the chest
          warp: (p, a) => {
            const d = Math.min(a, Math.PI * 2 - a);
            const f = Math.max(0, 1 - d / 0.75);
            p.y -= f * drop;
            p.z += f * 0.012;
          },
        }),
      ],
      { seg: 20 },
    );
    if (wear.collar === 'polo') mb.tube([new THREE.Vector3(0, 1.345 * k, front(1.345) - 0.004), new THREE.Vector3(0, 1.3 * k, front(1.3) + 0.001), new THREE.Vector3(0, 1.255 * k, front(1.255) + 0.001)], 0.011, trim, CHEST, { seg: 6, flat: 0.25, up: new THREE.Vector3(0, 0, 1), rough: CLOTH });
  } else if (wear.collar === 'crew') {
    mb.loft([lip(neckY + 0.002, trim), ring(neckY + 0.004, 0.058 * thick, 0.058 * thick, -0.012, trim, CHEST), ring(neckY - 0.01, 0.07 * thick, 0.066 * thick, -0.01, trim, CHEST)], { seg: 16 });
  } else {
    // hoodie: a soft collar, the hood bunched on the back, a front pocket and two cords
    mb.loft([lip(neckY + 0.016, top.clone().multiplyScalar(0.8)), ring(neckY + 0.02, 0.064 * thick, 0.066 * thick, -0.014, top, CHEST), ring(neckY - 0.012, 0.098 * thick, 0.085 * thick, -0.012, top, CHEST)], { seg: 16 });
    if (spec.headwear !== 'headscarf') mb.ellipsoid(new THREE.Vector3(0, 1.338 * k, -0.098 * thick), [0.1 * wide, 0.058, 0.05], top.clone().multiplyScalar(0.9), CHEST, { seg: 14, rings: 6, rot: new THREE.Euler(0.5, 0, 0), rough: CLOTH });
    mb.ellipsoid(new THREE.Vector3(0, 0.955 * k, front(0.955) - 0.004), [0.09, 0.05, 0.008], top.clone().multiplyScalar(0.86), [[B.spine, 0.6], [B.hips, 0.4]], { seg: 12, rings: 5, rough: CLOTH });
    for (const s of [1, -1]) mb.tube([new THREE.Vector3(s * 0.024, 1.345 * k, front(1.345) - 0.002), new THREE.Vector3(s * 0.027, 1.29 * k, front(1.29) + 0.003), new THREE.Vector3(s * 0.03, 1.235 * k, front(1.235) + 0.003)], 0.0034, sock, CHEST, { seg: 5, rough: CLOTH });
  }

  // ---- arms
  for (const side of [0, 1] as const) {
    const d = build.armDir[side];
    const out = new THREE.Vector3(0, 0, 1).cross(d); // away from the body
    const fwd = new THREE.Vector3(0, 0, 1);
    const [arm, fore, hand] = side === 0 ? [B.armL, B.foreL, B.handL] : [B.armR, B.foreR, B.handR];
    const shoulder = side === 0 ? at.armL : at.armR;
    const len = build.upperArm + build.foreArm;
    const armW = (s: number): W => {
      if (s < 0.03) return [[arm, 0.72], [B.chest, 0.28]];
      const f = smooth(0.215, 0.31, s);
      const h = smooth(0.46, 0.5, s);
      return [[arm, 1 - f], [fore, f * (1 - h)], [hand, f * h]];
    };
    const armRing = (s: number, grow: number, colour: THREE.Color, rough: number, gap = false): Ring => {
      const r = sample(ARM, s)[1] * thick + grow;
      return { c: shoulder.clone().addScaledVector(d, (s / 0.494) * len), u: out.clone().multiplyScalar(r), v: fwd.clone().multiplyScalar(r), colour, w: armW(s), rough, gap };
    };
    const sleeveEnd = wear.sleeve === 'short' ? 0.165 : 0.474;
    const sleeveGrow = wear.sleeve === 'short' ? 0.0075 : wear.topThick * 0.62;
    const rings: Ring[] = stations(ARM, 0, sleeveEnd).map((s) => armRing(s, sleeveGrow, body, CLOTH));
    if (wear.sleeve === 'long') rings[rings.length - 1] = armRing(sleeveEnd, wear.collar === 'hood' ? 0.006 : 0.011, wear.collar === 'hood' ? trim : body, CLOTH);
    if (wear.sleeve === 'short') rings[rings.length - 1] = armRing(sleeveEnd, sleeveGrow + 0.004, body, CLOTH);
    rings[rings.length - 1].gap = true;
    rings.push(...stations(ARM, sleeveEnd - 0.012, 0.494).map((s) => armRing(s, 0, skin, SKIN)));
    // round the shoulder off above the joint
    const first = rings[0];
    const cap = (back: number, scale: number): Ring => ({ ...first, c: first.c.clone().addScaledVector(d, -back * thick).addScaledVector(out, -back * 0.35), u: first.u.clone().multiplyScalar(scale), v: first.v.clone().multiplyScalar(scale), gap: false });
    rings.unshift(cap(0.034, 0.5), cap(0.02, 0.84));
    mb.loft(rings, { seg: 12, capStart: shoulder.clone().addScaledVector(d, -0.041 * thick).addScaledVector(out, -0.016) });

    // hand: a palm with a thumb, and the fingers together as one piece that curls
    const wrist = side === 0 ? at.handL : at.handR;
    const lean = Math.asin(d.x);
    const HAND: W = [[hand, 1]];
    const FINGERS: W = [[side === 0 ? B.fingL : B.fingR, 1]];
    mb.ellipsoid(wrist.clone().addScaledVector(d, 0.044 * k), [0.0145 * thick, 0.053 * k, 0.036 * thick], skin, HAND, { seg: 10, rings: 6, rot: new THREE.Euler(0, 0, lean), rough: SKIN });
    mb.ellipsoid(wrist.clone().addScaledVector(d, (KNUCKLES + 0.024) * k), [0.0125 * thick, 0.043 * k, 0.032 * thick], skin, FINGERS, { seg: 10, rings: 6, rot: new THREE.Euler(0, 0, lean), rough: SKIN });
    mb.ellipsoid(wrist.clone().addScaledVector(d, 0.05 * k).add(new THREE.Vector3(0, 0, 0.034 * thick)), [0.0105 * thick, 0.032 * k, 0.0115 * thick], skin, HAND, { seg: 8, rings: 5, rot: new THREE.Euler(-0.5, 0, lean), rough: SKIN });
  }

  // ---- legs
  for (const side of [0, 1] as const) {
    const x = side === 0 ? build.hipHalf : -build.hipHalf;
    const [leg, shin, foot] = side === 0 ? [B.legL, B.shinL, B.footL] : [B.legR, B.shinR, B.footR];
    const legW = (y: number): W => {
      if (y > 0.8) {
        const f = smooth(0.88, 0.79, y);
        return [[B.hips, 1 - f], [leg, f]];
      }
      const f = smooth(0.505, 0.405, y);
      const g = smooth(0.125, 0.085, y);
      return [[leg, 1 - f], [shin, f * (1 - g)], [foot, f * g]];
    };
    const legRing = (y: number, grow: number, colour: THREE.Color, rough: number, floor = 0): Ring => {
      const [, rx, rz] = sample(LEG, y);
      // at the top the two legs widen to meet on the centre line and fill out the hips
      const f = smooth(0.775, 0.84, y);
      const cx = Math.abs(x) * (1 - 0.17 * f);
      const bx = Math.max(rx * thick + grow, floor, f * cx);
      const bz = Math.max(rz * thick + grow, floor) + f * 0.014 * thick;
      return { c: new THREE.Vector3(Math.sign(x) * cx, y * k, 0), u: new THREE.Vector3(0, 0, bz), v: new THREE.Vector3(bx, 0, 0), colour, w: legW(y), rough, n: 2 + f * 0.5 };
    };
    const rings: Ring[] = [];
    if (wear.legs === 'trousers') {
      rings.push(...stations(LEG, 0.878, 0.1).map((y) => legRing(y, y > 0.84 ? 0.002 : 0.01, bottom, CLOTH, y < 0.46 ? 0.057 * thick : 0)));
    } else {
      const cut = wear.legs === 'shorts' ? 0.525 : 0.72;
      if (wear.legs === 'shorts') {
        rings.push(...stations(LEG, 0.878, cut).map((y) => legRing(y, y < cut + 0.01 ? 0.016 : y > 0.84 ? 0.002 : 0.011, bottom, CLOTH)));
        rings[rings.length - 1].gap = true;
      }
      rings.push(...stations(LEG, wear.legs === 'shorts' ? cut + 0.02 : 0.835, 0.205).map((y) => legRing(y, 0, skin, SKIN)));
      rings[rings.length - 1].gap = true;
      rings.push(...stations(LEG, 0.2, 0.1).map((y) => legRing(y, 0.0035, sock, CLOTH)));
    }
    mb.loft(rings, { seg: 12, capStart: new THREE.Vector3(x * 0.9, 0.9 * k, 0) });

    // shoe: flat underneath, with a darker sole
    const ankleY = build.ankle;
    const SHOE: [number, number, number, number][] = [[-0.06, 0.036, 0.03, 0.034], [-0.022, 0.05, 0.039, 0.05], [0.03, 0.043, 0.043, 0.043], [0.076, 0.035, 0.046, 0.035], [0.105, 0.03, 0.0455, 0.03], [0.133, 0.026, 0.042, 0.026], [0.162, 0.022, 0.031, 0.02]];
    const FOOT: W = [[foot, 1]];
    // the front of the shoe bends at the ball of the foot
    const TOES: W = [[side === 0 ? B.toeL : B.toeR, 1]];
    const BEND: W = [[foot, 0.5], [side === 0 ? B.toeL : B.toeR, 0.5]];
    const s = k * (build.adult ? 1.02 : 1);
    mb.loft(
      SHOE.map(([z, cy, rx, ry]) => ({
        c: new THREE.Vector3(x, cy * s + (ankleY - 0.085 * s), z * s),
        u: new THREE.Vector3(rx * s, 0, 0),
        v: new THREE.Vector3(0, ry * s, 0),
        colour: (a: number) => (Math.sin(a) < -0.45 ? sole : shoe),
        w: z < BALL - 0.01 ? FOOT : z < BALL + 0.01 ? BEND : TOES,
        rough: 0.7,
        n: 2.6,
        warp: (p: THREE.Vector3) => void (p.y = Math.max(p.y, 0.004)),
      })),
      { seg: 12, capStart: new THREE.Vector3(x, 0.034 * s, -0.073 * s), capEnd: new THREE.Vector3(x, 0.02 * s, 0.18 * s) },
    );
  }

  // ---- skirt: knee length, a little pleated, swinging with the legs
  if (wear.legs === 'skirt') {
    const rows: [number, number, number][] = [[0.91, 0.136, 0.096], [0.872, 0.15, 0.108], [0.82, 0.168, 0.13], [0.7, 0.19, 0.154], [0.57, 0.206, 0.17], [0.475, 0.216, 0.18]];
    mb.loft(
      rows.map(([y, rx, rz], i) => ({
        ...ring(y, rx * (build.adult ? 1.04 : 1), rz * thick, -0.002, (a: number) => bottom.clone().multiplyScalar(0.9 + 0.1 * Math.cos(a * 14)), hangW(y, 0.93), { n: 2.1 }),
        warp: (p: THREE.Vector3, a: number) => {
          const f = 1 + Math.cos(a * 14) * 0.012 * i;
          p.x *= f;
          p.z *= f;
        },
      })),
      { seg: 28 },
    );
  }

  // ---- extras worn by the centre's staff
  if (spec.extras.has('lanyard')) {
    const ribbon = new THREE.Color('#e9b020');
    const pts = [new THREE.Vector3(0, 1.168 * k, front(1.168) + 0.005), ...strapPath([[0.014, 1.2], [0.034, 1.275]])];
    mb.tube(pts, 0.0042, ribbon, CHEST, { seg: 4, closed: true, flat: 0.45, up: new THREE.Vector3(0, 0, 1), rough: CLOTH });
    // the blank pass
    const cardY = 1.125;
    const cz = front(cardY) + 0.007;
    const card = (y: number, colour: THREE.Color): Ring => ({ c: new THREE.Vector3(0, y * k, cz), u: new THREE.Vector3(0, 0, 0.003), v: new THREE.Vector3(0.03, 0, 0), colour, w: CHEST, n: 9, rough: 0.4 });
    const white = new THREE.Color('#f4f3ee');
    const head = spec.top.clone().multiplyScalar(0.8);
    mb.loft([card(cardY - 0.04, white), { ...card(cardY + 0.022, white), gap: true }, card(cardY + 0.022, head), card(cardY + 0.04, head)], { seg: 12, capStart: true, capEnd: true });
    mb.tube([new THREE.Vector3(0, (cardY + 0.04) * k, cz), new THREE.Vector3(0, 1.172 * k, front(1.172) + 0.004)], 0.004, ribbon, CHEST, { seg: 4, flat: 0.45, up: new THREE.Vector3(0, 0, 1), rough: CLOTH });
  }

  if (spec.extras.has('apron')) {
    const canvas = new THREE.Color('#5d5540');
    const strap = canvas.clone().multiplyScalar(0.8);
    // a bib and a front panel down to the knee: a flat sleeve hugging the front of the body
    const rows: [number, number][] = [[1.262, 0.08], [1.18, 0.088], [1.06, 0.1], [1.0, 0.108], [0.9, 0.118], [0.76, 0.124], [0.62, 0.128], [0.52, 0.13]];
    // the cloth lies on the top down to the hips, then hangs a little clear of the legs
    const lie = (y: number, x: number) => (y > 0.9 ? front(y, x) : front(0.9, x) + (0.9 - y) * 0.03);
    mb.loft(
      rows.map(([y, half]) => ({
        c: new THREE.Vector3(0, y * k, lie(y, 0)),
        u: new THREE.Vector3(0, 0, 0.005),
        v: new THREE.Vector3(half * (build.adult ? 1.04 : 1), 0, 0),
        colour: (a: number) => canvas.clone().multiplyScalar(0.93 + 0.07 * Math.cos(a * 2)),
        w: y < 0.87 ? hangW(y, 0.92) : torsoW(y),
        rough: 0.9,
        n: 3,
        warp: (p: THREE.Vector3, a: number) => void (p.z = lie(y, Math.abs(p.x)) + (Math.cos(a) > 0.01 ? 0.011 : 0.002)),
      })),
      { seg: 16, capStart: true, capEnd: true },
    );
    // neck strap and waist tie
    mb.tube(strapPath([[0.07, 1.262], [0.064, 1.3]]), 0.006, strap, CHEST, { seg: 4, flat: 0.4, up: new THREE.Vector3(0, 0, 1), rough: 0.9 });
    const waist = torso(1.01);
    const tie: THREE.Vector3[] = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      tie.push(new THREE.Vector3(Math.sin(a) * (waist.rx + wear.topThick + 0.004), 1.01 * k, waist.cz + Math.cos(a) * (waist.rz + wear.topThick + 0.004)));
    }
    mb.tube(tie, 0.007, strap, [[B.spine, 0.6], [B.hips, 0.4]], { seg: 4, closed: true, flat: 0.4, up: new THREE.Vector3(0, 1, 0), rough: 0.9 });
  }
}
