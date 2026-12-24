// The inside of the alimentary canal: soft wet walls swept along the track, each organ with its own folds, and what
// belongs to it: the tongue, the gums and teeth, the arches of the throat with the uvula, the windpipe under its
// epiglottis, the juice in the stomach, the ring of muscle at its end, and the villi. Waves of muscle squeeze the
// wall in the shader. Everything is built in short lengths, and only those near the car are drawn.
import * as THREE from 'three';
import { clamp, lerp, rng, smooth, TAU } from '../../../core/math';
import { fbm, normalTex } from '../../../core/textures';
import { limb } from '../mesher';
import { FLAP, GATE, makeFrame, ORGANS, PLAY, shapeAt, wallAt, type GutTrack, type Organ } from './track';

export type C3 = [number, number, number];
const _c = new THREE.Color();
export const col = (h: number): C3 => {
  _c.set(h);
  return [_c.r, _c.g, _c.b];
};
export const blend = (a: C3, b: C3, t: number): C3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** What moves the walls, shared by every material of the ride. */
export interface Drive {
  time: { value: number };
  /** three waves of muscle: the metre, half the length, how far each shuts the canal (0 to 1) */
  rings: { value: THREE.Vector4[] };
  /** the ring of muscle at the end of the stomach: its metre, and how far it is shut */
  gate: { value: THREE.Vector2 };
  /** where the villi are taking something in: a place in the ride's space and how brightly it glows */
  touch: { value: THREE.Vector4[] };
}
export const makeDrive = (): Drive => ({
  time: { value: 0 },
  rings: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 3, 0, 0)) },
  gate: { value: new THREE.Vector2(GATE, 0) },
  touch: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 0)) },
});

/** How far the canal is shut at metre s, 0 to 1: the same sum as in the shader. */
export function shutAt(drive: Drive, s: number): number {
  let k = drive.gate.value.y * Math.exp(-(((s - drive.gate.value.x) / 1.7) ** 2));
  for (const r of drive.rings.value) k += r.z * Math.exp(-(((s - r.x) / r.y) ** 2));
  return Math.min(0.96, k);
}

const SHUT = /* glsl */ `
  uniform vec4 uRings[3];
  uniform vec2 uGate;
  vec2 shut(float s) {
    vec2 k = vec2(0.0);
    for (int i = 0; i < 4; i++) {
      vec3 r = i < 3 ? uRings[i].xyz : vec3(uGate.x, 1.7, uGate.y);
      float x = (s - r.x) / r.y;
      float e = r.z * exp(-x * x);
      k += vec2(e, -2.0 * x / r.y * e);
    }
    return k.x > 0.96 ? vec2(0.96, 0.0) : k;
  }`;
const SQUEEZE = `attribute vec3 axis;\nattribute vec4 along;${SHUT}`;

/** Makes a wall glisten: some patches are wetter than others, and light comes through it where it is seen from the side. */
function flesh(mat: THREE.MeshStandardMaterial, drive: Drive, squeeze: boolean): THREE.MeshStandardMaterial {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uRings = drive.rings;
    s.uniforms.uGate = drive.gate;
    if (squeeze)
      s.vertexShader = `${SQUEEZE}\n${s.vertexShader}`
        .replace('#include <beginnormal_vertex>', 'vec2 shutting = shut(along.w);\nvec3 objectNormal = normalize(normal - along.xyz * dot(axis, normal) * shutting.y);')
        .replace('#include <begin_vertex>', 'vec3 transformed = position + axis * shutting.x;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= mix(0.75, 1.45, smoothstep(0.35, 0.65, texture2D(normalMap, vNormalMapUv * 0.21).r));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat edge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);\ntotalEmissiveRadiance += diffuseColor.rgb * (0.05 + 0.34 * edge * edge * edge);');
  };
  mat.customProgramCacheKey = () => `gut-${squeeze ? 'wall' : 'part'}`;
  return mat;
}

/* ------------------------------------------------------------------------------------------ how walls look */

/** soft noise from a few waves, about −1 to 1 */
const soft = (x: number, y: number, z: number): number => (Math.sin(x * 1.7 + y * 0.6) + Math.sin(y * 1.9 - z * 0.8 + 1.3) + Math.sin(z * 1.6 + x * 0.9 + 4.1) + Math.sin((x + y + z) * 1.13 + 2.2)) / 4;
const bump = (x: number, half: number): number => Math.exp(-((x / half) ** 2));

interface Skin {
  deep: C3;
  pale: C3;
  crest: C3;
}
const SKINS: Record<Organ, Skin> = {
  mouth: { deep: col(0xa93546), pale: col(0xe0777c), crest: col(0xf7b3aa) },
  throat: { deep: col(0x8d2532), pale: col(0xc8545a), crest: col(0xec8f88) },
  oesophagus: { deep: col(0x9d3440), pale: col(0xd9716d), crest: col(0xf9bcae) },
  stomach: { deep: col(0x7f221f), pale: col(0xc2513f), crest: col(0xf0a17c) },
  pylorus: { deep: col(0x8a2824), pale: col(0xc95a48), crest: col(0xf2a684) },
  intestine: { deep: col(0x9c3a36), pale: col(0xd8775f), crest: col(0xf6b48f) },
  colon: { deep: col(0x6f2a2a), pale: col(0xb06353), crest: col(0xdc9a82) },
};

/** how far the wall stands in at metre s and angle a, and how much of a crest that is */
function relief(id: Organ, s: number, a: number, r: number): { up: number; crest: number } {
  const [c, d] = [Math.cos(a), Math.sin(a)];
  const n = soft(c * r * 0.5, d * r * 0.5, s * 0.3);
  switch (id) {
    case 'mouth': {
      // the ridges of the hard palate, on either side of a seam along its middle; the soft palate behind it is smooth
      const roof = smooth(0.55, 0.9, d);
      const hard = 1 - smooth(PLAY.mouth.to - 48, PLAY.mouth.to - 30, s);
      const bow = Math.sin((s + 2.4 * Math.abs(c) * 3 + 0.8 * n) * (TAU / 3.3));
      const ridge = roof * hard * Math.max(0, bow) * smooth(0.02, 0.12, Math.abs(c));
      const seam = roof * bump(c, 0.035);
      return { up: 0.34 * ridge + 0.22 * seam + 0.16 * n, crest: 0.55 * ridge + 0.5 * seam + 0.15 * Math.max(0, n) };
    }
    case 'throat': {
      const fold = Math.max(0, Math.sin(a * 9 + 1.2 * n));
      return { up: 0.16 * fold + 0.2 * n, crest: 0.3 * fold };
    }
    case 'oesophagus': {
      // folds that run along, and the rings of muscle under them
      const fold = 0.5 + 0.5 * Math.sin(a * 8 + 0.9 * soft(s * 0.1, 0, a));
      const ring = 0.5 + 0.5 * Math.sin(s * 2.6);
      return { up: 0.62 * fold ** 1.6 + 0.1 * ring * (1 - 0.4 * fold), crest: 0.6 * fold ** 2 + 0.12 * ring };
    }
    case 'stomach':
    case 'pylorus': {
      // thick folds that wind along the stomach, meet and part again; they draw together towards its end
      const wind = 1.5 * soft(s * 0.16, a * 1.1, 2) + 0.8 * Math.sin(s * 0.23 + a * 2);
      const one = Math.sin(a * 9 + wind);
      const two = Math.sin(a * 6 - wind * 1.4 + 1.7 * soft(s * 0.11, a, 7));
      const v = Math.max(one, two * 0.92);
      const fold = smooth(-0.25, 0.85, v);
      // on the floor they lie low, under the juice, so that they hide no food
      const low = id === 'stomach' ? lerp(0.4, 1, smooth(-0.9, -0.45, d)) : 1;
      return { up: ((r * 0.095 + 0.1) * fold + 0.1 * n) * low, crest: 0.62 * smooth(0.35, 1, v) };
    }
    case 'intestine': {
      // the circular folds stand out into the canal and do not go all the way round
      const x = s / 6.4 + 0.16 * soft(c * 1.5, d * 1.5, 0);
      const nth = Math.floor(x);
      const at = (x - nth - 0.5) * 6.4;
      const part = smooth(-0.62, -0.3, d) * smooth(-0.35, 0.35, Math.cos(a - Math.PI / 2 - 1.1 * Math.sin(nth * 2.4)));
      const fold = part * bump(at, 0.62);
      return { up: 1.05 * fold + 0.12 * n, crest: 0.4 * fold };
    }
    case 'colon': {
      // pouches between folds, and three bands of muscle along it
      const x = s / 7.5;
      const at = (x - Math.floor(x) - 0.5) * 7.5;
      const fold = bump(at, 0.75);
      const band = Math.max(...[0.3, 2.4, 4.5].map((b) => bump(Math.atan2(Math.sin(a - b), Math.cos(a - b)), 0.13)));
      return { up: 1.7 * fold * (1 - 0.35 * band) + 0.5 * band + 0.2 * n, crest: 0.45 * fold + 0.35 * band };
    }
  }
}

/* ----------------------------------------------------------------------------------------------- the sweep */

const TILE = 3.4;

interface Grid {
  rows: number;
  cols: number;
  pos: Float32Array;
  colour: Float32Array;
  uv: Float32Array;
  axis: Float32Array;
  along: Float32Array;
}
const grid = (rows: number, cols: number): Grid => {
  const n = rows * (cols + 1);
  return { rows, cols, pos: new Float32Array(n * 3), colour: new Float32Array(n * 3), uv: new Float32Array(n * 2), axis: new Float32Array(n * 3), along: new Float32Array(n * 4) };
};

/** Rows and columns of points as a geometry; `round` joins the last column to the first, `turn` flips its face. */
function surface(g: Grid, round: boolean, turn: boolean): THREE.BufferGeometry {
  const w = g.cols + 1;
  const nor = new Float32Array(g.pos.length);
  const P = g.pos;
  const sign = turn ? -1 : 1;
  for (let i = 0; i < g.rows; i++)
    for (let j = 0; j < w; j++) {
      const [i0, i1] = [Math.max(0, i - 1) * w + j, Math.min(g.rows - 1, i + 1) * w + j];
      const [j0, j1] = [i * w + (j ? j - 1 : round ? g.cols - 1 : 0), i * w + (j < g.cols ? j + 1 : round ? 1 : g.cols)];
      const [ax, ay, az] = [P[i1 * 3] - P[i0 * 3], P[i1 * 3 + 1] - P[i0 * 3 + 1], P[i1 * 3 + 2] - P[i0 * 3 + 2]];
      const [bx, by, bz] = [P[j1 * 3] - P[j0 * 3], P[j1 * 3 + 1] - P[j0 * 3 + 1], P[j1 * 3 + 2] - P[j0 * 3 + 2]];
      const [x, y, z] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
      const len = (Math.hypot(x, y, z) || 1) * sign;
      nor.set([x / len, y / len, z / len], (i * w + j) * 3);
    }
  const idx: number[] = [];
  for (let i = 0; i < g.rows - 1; i++)
    for (let j = 0; j < g.cols; j++) {
      const a = i * w + j;
      if (turn) idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
      else idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
    }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(g.pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(g.colour, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(g.uv, 2));
  out.setAttribute('axis', new THREE.BufferAttribute(g.axis, 3));
  out.setAttribute('along', new THREE.BufferAttribute(g.along, 4));
  out.setIndex(idx);
  return out;
}

/** the arches of the throat hang in from its roof and sides like two curtains */
const ARCHES = [PLAY.mouth.to + 7.5, PLAY.mouth.to + 12] as const;

function canal(track: GutTrack, from: number, to: number, detail: number): THREE.BufferGeometry {
  const rows = Math.max(2, Math.round((to - from) / (0.36 / detail)) + 1);
  const cols = Math.round(72 * detail);
  const g = grid(rows, cols);
  const fr = makeFrame();
  for (let i = 0; i < rows; i++) {
    const s = lerp(from, to, i / (rows - 1));
    track.frame(s, fr);
    const k = ORGANS.findIndex((o) => s < o.to);
    const here = ORGANS[Math.max(0, k)];
    // the look of an organ passes into the next one's over a few metres
    const [a0, a1] = [s - here.from, here.to - s];
    const next = a0 < 2.5 && k > 0 ? ORGANS[k - 1] : a1 < 2.5 && k < ORGANS.length - 1 ? ORGANS[k + 1] : here;
    const t = next === here ? 0 : 0.5 * (1 - smooth(0, 2.5, Math.min(a0, a1)));
    const shape = shapeAt(s);
    const arch = ARCHES.reduce((sum, m) => sum + bump(s - m, 0.75), 0);
    for (let j = 0; j <= cols; j++) {
      // the seam lies under the floor
      const a = -Math.PI / 2 + (j / cols) * TAU;
      const r = wallAt(s, a);
      let { up, crest } = relief(here.id, s, a, r);
      const skin = SKINS[here.id];
      let [deep, pale, light] = [skin.deep, skin.pale, skin.crest];
      if (t > 0) {
        const o = relief(next.id, s, a, r);
        const S = SKINS[next.id];
        up = lerp(up, o.up, t);
        crest = lerp(crest, o.crest, t);
        [deep, pale, light] = [blend(deep, S.deep, t), blend(pale, S.pale, t), blend(light, S.crest, t)];
      }
      const [c, d] = [Math.cos(a), Math.sin(a)];
      const curtain = arch * smooth(-0.5, 0.2, d) * (1 - 0.35 * bump(c, 0.3));
      up += 1.75 * curtain;
      crest = Math.max(crest, 0.4 * curtain);
      const q = r - Math.min(up, r * 0.6);
      const patch = 0.5 + 0.5 * soft(c * r * 0.3 + 4, d * r * 0.3, s * 0.19);
      // valleys between folds are darker, and so is the floor beside the food
      const depth = clamp(0.24 + 0.42 * patch + 0.95 * up, 0, 1);
      const colour = blend(blend(deep, pale, depth), light, clamp(crest, 0, 0.85));
      const at = i * (cols + 1) + j;
      const [x, y] = [c * q, shape.middle + d * q];
      for (let m = 0; m < 3; m++) {
        const [p, l, u, f] = m === 0 ? [fr.p.x, fr.l.x, fr.u.x, fr.f.x] : m === 1 ? [fr.p.y, fr.l.y, fr.u.y, fr.f.y] : [fr.p.z, fr.l.z, fr.u.z, fr.f.z];
        g.pos[at * 3 + m] = p + l * x + u * y;
        g.axis[at * 3 + m] = -l * x - u * (y - shape.middle);
        g.along[at * 4 + m] = f;
      }
      g.along[at * 4 + 3] = s;
      g.colour.set(colour, at * 3);
      g.uv.set([s / TILE, (j / cols) * Math.max(3, Math.round((TAU * (shape.wide + shape.high)) / 2 / TILE))], at * 2);
    }
  }
  return surface(g, true, false);
}

/** A strip across the floor: `at` gives the height and the colour x metres to the left of the line at metre s. */
export function strip(track: GutTrack, from: number, to: number, half: (s: number) => number, rows: number, cols: number, at: (s: number, x: number, k: number) => { y: number; c: C3 }, tile = TILE): THREE.BufferGeometry {
  const g = grid(rows, cols);
  const fr = makeFrame();
  for (let i = 0; i < rows; i++) {
    const s = lerp(from, to, i / (rows - 1));
    track.frame(s, fr);
    const w = half(s);
    for (let j = 0; j <= cols; j++) {
      const k = (j / cols) * 2 - 1;
      const { y, c } = at(s, k * w, k);
      const q = i * (cols + 1) + j;
      const x = k * w;
      g.pos.set([fr.p.x + fr.l.x * x + fr.u.x * y, fr.p.y + fr.l.y * x + fr.u.y * y, fr.p.z + fr.l.z * x + fr.u.z * y], q * 3);
      g.along.set([fr.f.x, fr.f.y, fr.f.z, s], q * 4);
      g.colour.set(c, q * 3);
      g.uv.set([s / tile, x / tile], q * 2);
    }
  }
  return surface(g, false, false);
}

/* ------------------------------------------------------------------------------------- the tongue and the teeth */

const TONGUE = { half: 6.3, from: -8, to: PLAY.mouth.to + 10 } as const;
/** the height of the top of the tongue, x metres from its middle: flat where the food lies, with a groove along it */
export function tongueY(s: number, x: number): number {
  const ax = Math.abs(x);
  const back = smooth(PLAY.mouth.to - 2, TONGUE.to, s);
  const side = 1.75 * smooth(4.3, TONGUE.half, ax) ** 1.4;
  return -0.1 - 0.13 * bump(x, 0.42) - 0.006 * x * x - side + 0.07 * soft(x * 0.9, s * 0.5, 1) * (1 - back) - 0.55 * back;
}
function tongue(track: GutTrack, from: number, to: number, detail: number): THREE.BufferGeometry {
  const [root, top, coat] = [col(0xa83a4c), col(0xe07183), col(0xf3b4b0)];
  return strip(track, from, to, () => TONGUE.half, Math.round((to - from) * 2.2 * detail) + 1, Math.round(38 * detail), (s, x) => {
    const ax = Math.abs(x) / TONGUE.half;
    const thin = 0.5 + 0.5 * soft(x * 1.2, s * 0.7, 3);
    const c = blend(blend(top, coat, 0.5 * (1 - ax) * thin), root, clamp(0.75 * bump(x, 0.3) + 0.8 * smooth(0.66, 1, ax) + 0.45 * smooth(PLAY.mouth.to - 14, TONGUE.to, s), 0, 1));
    return { y: tongueY(s, x), c };
  }, 1.5);
}
/** the large round papillae at the back of the tongue stand in a V */
function papillae(track: GutTrack): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const v = new THREE.Vector3();
  for (let i = -5; i <= 5; i++) {
    const s = PLAY.mouth.to + 1.5 - Math.abs(i) * 1.15;
    const x = i * 0.82;
    track.place(s, x, tongueY(s, x) - 0.02, v);
    out.push(paint(new THREE.SphereGeometry(0.36, 12, 7).scale(1, 0.42, 1).translate(v.x, v.y, v.z), (_x, y) => blend(col(0xc75468), col(0xf2a3a4), clamp((y - v.y) * 6, 0, 1))));
  }
  return out;
}

/** Gives a geometry a colour at every point, and the attributes that the walls' material wants. */
export function paint(geo: THREE.BufferGeometry, at: (x: number, y: number, z: number) => C3): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  const P = g.attributes.position;
  const c = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) c.set(at(P.getX(i), P.getY(i), P.getZ(i)), i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
/** Several geometries in one, without an index. */
export function join(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const names = ['position', 'normal', 'color', 'uv'] as const;
  const flat = list.map((g) => {
    if (!g.index) return g;
    const f = g.toNonIndexed();
    g.dispose();
    return f;
  });
  const out = new THREE.BufferGeometry();
  const n = flat.reduce((s, g) => s + g.attributes.position.count, 0);
  for (const name of names) {
    const size = name === 'uv' ? 2 : 3;
    const all = new Float32Array(n * size);
    let at = 0;
    for (const g of flat) {
      const a = g.attributes[name];
      if (a) all.set(a.array as Float32Array, at);
      at += g.attributes.position.count * size;
    }
    out.setAttribute(name, new THREE.BufferAttribute(all, size));
  }
  for (const g of flat) g.dispose();
  return out;
}

type Sort = 'incisor' | 'canine' | 'premolar' | 'molar';
/**
 * The seven teeth of one quarter of the mouth, from the front to the back, with their widths in metres: 28 in all, as
 * a teenager has before the wisdom teeth come through.
 */
export const TEETH: { sort: Sort; wide: number }[] = [
  { sort: 'incisor', wide: 9 },
  { sort: 'incisor', wide: 8 },
  { sort: 'canine', wide: 8.6 },
  { sort: 'premolar', wide: 9.6 },
  { sort: 'premolar', wide: 9.8 },
  { sort: 'molar', wide: 14 },
  { sort: 'molar', wide: 13.4 },
];
const FIRST = -1;

/** One tooth with its middle on its gum at the origin: x across the row, y out of the gum, z along the row. */
function tooth(sort: Sort, long: number, tall: number): THREE.BufferGeometry {
  const thick = { incisor: 1.0, canine: 1.25, premolar: 1.6, molar: 2.0 }[sort];
  const g = new THREE.SphereGeometry(1, 30, 22);
  const P = g.attributes.position;
  const pow = (v: number, e: number): number => Math.sign(v) * Math.abs(v) ** e;
  for (let i = 0; i < P.count; i++) {
    let [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)];
    // a rounded block
    const m = Math.hypot(x, z) || 1;
    const ring = pow(m, 0.42);
    x = pow(x / m, 0.62) * ring;
    z = pow(z / m, 0.5) * ring;
    y = pow(y, 0.55);
    // narrower at the gum
    const neck = 1 - 0.24 * smooth(0.15, -0.75, y);
    let h = y;
    if (y > 0.2) {
      const top = smooth(0.2, 0.95, y);
      if (sort === 'molar') h += top * (0.13 * Math.cos(z * Math.PI * 1.55) * Math.cos(x * Math.PI * 0.95) - 0.24 * bump(x, 0.3) - 0.12 * bump(z, 0.2));
      if (sort === 'premolar') h += top * (0.18 * Math.abs(x) * 1.4 - 0.26 * bump(x, 0.3) - 0.1 * z * z);
      if (sort === 'canine') h += top * (0.24 - 0.5 * Math.abs(z));
      if (sort === 'incisor') h += top * (0.03 * Math.cos(z * 9) - 0.05 * z * z);
    }
    const slim = sort === 'incisor' || sort === 'canine' ? 1 - 0.62 * smooth(-0.2, 1, y) : 1 - 0.14 * smooth(0, 1, y);
    P.setXYZ(i, x * thick * neck * slim, (h * 0.5 + 0.36) * tall, z * (long / 2 - 0.12) * neck);
  }
  g.computeVertexNormals();
  return g;
}

/** The lower and the upper row, left and right: the teeth, and the gum that holds them. */
function* jaws(track: GutTrack, detail: number): Generator<{ teeth: THREE.BufferGeometry; from: number; to: number } | { gum: THREE.BufferGeometry; from: number; to: number }> {
  const [ivory, root, stain] = [col(0xfff8ea), col(0xeed3a4), col(0xb98563)];
  const [pink, red] = [col(0xee9490), col(0xb04452)];
  const v = new THREE.Vector3();
  const [m, q] = [new THREE.Matrix4(), new THREE.Quaternion()];
  const fr = makeFrame();
  // where each row stands: metres to the side, and the height of the edge of the gum
  const rows = [{ x: 7.55, y: -0.35, up: 1 }, { x: 7.35, y: 7.75, up: -1 }];
  let s = FIRST;
  for (const { sort, wide } of TEETH) {
    const at = s + wide / 2;
    const list: THREE.BufferGeometry[] = [];
    for (const side of [-1, 1])
      for (const row of rows) {
        const tall = { incisor: 4.1, canine: 4.5, premolar: 3.7, molar: 3.5 }[sort] * (row.up > 0 ? 0.95 : 1);
        const g = tooth(sort, wide, tall);
        const P = g.attributes.position;
        const c = new Float32Array(P.count * 3);
        for (let i = 0; i < P.count; i++) {
          const y = P.getY(i) / tall;
          const base = blend(root, ivory, smooth(0.02, 0.5, y));
          c.set(blend(base, stain, 0.55 * smooth(0.12, -0.04, y) + (sort === 'molar' || sort === 'premolar' ? 0.3 * smooth(0.55, 0.8, y) * bump(P.getX(i), 0.22) : 0)), i * 3);
        }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
        track.frame(at, fr);
        track.place(at, side * row.x, row.y, v);
        // leaning in a little, the crown up in the lower row and down in the upper one
        const lean = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), side * row.up * 0.1);
        const flip = row.up > 0 ? new THREE.Quaternion() : new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI);
        q.setFromRotationMatrix(m.makeBasis(fr.l, fr.u, fr.f)).multiply(lean).multiply(flip);
        g.applyMatrix4(m.compose(v, q, new THREE.Vector3(1, 1, 1)));
        list.push(g);
      }
    yield { teeth: join(list), from: s, to: s + wide };
    // the gum: a soft ridge that rises between two teeth
    const gums = [-1, 1].flatMap((side) =>
      rows.map((row) => {
        const cols = Math.round(14 * detail);
        const n = Math.round(wide * 2 * detail) + 1;
        const g = grid(n, cols);
        for (let i = 0; i < n; i++) {
          const z = s + (i / (n - 1)) * wide;
          const between = Math.abs((i / (n - 1)) * 2 - 1) ** 5;
          track.frame(z, fr);
          for (let j = 0; j <= cols; j++) {
            const a = (j / cols) * Math.PI;
            const [x, y] = [Math.cos(a) * (1.55 + 0.1 * between), Math.sin(a) ** 0.8 * (0.62 + 0.8 * between) - 0.35];
            const [X, Y] = [side * row.x + x, row.y + row.up * y];
            const k = i * (cols + 1) + j;
            g.pos.set([fr.p.x + fr.l.x * X + fr.u.x * Y, fr.p.y + fr.l.y * X + fr.u.y * Y, fr.p.z + fr.l.z * X + fr.u.z * Y], k * 3);
            g.along.set([fr.f.x, fr.f.y, fr.f.z, z], k * 4);
            g.colour.set(blend(red, pink, clamp(Math.sin(a) * 0.9 + 0.2 * between + 0.1 * soft(z, a, side), 0, 1)), k * 3);
            g.uv.set([z / 1.8, a], k * 2);
          }
        }
        return surface(g, false, row.up > 0);
      }),
    );
    yield { gum: joinWalls(gums), from: s, to: s + wide };
    s += wide;
  }
}

/** The same as `join`, for pieces that the walls' own material draws. */
function joinWalls(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const flat = list.map((g) => {
    if (!g.index) return g;
    const f = g.toNonIndexed();
    g.dispose();
    return f;
  });
  const out = new THREE.BufferGeometry();
  const n = flat.reduce((s, g) => s + g.attributes.position.count, 0);
  for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2], ['axis', 3], ['along', 4]] as const) {
    const all = new Float32Array(n * size);
    let at = 0;
    for (const g of flat) {
      const a = g.attributes[name];
      if (a) all.set(a.array as Float32Array, at);
      at += g.attributes.position.count * size;
    }
    out.setAttribute(name, new THREE.BufferAttribute(all, size));
  }
  for (const g of flat) g.dispose();
  return out;
}

/* ---------------------------------------------------------------------------------- the throat and its flap */

/** the leaf that shuts over the windpipe: 0 stands open, 1 lies over the hole */
export class Flap {
  readonly object = new THREE.Group();
  private readonly leaf = new THREE.Group();
  readonly long = 4.3;

  constructor(track: GutTrack, material: THREE.Material, dark: THREE.Material) {
    const fr = track.frame(FLAP, makeFrame());
    this.object.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(fr.l, fr.u, fr.f));
    this.object.position.copy(fr.p).addScaledVector(fr.u, 0.12);
    // the opening of the windpipe: a firm rim round a dark way down, with its rings of cartilage
    const rim = paint(new THREE.TorusGeometry(1.75, 0.5, 14, 40).rotateX(Math.PI / 2).scale(1, 0.8, 1.12), (x, y) => blend(col(0xc85a60), col(0xf7bfb2), clamp(0.5 + y * 1.3 + 0.12 * Math.sin(x * 9), 0, 1)));
    const ring = new THREE.Mesh(rim, material);
    ring.position.set(0, 0.12, 2.5);
    const well = new THREE.Mesh(new THREE.CircleGeometry(1.75, 40).rotateX(-Math.PI / 2).scale(1, 1, 1.12), dark);
    well.position.set(0, 0.2, 2.5);
    const g = new THREE.SphereGeometry(1, 34, 20);
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)];
      // narrow at the stalk, broad and round at the free end, hollow along the middle
      const t = (z + 1) / 2;
      const w = 2.25 * smooth(-0.25, 0.75, t) ** 0.8;
      P.setXYZ(i, x * w, y * 0.2 + 0.34 * x * x - 0.12 * Math.sin(t * Math.PI), t * this.long);
    }
    g.computeVertexNormals();
    const leaf = new THREE.Mesh(paint(g, (x, _y, z) => blend(col(0xf6c3ae), col(0xd4655f), clamp(0.2 + 0.5 * (Math.abs(x) / 2.2) ** 2 + 0.4 * bump(z, 0.9), 0, 1))), material);
    this.leaf.add(leaf);
    this.leaf.position.set(0, 0.3, 0);
    this.object.add(ring, well, this.leaf);
    this.trash = [rim, well.geometry, leaf.geometry];
    this.set(0);
  }
  private readonly trash: THREE.BufferGeometry[];

  set(k: number): void {
    // it leans back over the tongue while air goes in, and swings over the hole
    this.leaf.rotation.x = lerp(-1.95, 0.0, k);
  }
  dispose(): void {
    for (const g of this.trash) g.dispose();
  }
}

/** looking down the windpipe: ring under ring, into the dark */
function wellTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  x.fillStyle = '#e9a79a';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9; i++) {
    const r = 126 * 0.8 ** i;
    const k = Math.max(0, 1 - i * 0.14);
    x.fillStyle = `rgb(${Math.round(214 * k)},${Math.round(122 * k)},${Math.round(112 * k)})`;
    x.beginPath();
    x.arc(128, 128, r, 0, TAU);
    x.fill();
    x.strokeStyle = `rgba(${Math.round(255 * k)},${Math.round(226 * k)},${Math.round(214 * k)},0.9)`;
    x.lineWidth = r * 0.075;
    x.beginPath();
    x.arc(128, 128, r * 0.93, 0, TAU);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ------------------------------------------------------------------------------------------------ the villi */

/** One villus a metre tall, its foot at the origin: a soft finger with its fine vessels showing through. */
function finger(sides: number, rows: number): THREE.BufferGeometry {
  const prof = ([[0.27, -0.06], [0.21, 0.2], [0.2, 0.55], [0.18, 0.82], [0.1, 0.97], [0, 1]] as [number, number][]).filter((_, i) => rows > 4 || (i !== 1 && (rows > 3 || i !== 4)));
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), sides);
  const [foot, body, tip] = [col(0xb4483f), col(0xe88b70), col(0xffd0b2)];
  const P = g.attributes.position;
  const c = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i);
    const k = blend(blend(foot, body, smooth(0, 0.45, y)), tip, smooth(0.5, 1, y));
    c.set(k, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
/** the fine vessels of a villus, red through its thin wall */
function vesselTex(): THREE.DataTexture {
  const N = 64;
  const d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const [u, v] = [(x / N) * TAU, y / N];
      const one = Math.abs(Math.sin(u * 2 + 1.1 * Math.sin(v * 11)));
      const two = Math.abs(Math.sin(u * 1.5 - 1.3 * Math.sin(v * 8 + 1)));
      const k = Math.max(1 - smooth(0.0, 0.3, one), 0.8 * (1 - smooth(0, 0.24, two)));
      d.set([255, Math.round(255 - 82 * k), Math.round(255 - 92 * k), 255], (y * N + x) * 4);
    }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/** half the width of the way of the food in the small intestine: no villi stand on it */
export const WAY = 4.7;

/* ---------------------------------------------------------------------------------------------- all of it */

interface Length {
  mesh: THREE.Mesh;
  from: number;
  to: number;
  /** drawn this much sooner than the rest of the walls */
  far?: number;
  /** villi: the same ones finely and plainly made */
  near?: THREE.BufferGeometry;
  plain?: THREE.BufferGeometry;
}

export class Walls {
  readonly object = new THREE.Group();
  private readonly lengths: Length[] = [];
  private readonly wall: THREE.MeshStandardMaterial;
  private readonly part: THREE.MeshStandardMaterial;
  private readonly enamel: THREE.MeshStandardMaterial;
  private readonly hairs: THREE.MeshStandardMaterial;
  private readonly juice: THREE.MeshStandardMaterial;
  private readonly chyme: THREE.MeshStandardMaterial;
  private readonly hole: THREE.MeshBasicMaterial;
  private readonly ripple: THREE.CanvasTexture;
  /** one villus: for the lengths near the car, and a plainer one for those further on */
  private readonly fingers: THREE.BufferGeometry[];
  flap: Flap | null = null;
  readonly uvula = new THREE.Group();

  constructor(private readonly track: GutTrack, pores: THREE.Texture | null, private readonly drive: Drive, private readonly density: number) {
    this.object.name = 'gut-walls';
    const N = 128;
    this.ripple = normalTex(fbm(N, 77, { oct: 4, fx: 3, fy: 3 }), N, 2.6);
    this.ripple.wrapS = this.ripple.wrapT = THREE.RepeatWrapping;
    const pore = pores ?? this.ripple;
    const base = { vertexColors: true, roughness: 0.3, envMapIntensity: 0.62, normalMap: pore } as const;
    this.wall = flesh(new THREE.MeshStandardMaterial({ ...base, normalScale: new THREE.Vector2(0.6, 0.6) }), drive, true);
    this.part = flesh(new THREE.MeshStandardMaterial({ ...base, normalScale: new THREE.Vector2(0.4, 0.4) }), drive, false);
    this.enamel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, envMapIntensity: 0.95, emissive: 0xfff0dc, emissiveIntensity: 0.05 });
    this.juice = this.water(0xc9b23e, 0.86, 'juice');
    this.chyme = this.water(0xd9b36a, 0.94, 'chyme');
    this.hole = new THREE.MeshBasicMaterial({ map: wellTex(), color: 0xb0a0a0 });
    this.fingers = density < 0.5 ? [finger(6, 5), finger(4, 3)] : [finger(9, 5), finger(6, 4)];
    this.hairs = new THREE.MeshStandardMaterial({ vertexColors: true, map: vesselTex(), roughness: 0.36, envMapIntensity: 0.7 });
    this.hairs.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uTime: drive.time, uTouch: drive.touch, uRings: drive.rings, uGate: drive.gate });
      s.vertexShader = `attribute vec4 footing;${SHUT}\nuniform float uTime;\nuniform vec4 uTouch[3];\nvarying float vGlow;\nvarying float vTip;\n${s.vertexShader}`.replace(
        '#include <begin_vertex>',
        `vec3 transformed = position;
        vec3 foot = instanceMatrix[3].xyz;
        float h = max(position.y, 0.0);
        // they bend and sway, each in its own time
        transformed.x += h * h * (0.16 * sin(uTime * 1.5 + foot.z * 0.6 + foot.y * 0.9) + 0.1 * sin(foot.x * 3.1 + foot.z * 2.3));
        transformed.z += h * h * (0.13 * cos(uTime * 1.2 + foot.x * 0.7 + foot.y * 0.5) + 0.1 * cos(foot.y * 2.7 + foot.z * 1.9));
        vGlow = 0.0;
        for (int i = 0; i < 3; i++) vGlow += uTouch[i].w * exp(-dot(foot - uTouch[i].xyz, foot - uTouch[i].xyz) / 2.2);
        vTip = h;`,
      ).replace(
        '#include <project_vertex>',
        // the wall they stand on moves in under a wave of muscle, and they go with it
        `vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0);
        mvPosition.xyz += footing.xyz * shut(footing.w).x;
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;`,
      );
      s.fragmentShader = `varying float vGlow;\nvarying float vTip;\n${s.fragmentShader}`.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\nfloat edge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);\ntotalEmissiveRadiance += diffuseColor.rgb * (0.05 + 0.45 * edge * edge) + vec3(1.0, 0.82, 0.35) * vGlow * (0.25 + 0.75 * vTip);',
      );
    };
    this.hairs.customProgramCacheKey = () => 'gut-villi';
  }

  /** a wet surface that flows: two sets of ripples slide over each other */
  private water(colour: number, opacity: number, key: string): THREE.MeshStandardMaterial {
    const m = new THREE.MeshStandardMaterial({ color: colour, vertexColors: true, transparent: opacity < 0.9, opacity, roughness: 0.1, envMapIntensity: 1.1, normalMap: this.ripple, normalScale: new THREE.Vector2(0.5, 0.5) });
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = this.drive.time;
      s.fragmentShader = `uniform float uTime;\n${s.fragmentShader}`.replace(
        '#include <normal_fragment_maps>',
        `vec2 flow = vNormalMapUv;
        vec3 one = texture2D(normalMap, flow * 0.55 + vec2(-uTime * 0.05, uTime * 0.02)).xyz * 2.0 - 1.0;
        vec3 two = texture2D(normalMap, flow * 1.3 + vec2(-uTime * 0.09, -uTime * 0.035) + 0.4).xyz * 2.0 - 1.0;
        vec3 mapN = vec3((one.xy + two.xy) * normalScale, 1.0);
        normal = normalize(tbn * mapN);`,
      );
    };
    m.customProgramCacheKey = () => `gut-${key}`;
    return m;
  }

  private add(name: string, g: THREE.BufferGeometry, m: THREE.Material, from: number, to: number): THREE.Mesh {
    const mesh = new THREE.Mesh(g, m);
    mesh.name = `gut-${name}`;
    mesh.visible = false;
    this.object.add(mesh);
    this.lengths.push({ mesh, from, to });
    return mesh;
  }

  /** Builds it all, a piece at a time. */
  *build(): Generator<void> {
    const { track } = this;
    const detail = this.density < 0.5 ? 0.55 : this.density < 0.9 ? 0.8 : 1;
    for (const o of ORGANS) {
      const n = Math.max(1, Math.round((o.to - o.from) / 17));
      for (let i = 0; i < n; i++) {
        const [a, b] = [lerp(o.from, o.to, i / n), lerp(o.from, o.to, (i + 1) / n)];
        this.add(o.id, canal(track, a, b + 0.02, detail), this.wall, a, b);
        yield;
      }
    }
    const lengths = 7;
    for (let i = 0; i < lengths; i++) {
      const [a, b] = [lerp(TONGUE.from, TONGUE.to, i / lengths), lerp(TONGUE.from, TONGUE.to, (i + 1) / lengths)];
      this.add('tongue', tongue(track, a, b, detail), this.part, a, b);
      yield;
    }
    this.add('papillae', join(papillae(track)), this.part, PLAY.mouth.to - 5, PLAY.mouth.to + 2);
    for (const piece of jaws(track, detail)) {
      if ('teeth' in piece) this.add('teeth', piece.teeth, this.enamel, piece.from, piece.to);
      else this.add('gum', piece.gum, this.part, piece.from, piece.to);
      yield;
    }
    this.throat();
    yield;
    // the gastric juice, and what flows in the small intestine
    const [clear, foam] = [col(0xffffff), col(0xfff6d8)];
    for (const [id, mat, half, y] of [['stomach', this.juice, () => 13, -0.42], ['intestine', this.chyme, () => 5.6, -0.3]] as const) {
      const [from, to] = [PLAY[id].from - (id === 'stomach' ? 9 : 7), PLAY[id].to + (id === 'stomach' ? 9 : 12)];
      for (let i = 0; i < 5; i++) {
        const [a, b] = [lerp(from, to, i / 5), lerp(from, to, (i + 1) / 5)];
        const g = strip(track, a, b, half, Math.round((b - a) * 1.2) + 1, 24, (s, x) => ({ y: y + 0.05 * soft(x * 0.7, s * 0.5, 2) - (id === 'intestine' ? 0.012 * x * x - 0.1 : 0), c: blend(clear, foam, smooth(0.3, 0.8, soft(x * 1.1, s * 0.8, 5))) }), 5);
        const mesh = this.add(id === 'stomach' ? 'juice' : 'chyme', g, mat, a, b);
        mesh.renderOrder = 1;
      }
      yield;
    }
    yield* this.carpet();
  }

  private throat(): void {
    const { track } = this;
    this.flap = new Flap(track, this.part, this.hole);
    this.object.add(this.flap.object);
    // the uvula hangs from the first arch
    const at = ARCHES[0];
    const { middle, high } = shapeAt(at);
    const g = paint(limb([[0, 0.5, 0, 0.85], [0, -0.5, 0, 0.62], [0, -1.5, 0.05, 0.5], [0, -2.25, 0.1, 0.56], [0, -2.6, 0.12, 0.42]], 22, 16), (_x, y) => blend(col(0xc34c56), col(0xf6a39c), smooth(-2.6, 0.4, -y - 2.2)));
    const mesh = new THREE.Mesh(g, this.part);
    mesh.name = 'gut-uvula';
    this.uvula.add(mesh);
    track.place(at, 0, middle + high - 1.6, this.uvula.position);
    this.object.add(this.uvula);
  }

  private *carpet(): Generator<void> {
    const { track } = this;
    const R = rng(4711);
    const [from, to] = [GATE + 5, PLAY.intestine.to + 9];
    const n = Math.round((to - from) / 13);
    const up = new THREE.Vector3(0, 1, 0);
    const [m, q, p, dir, size] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const fr = makeFrame();
    const tint = new THREE.Color();
    const every = 0.86 / Math.sqrt(clamp(this.density, 0.28, 1));
    for (let i = 0; i < n; i++) {
      const [a, b] = [lerp(from, to, i / n), lerp(from, to, (i + 1) / n)];
      const list: THREE.Matrix4[] = [];
      const tones: number[] = [];
      const footing: number[] = [];
      let row = 0;
      for (let s = a; s < b; s += every * 0.88) {
        const { middle, wide } = shapeAt(s);
        track.frame(s, fr);
        const step = every / wide;
        for (let t = -0.42 + (row % 2) * step * 0.5; t < Math.PI + 0.42; t += step) {
          const w = t + (R() - 0.5) * step * 0.5;
          const [c, d] = [Math.cos(w), Math.sin(w)];
          const r = wallAt(s, w) - Math.min(1.2, relief('intestine', s, w, wide).up) + 0.05;
          const x = c * r;
          if (Math.abs(x) < WAY && d < 0) continue;
          const z = (R() - 0.5) * every * 0.5;
          p.copy(fr.p).addScaledVector(fr.l, x).addScaledVector(fr.u, middle + d * r).addScaledVector(fr.f, z);
          dir.copy(fr.l).multiplyScalar(-c).addScaledVector(fr.u, -d).addScaledVector(fr.f, (R() - 0.5) * 0.5).normalize();
          q.setFromUnitVectors(up, dir);
          const k = (1.05 + 0.55 * R()) * smooth(GATE + 4, GATE + 11, s);
          if (k < 0.2) continue;
          const fat = (0.9 + 0.35 * R()) * every * 1.16;
          list.push(m.compose(p, q, size.set(fat, k, fat)).clone());
          tones.push(0.82 + 0.3 * R());
          for (const m of ['x', 'y', 'z'] as const) footing.push(-fr.l[m] * x - fr.u[m] * d * r);
          footing.push(s + z);
        }
        row++;
      }
      const feet = new THREE.InstancedBufferAttribute(new Float32Array(footing), 4);
      const [near, plain] = this.fingers.map((f) => {
        const g = new THREE.BufferGeometry();
        for (const [name, x] of Object.entries(f.attributes)) g.setAttribute(name, x);
        return g.setIndex(f.index).setAttribute('footing', feet);
      });
      const mesh = new THREE.InstancedMesh(near, this.hairs, list.length);
      list.forEach((x, j) => {
        mesh.setMatrixAt(j, x);
        mesh.setColorAt(j, tint.setRGB(tones[j], tones[j], tones[j]));
      });
      mesh.name = 'gut-villi';
      mesh.frustumCulled = false;
      mesh.visible = false;
      this.object.add(mesh);
      this.lengths.push({ mesh, from: a, to: b, far: -8, near, plain });
      yield;
    }
  }

  /** Draw only what is near metre s. */
  show(s: number, sight: number): void {
    for (const l of this.lengths) {
      l.mesh.visible = l.to > s - 5 && l.from < s + sight + (l.far ?? 0);
      if (l.near && l.plain) l.mesh.geometry = l.from < s + (this.density < 0.5 ? 6 : 17) ? l.near : l.plain;
    }
    if (this.flap) this.flap.object.visible = Math.abs(FLAP - s) < 46;
    this.uvula.visible = ARCHES[0] > s - 4 && ARCHES[0] < s + sight;
  }

  dispose(): void {
    for (const l of this.lengths) {
      l.mesh.geometry.dispose();
      l.near?.dispose();
      l.plain?.dispose();
      if (l.mesh instanceof THREE.InstancedMesh) l.mesh.dispose();
    }
    this.uvula.children.forEach((c) => (c as THREE.Mesh).geometry.dispose());
    this.flap?.dispose();
    for (const f of this.fingers) f.dispose();
    this.hairs.map?.dispose();
    this.hole.map?.dispose();
    this.ripple.dispose();
    for (const m of [this.wall, this.part, this.enamel, this.hairs, this.juice, this.chyme, this.hole]) m.dispose();
    this.object.removeFromParent();
  }
}
