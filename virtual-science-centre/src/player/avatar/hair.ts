// Hair and headwear. Both are shells that sit a little off the skull, cut along a line that changes round the head:
// a hairline, the rim of a cap, or the opening of a headscarf round the face.
import * as THREE from 'three';
import { smooth } from '../../core/math';
import type { MeshBuilder, Ring, W } from './builder';
import { HEAD_TOP, drapeWeights, headAt, headFrame, type HeadFrame, type Section } from './head';
import type { Spec } from './options';
import { B, type Build } from './rig';

const HEAD: W = [[B.head, 1]];

/** the surface hair lies on: the skull, and below the jaw a curtain that falls straight down and back */
function hairBase(y: number): Section {
  if (y >= 0.07) return headAt(y);
  const jaw = headAt(0.07);
  return { rx: jaw.rx, rz: jaw.rz, cz: jaw.cz - smooth(0.07, -0.02, y) * 0.022 - Math.max(0, -y) * 0.26 };
}

/** value from a list of [angle from the front, value] pairs, the same on both sides of the head */
function around(a: number, pts: [number, number][]): number {
  let x = Math.abs(a) % (Math.PI * 2);
  if (x > Math.PI) x = Math.PI * 2 - x;
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i][0]) {
      const t = smooth(pts[i - 1][0], pts[i][0], x);
      return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t;
    }
  }
  return pts[pts.length - 1][1];
}

/** signed angle from the front: 0 at the face, positive to the character's left, -pi..pi */
const signed = (a: number): number => (a > Math.PI ? a - Math.PI * 2 : a);

interface ShellOptions {
  /** lowest height the shell reaches (above the chin; negative is below it) */
  bottom: number;
  rows?: number;
  seg?: number;
  /** how far the shell stands off the base surface */
  thick(a: number, y: number): number;
  /** the cut line: the shell stops at this height at each angle */
  line(a: number): number;
  colour(a: number, y: number): THREE.Color;
  weights?(y: number): W;
  rough?: number;
  /** keep full thickness right down to the cut line (hats); hair thins towards its edge instead */
  hardEdge?: boolean;
}

function shell(mb: MeshBuilder, H: HeadFrame, o: ShellOptions): void {
  const rows = o.rows ?? 10;
  const top = 0.223;
  // one thickness all round at the very top, so the crown is a dome and not a peak
  let crownT = 0;
  for (let i = 0; i < 8; i++) crownT += o.thick(signed((i / 8) * Math.PI * 2), HEAD_TOP) / 8;
  const rings: Ring[] = [];
  for (let i = 0; i <= rows; i++) {
    // more rows near the crown, where the skull curves most
    const f = i / rows;
    const y = top - (top - o.bottom) * (f * 0.6 + f * f * 0.4);
    const yRing = y;
    rings.push({
      c: H.p(0, y, -0.01),
      u: new THREE.Vector3(0, 0, 0.09),
      v: new THREE.Vector3(0.07, 0, 0),
      colour: (ang) => o.colour(signed(ang), Math.max(yRing, o.line(signed(ang)))),
      w: (ang) => (o.weights ?? (() => HEAD))(Math.max(yRing, o.line(signed(ang)))),
      rough: o.rough ?? 0.55,
      warp: (p, ang) => {
        const a = signed(ang);
        const line = o.line(a);
        const yy = Math.max(yRing, line);
        const base = hairBase(yy);
        const even = smooth(0.196, 0.222, yy);
        const t = (o.thick(a, yy) * (1 - even) + crownT * even) * (o.hardEdge ? 1 : 0.12 + 0.88 * smooth(0, 0.022, yy - line));
        // near the crown the skull faces upwards, so the shell rises there instead of widening
        const up = smooth(0.15, HEAD_TOP, yy) ** 1.5;
        const out = t * Math.sqrt(1 - up * up);
        p.copy(H.p(Math.sin(a) * (base.rx + out), yy + t * up, base.cz + Math.cos(a) * (base.rz + out)));
      },
    });
  }
  rings.reverse();
  const crown = hairBase(HEAD_TOP);
  mb.loft(rings, { seg: o.seg ?? 20, capEnd: H.p(0, HEAD_TOP + crownT * 0.97, crown.cz), rough: o.rough ?? 0.55 });
}

/** strand-like variation so hair is not one flat colour */
function strands(base: THREE.Color, amount = 0.14): (a: number, y: number) => THREE.Color {
  const dark = base.clone().multiplyScalar(1 - amount);
  const light = base.clone().lerp(new THREE.Color('#ffffff'), amount * 0.35);
  return (a, y) => dark.clone().lerp(light, 0.5 + 0.5 * Math.sin(a * 9 + y * 55) * Math.cos(a * 4 - y * 31));
}

export function buildHair(mb: MeshBuilder, spec: Spec, build: Build): void {
  const H = headFrame(build);
  const k = H.k;
  const wear = spec.headwear;
  if (wear !== 'headscarf' && wear !== 'turban') hair(mb, spec, H, wear === 'cap' || wear === 'sunhat');

  const top = spec.top;
  if (wear === 'cap') {
    const cloth = top.clone().multiplyScalar(0.82);
    const rim = [[0, 0.168], [1.2, 0.16], [Math.PI, 0.148]] as [number, number][];
    shell(mb, H, { bottom: 0.14, rows: 7, thick: () => 0.0115, line: (a) => around(a, rim), colour: () => cloth, rough: 0.8, hardEdge: true });
    // peak
    mb.ellipsoid(H.p(0, 0.166, 0.128), [0.074 * k, 0.0055 * k, 0.066 * k], cloth.clone().multiplyScalar(0.85), HEAD, { seg: 14, rings: 4, rot: new THREE.Euler(0.16, 0, 0), rough: 0.8 });
    mb.ellipsoid(H.p(0, HEAD_TOP + 0.011, -0.01), [0.009 * k, 0.004 * k, 0.009 * k], cloth, HEAD, { seg: 6, rings: 3, rough: 0.8 });
  } else if (wear === 'sunhat') {
    const straw = new THREE.Color('#d9bf86');
    const weave = (a: number, y: number) => straw.clone().multiplyScalar(0.93 + 0.07 * Math.sin(y * 420 + a * 2));
    shell(mb, H, { bottom: 0.14, rows: 7, thick: () => 0.013, line: () => 0.156, colour: weave, rough: 0.9, hardEdge: true });
    // wide brim: a thin disc that dips a little at the edge
    const brim: Ring[] = [];
    const s = headAt(0.158);
    for (const [grow, y, up] of [[0.012, 0.16, 0], [0.075, 0.156, 0], [0.128, 0.148, 0], [0.132, 0.143, 1], [0.075, 0.15, 1], [0.012, 0.153, 1]] as [number, number, number][]) {
      brim.push({ c: H.p(0, y, s.cz), u: new THREE.Vector3(0, 0, (s.rz + grow) * k), v: new THREE.Vector3((s.rx + grow) * k, 0, 0), colour: (a) => weave(a, grow * 0.6).multiplyScalar(up ? 0.8 : 1), w: HEAD, rough: 0.9 });
    }
    mb.loft(brim, { seg: 24, closed: true });
    // band in the top's colour
    const band: THREE.Vector3[] = [];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      band.push(H.p(Math.sin(a) * (s.rx + 0.0145), 0.171, s.cz + Math.cos(a) * (s.rz + 0.0145)));
    }
    mb.tube(band, 0.004 * k, top.clone().multiplyScalar(0.8), HEAD, { seg: 4, closed: true, flat: 2.6, rough: 0.8 });
  } else if (wear === 'headscarf') {
    const cloth = top.clone().lerp(new THREE.Color('#f4f1ea'), 0.42);
    const fold = (a: number, y: number) => cloth.clone().multiplyScalar(0.94 + 0.06 * Math.sin(a * 5 + y * 40));
    // round the face: forehead, temples, cheeks, then under the chin
    const opening = [[0, 0.178], [0.45, 0.168], [0.78, 0.118], [0.95, 0.05], [1.08, -0.034]] as [number, number][];
    shell(mb, H, { bottom: -0.034, rows: 11, seg: 24, thick: (_a, y) => 0.0105 + smooth(0.1, 0, y) * 0.008, line: (a) => around(a, opening), colour: fold, weights: (y) => drapeWeights(y, 0.5), rough: 0.85, hardEdge: true });
    // the wrap under the chin, widening into a drape over the shoulders
    // from the chin it runs out level over the shoulders, then falls to the chest
    const rows: [number, number, number, number][] = [[0.006, 0.058, 0.06, 0.012], [-0.03, 0.07, 0.068, 0.002], [-0.04, 0.172, 0.088, -0.008], [-0.064, 0.214, 0.104, -0.012], [-0.1, 0.224, 0.116, -0.014], [-0.14, 0.222, 0.121, -0.014], [-0.165, 0.218, 0.121, -0.012]];
    const wide = build.wide;
    // room for a thick top underneath
    const bulk = spec.outfit === 'hoodie' || spec.outfit === 'labcoat' ? 0.014 : 0;
    // over the shoulders the cloth follows the arms part of the way, so a raised arm lifts it
    const cape = (_a: number, p: THREE.Vector3): W => {
      const f = smooth(0.13, 0.2, Math.abs(p.x) / wide) * 0.55;
      return [[B.chest, 1 - f], [p.x > 0 ? B.armL : B.armR, f]];
    };
    mb.loft(
      rows.map(([y, rx, rz, cz], i) => ({
        c: H.p(0, y, cz),
        u: new THREE.Vector3(0, 0, rz * (i > 1 ? build.thick : k) + (i > 1 ? bulk : 0)),
        v: new THREE.Vector3(rx * (i > 1 ? wide : k) + (i > 1 ? bulk : 0), 0, 0),
        colour: (a: number) => fold(signed(a), y),
        w: i === 0 ? ([[B.head, 0.55], [B.neck, 0.45]] as W) : i === 1 ? ([[B.neck, 0.6], [B.chest, 0.4]] as W) : cape,
        rough: 0.85,
        n: i > 1 ? 2.3 : 2,
        // the hem dips to a soft point at the front and back
        warp: i === rows.length - 1 ? (p: THREE.Vector3, a: number) => void (p.y -= Math.abs(Math.cos(a)) ** 3 * 0.03) : undefined,
      })),
      { seg: 24 },
    );
  } else if (wear === 'turban') {
    const cloth = top.clone().multiplyScalar(0.9);
    // the wraps cross at the front, so the folds lean opposite ways on each side
    const fold = (a: number, y: number) => Math.sin(y * 150 + Math.abs(a) * 5.5);
    const rim = [[0, 0.19], [0.5, 0.168], [1.05, 0.146], [1.57, 0.118], [2.4, 0.085], [Math.PI, 0.07]] as [number, number][];
    shell(mb, H, {
      bottom: 0.07,
      rows: 14,
      seg: 24,
      thick: (a, y) => 0.024 + smooth(0.1, 0.19, y) * 0.03 + fold(a, y) * 0.003,
      line: (a) => around(a, rim),
      colour: (a, y) => cloth.clone().multiplyScalar(0.9 + 0.1 * fold(a, y)),
      rough: 0.85,
      hardEdge: true,
    });
  }
}

function hair(mb: MeshBuilder, spec: Spec, H: HeadFrame, underHat: boolean): void {
  const k = H.k;
  const style = spec.hairStyle;
  const tone = strands(spec.hair);
  // under a hat the hair lies flat above the rim
  const flat = (t: number, y: number) => (underHat && y > 0.145 ? Math.min(t, 0.005) : t);
  const crop = [[0, 0.184], [0.7, 0.177], [1.12, 0.128], [1.57, 0.129], [2.1, 0.09], [Math.PI, 0.062]] as [number, number][];
  const TAIL: W = [[B.tail, 1]];

  if (style === 'short') {
    shell(mb, H, { bottom: 0.06, thick: (a, y) => flat(0.011 + smooth(0.14, 0.2, y) * 0.009 + Math.exp(-((a / 0.8) ** 2)) * smooth(0.15, 0.2, y) * 0.008, y), line: (a) => around(a, crop), colour: tone });
  } else if (style === 'shaved') {
    const stubble = spec.skin.clone().lerp(spec.hair, 0.62);
    const fade = [[0, 0.186], [0.7, 0.18], [1.12, 0.14], [1.57, 0.14], [2.1, 0.1], [Math.PI, 0.075]] as [number, number][];
    shell(mb, H, { bottom: 0.07, thick: () => 0.0028, line: (a) => around(a, fade), colour: () => stubble, rough: 0.75, hardEdge: true });
  } else if (style === 'bob' || style === 'wavy') {
    const wavy = style === 'wavy';
    // a fringe across the forehead, then down past the ears to the jaw
    const cut = (wavy ? [[0, 0.176], [0.8, 0.168], [1.02, 0.07], [1.3, 0.03], [Math.PI, 0.012]] : [[0, 0.166], [0.72, 0.162], [0.98, 0.03], [Math.PI, 0.018]]) as [number, number][];
    shell(mb, H, {
      bottom: 0.012,
      rows: 11,
      seg: 24,
      thick: (a, y) => flat(0.015 + smooth(0.11, 0.03, y) * 0.011 + (wavy ? Math.sin(a * 6 + y * 70) * 0.0045 + 0.004 : 0) + Math.exp(-((a / 0.9) ** 2)) * smooth(0.14, 0.19, y) * 0.006, y),
      line: (a) => around(a, cut) + (wavy ? Math.sin(a) * 0.008 : 0),
      colour: tone,
    });
  } else if (style === 'long') {
    const cut = [[0, 0.178], [0.72, 0.168], [0.98, 0.02], [1.35, -0.05], [1.75, -0.15], [Math.PI, -0.17]] as [number, number][];
    shell(mb, H, {
      bottom: -0.17,
      rows: 13,
      seg: 24,
      thick: (a, y) => flat(0.014 + smooth(0.12, 0.0, y) * 0.01 + Math.exp(-((a / 0.9) ** 2)) * smooth(0.14, 0.19, y) * 0.005, y),
      line: (a) => around(a, cut),
      colour: tone,
      weights: (y) => drapeWeights(y, 0.75),
    });
  } else if (style === 'curls') {
    const bump = (a: number, y: number) => Math.sin(a * 8 + y * 95) * Math.sin(y * 120 - a * 3);
    shell(mb, H, {
      bottom: 0.06,
      rows: 13,
      seg: 26,
      thick: (a, y) => flat(0.026 + smooth(0.1, 0.19, y) * 0.014 + bump(a, y) * 0.006, y),
      line: (a) => around(a, [[0, 0.178], [0.7, 0.17], [1.12, 0.122], [1.57, 0.118], [2.1, 0.085], [Math.PI, 0.062]]),
      colour: (a, y) => tone(a, y).multiplyScalar(0.9 + 0.1 * bump(a, y)),
      rough: 0.8,
    });
  } else {
    // ponytail and bun: hair pulled back tight
    const tight = [[0, 0.186], [0.7, 0.18], [1.12, 0.13], [1.57, 0.126], [2.1, 0.088], [Math.PI, 0.066]] as [number, number][];
    shell(mb, H, { bottom: 0.066, thick: (_a, y) => flat(0.0085 + smooth(0.14, 0.2, y) * 0.004, y), line: (a) => around(a, tight), colour: tone });
    if (style === 'ponytail') {
      const pts = [H.p(0, 0.158, -0.1), H.p(0, 0.156, -0.135), H.p(0, 0.118, -0.168), H.p(0, 0.05, -0.176), H.p(0, -0.02, -0.168), H.p(0, -0.07, -0.152)];
      const r = [0.016, 0.026, 0.03, 0.027, 0.019, 0.007];
      mb.tube(pts, (t) => r[Math.round(t * (r.length - 1))] * k, (a) => tone(a, 0.1), (_a, p) => (p.z > H.p(0, 0, -0.12).z ? ([[B.head, 0.6], [B.tail, 0.4]] as W) : TAIL), { seg: 10, flat: 0.85, up: new THREE.Vector3(1, 0, 0) });
      mb.tube([0, 1, 2, 3, 4, 5, 6, 7].map((i) => H.p(Math.sin((i / 8) * Math.PI * 2) * 0.018, 0.157 + Math.cos((i / 8) * Math.PI * 2) * 0.018, -0.112)), 0.004 * k, spec.top, HEAD, { seg: 4, closed: true, up: new THREE.Vector3(0, 0, 1), rough: 0.8 });
    } else {
      const at = underHat ? H.p(0, 0.092, -0.118) : H.p(0, 0.2, -0.088);
      mb.ellipsoid(at, [0.04 * k, 0.036 * k, 0.038 * k], (a) => tone(a * 2, 0.2), HEAD, { seg: 12, rings: 7, rough: 0.55 });
    }
  }
}
