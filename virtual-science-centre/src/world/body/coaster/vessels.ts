// The insides of the blood vessels: soft wet walls swept along the track, the fork of the aorta grown as one piece,
// the thin walls of the capillaries with the tissue behind them, and the valves. All of it is seen from the inside
// only. Arteries swell with each beat and the ventricles squeeze: that is done in the shader, from the `move` of
// every point.
import * as THREE from 'three';
import { clamp, lerp, smooth, TAU } from '../../../core/math';
import type { Organ, StopId, VesselId } from '../../../minigames/games/blood-run.model';
import { VESSELS } from '../../../minigames/games/blood-run.model';
import { liningTex, LOOKS, tissueTex } from './paint';
import { BAY, makeFrame, type Track } from './track';

type C3 = [number, number, number];
const _c = new THREE.Color();
const col = (h: number): C3 => {
  _c.set(h);
  return [_c.r, _c.g, _c.b];
};
const blend = (a: C3, b: C3, t: number): C3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** What drives the walls, shared by every material of the ride. */
export interface Drive {
  /** goes up by 1 with every beat */
  phase: { value: number };
  /** how far the ventricles are squeezed, 0 to 1 */
  squeeze: { value: number };
}

/** metres a pulse runs along an artery in one beat */
const WAVE = 70;

/** Adds the swelling of the arteries and the squeeze of the ventricles to a material, and leaves out what `gone` says. */
function moving(mat: THREE.MeshStandardMaterial, drive: Drive, gone?: { name: string; glsl: string; uniforms: Record<string, { value: unknown }> }): THREE.MeshStandardMaterial {
  mat.onBeforeCompile = (s) => {
    if (gone) {
      Object.assign(s.uniforms, gone.uniforms);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt;\n${gone.glsl}`).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (gone(vAt)) discard;');
    }
    s.uniforms.uPhase = drive.phase;
    s.uniforms.uSqueeze = drive.squeeze;
    s.vertexShader = `attribute vec3 move;\nuniform float uPhase;\nuniform float uSqueeze;\n${s.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float beat = fract(uPhase - move.z / ${WAVE.toFixed(1)});
      float swell = smoothstep(0.0, 0.14, beat) * (1.0 - smoothstep(0.14, 0.62, beat));
      transformed += objectNormal * (move.y * uSqueeze - move.x * swell);`,
    );
  };
  mat.customProgramCacheKey = () => `blood-run-${gone?.name ?? 'wall'}`;
  return mat;
}

/* ------------------------------------------------------------------------------------------ how walls look */

/** soft noise from a few waves, about −1 to 1 */
const soft = (x: number, y: number, z: number): number => (Math.sin(x * 1.7 + y * 0.6) + Math.sin(y * 1.9 - z * 0.8 + 1.3) + Math.sin(z * 1.6 + x * 0.9 + 4.1) + Math.sin((x + y + z) * 1.13 + 2.2)) / 4;

interface Skin {
  deep: C3;
  pale: C3;
  /** the crests of the relief */
  crest: C3;
}
const SKINS: Partial<Record<VesselId, Skin>> & Record<'artery' | 'vein' | 'cavity', Skin> = {
  artery: { deep: col(0xa8221f), pale: col(0xd8463c), crest: col(0xf08a78) },
  vein: { deep: col(0x5c1722), pale: col(0x8a2a34), crest: col(0xb0565a) },
  cavity: { deep: col(0x96231f), pale: col(0xc23c33), crest: col(0xe88672) },
  'pulmonary-artery': { deep: col(0x6d1a24), pale: col(0xa03138), crest: col(0xcc6c68) },
  'pulmonary-vein': { deep: col(0x9a2523), pale: col(0xc94138), crest: col(0xe88576) },
  'right-atrium': { deep: col(0x5e1822), pale: col(0x8c2b33), crest: col(0xb86260) },
  'right-ventricle': { deep: col(0x641a22), pale: col(0x962f34), crest: col(0xc26a64) },
};
const skinOf = (id: VesselId): Skin => {
  const kind = VESSELS[id].kind;
  return SKINS[id] ?? SKINS[kind === 'chamber' ? 'cavity' : kind === 'artery' ? 'artery' : 'vein'];
};

interface Wall {
  /** metres the wall stands in from its round shape */
  up: number;
  colour: C3;
  /** how far it swells with a pulse, and how far it squeezes in */
  swell: number;
  squeeze: number;
}

/** The wall of a vessel at metre s and angle a, r metres from the line. */
function wallOf(id: VesselId, s: number, a: number, r: number, k: C3, even: number): Wall {
  const skin = skinOf(id);
  const kind = VESSELS[id].kind;
  const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
  const patch = 0.5 + 0.5 * soft(x * 0.35 + k[0], y * 0.35 + k[1], s * 0.22 + k[2]);
  let up = 0;
  let crest = 0;
  let [swell, squeeze] = [0, 0];
  if (kind === 'artery') {
    // rings of muscle, and folds that run along
    const ring = Math.sin(s * 2.3 + 0.7 * soft(x * 0.5, y * 0.5, s * 0.3));
    const fold = Math.sin(a * Math.round(r * 2.4) + 0.8 * soft(s * 0.25, 0, 0));
    up = r * (0.016 * ring + 0.012 * fold) + 0.12 * soft(x * 0.8, y * 0.8, s * 0.5);
    crest = 0.35 * Math.max(0, ring) + 0.3 * Math.max(0, fold);
    swell = 0.075 * r;
  } else if (kind === 'vein') {
    // a thin, slack wall
    up = 0.055 * r * soft(x * 0.55, y * 0.55, s * 0.24) + 0.08 * soft(x * 1.4, y * 1.4, s * 0.9);
    crest = 0.35 * Math.max(0, soft(x * 0.9, y * 0.9, s * 0.4));
  } else if (kind === 'chamber') {
    // cords of muscle that criss-cross the wall of a ventricle; an atrium is smoother
    const deep = id.endsWith('ventricle') ? 1 : 0.4;
    const cord = 1 - Math.abs(soft(x * 0.75 + 3, y * 0.75, s * 0.42)) * 2.6;
    const cross = 1 - Math.abs(soft(y * 0.6 - 5, s * 0.6, x * 0.6)) * 3;
    const c = Math.max(0, cord, cross);
    up = deep * 0.7 * c + 0.15 * soft(x, y, s);
    crest = c * 0.75;
    squeeze = id.endsWith('ventricle') ? r * 0.3 : -r * 0.06;
  }
  // the ring that holds a valve is smooth
  up *= 1 - even;
  crest = lerp(crest, 0.45, even);
  squeeze *= 1 - even;
  const shade = blend(skin.deep, skin.pale, clamp(patch * 0.8 + 0.25 + up * 0.4, 0, 1));
  return { up, colour: blend(shade, skin.crest, clamp(crest, 0, 0.8)), swell, squeeze };
}

/* ----------------------------------------------------------------------------------------------- the sweep */

interface Grid {
  rows: number;
  cols: number;
  pos: Float32Array;
  col: Float32Array;
  move: Float32Array;
  uv: Float32Array;
}
const grid = (rows: number, cols: number): Grid => {
  const n = rows * (cols + 1);
  return { rows, cols, pos: new Float32Array(n * 3), col: new Float32Array(n * 3), move: new Float32Array(n * 3), uv: new Float32Array(n * 2) };
};

/** A tube of rows and columns as a geometry whose faces and normals look inwards. */
function inward(g: Grid): THREE.BufferGeometry {
  const w = g.cols + 1;
  const nor = new Float32Array(g.pos.length);
  const at = (i: number, j: number, k: number): number => g.pos[(i * w + j) * 3 + k];
  for (let i = 0; i < g.rows; i++)
    for (let j = 0; j < w; j++) {
      const [i0, i1] = [Math.max(0, i - 1), Math.min(g.rows - 1, i + 1)];
      // the first and the last column are the same line of points
      const [j0, j1] = [j === 0 ? g.cols - 1 : j - 1, j === g.cols ? 1 : j + 1];
      const along = [0, 1, 2].map((k) => at(i1, j, k) - at(i0, j, k));
      const round = [0, 1, 2].map((k) => at(i, j1, k) - at(i, j0, k));
      const n = [along[1] * round[2] - along[2] * round[1], along[2] * round[0] - along[0] * round[2], along[0] * round[1] - along[1] * round[0]];
      const len = Math.hypot(n[0], n[1], n[2]) || 1;
      for (let k = 0; k < 3; k++) nor[(i * w + j) * 3 + k] = n[k] / len;
    }
  const idx: number[] = [];
  for (let i = 0; i < g.rows - 1; i++)
    for (let j = 0; j < g.cols; j++) {
      const a = i * w + j;
      idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
    }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(g.pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(g.col, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(g.uv, 2));
  out.setAttribute('move', new THREE.BufferAttribute(g.move, 3));
  out.setIndex(idx);
  return out;
}

/** metres for one tile of the fine relief on the walls */
const TILE = 3.2;

/** The wall of a stretch of track that is not a capillary, from metre to metre. `out` widens it a little at a join. */
function sweep(track: Track, from: number, to: number, detail: number, key: C3, rings: number[]): THREE.BufferGeometry {
  const fr = makeFrame();
  const stops: number[] = [];
  for (let s = from; s < to; ) {
    stops.push(s);
    s += clamp(track.radius(s) * 0.13, 0.3, 0.75) / detail;
  }
  stops.push(to);
  const cols = Math.round(44 * detail);
  const g = grid(stops.length, cols);
  stops.forEach((s, i) => {
    track.frame(s, fr);
    const here = track.stretch(s);
    const r = track.radius(s);
    // a vessel's look passes into the next one's over a few metres
    const edge = Math.min(3, (here.to - here.from) / 3);
    const w = track.wrap(s);
    const other = w - here.from < edge ? track.stretch(here.from - 0.5) : here.to - w < edge ? track.stretch(here.to + 0.5) : here;
    const t = other === here ? 0 : 0.5 * (1 - smooth(0, edge, Math.min(w - here.from, here.to - w)));
    const even = Math.max(0, ...rings.map((v) => 1 - smooth(0.5, 2.2, Math.abs(track.wrap(v - s + 40) - 40))));
    for (let j = 0; j <= cols; j++) {
      const a = (j / cols) * TAU;
      const m = wallOf(here.id, s, a, r, key, even);
      if (t > 0) {
        const o = wallOf(other.id, s, a, r, key, even);
        m.up = lerp(m.up, o.up, t);
        m.colour = blend(m.colour, o.colour, t);
        m.swell = lerp(m.swell, o.swell, t);
        m.squeeze = lerp(m.squeeze, o.squeeze, t);
      }
      const d = r - m.up;
      const q = i * (cols + 1) + j;
      const [cl, cu] = [Math.cos(a) * d, Math.sin(a) * d];
      g.pos.set([fr.p.x + fr.l.x * cl + fr.u.x * cu, fr.p.y + fr.l.y * cl + fr.u.y * cu, fr.p.z + fr.l.z * cl + fr.u.z * cu], q * 3);
      g.col.set(m.colour, q * 3);
      g.move.set([m.swell, m.squeeze, s], q * 3);
      g.uv.set([s / TILE, (j / cols) * Math.max(2, Math.round((TAU * r) / TILE))], q * 2);
    }
  });
  return inward(g);
}

/** A smooth tube round a capillary, `out` metres outside its inner wall. */
function sleeve(track: Track, from: number, to: number, out: number, tile: [number, number], detail: number): THREE.BufferGeometry {
  const fr = makeFrame();
  const rows = Math.ceil(((to - from) / 0.42) * detail) + 1;
  const cols = Math.round(40 * detail);
  const g = grid(rows, cols);
  for (let i = 0; i < rows; i++) {
    const s = lerp(from, to, i / (rows - 1));
    track.frame(s, fr);
    let round = 0;
    let last: [number, number] | null = null;
    for (let j = 0; j <= cols; j++) {
      const a = Math.PI + (j / cols) * TAU;
      const d = track.wall(s, a) + out + 0.05 * soft(Math.cos(a) * 3, Math.sin(a) * 3, s * 0.8);
      const p: [number, number] = [Math.cos(a) * d, Math.sin(a) * d];
      if (last) round += Math.hypot(p[0] - last[0], p[1] - last[1]);
      last = p;
      const q = i * (cols + 1) + j;
      g.pos.set([fr.p.x + fr.l.x * p[0] + fr.u.x * p[1], fr.p.y + fr.l.y * p[0] + fr.u.y * p[1], fr.p.z + fr.l.z * p[0] + fr.u.z * p[1]], q * 3);
      g.col.set([1, 1, 1], q * 3);
      g.move.set([0, 0, s], q * 3);
      // the seam of the texture is on the right, behind the student's back at a stop
      g.uv.set([s / tile[0], round / tile[1]], q * 2);
    }
  }
  return inward(g);
}

/** metres from the thin wall of a capillary to the tissue */
const GAP = 0.75;

/** An alveolus beside a capillary: a ball-shaped room of air. The two walls stand open to each other where they meet. */
interface Sac {
  geometry: THREE.BufferGeometry;
  /** leaves the wall of the capillary's tissue out where it would stand in the room */
  hole: Parameters<typeof moving>[2];
  /** leaves the room's wall out where it would stand in the capillary */
  mouth: Parameters<typeof moving>[2];
}
function airSac(track: Track, s: number, tile: [number, number], detail: number): Sac {
  const fr = track.frame(s, makeFrame());
  const r = 5.2;
  const middle = fr.p.clone().addScaledVector(fr.l, track.wall(s, 0) + 4.3).addScaledVector(fr.u, 1);
  const g = new THREE.SphereGeometry(r, Math.round(44 * detail), Math.round(30 * detail));
  // turned inside out
  const [N, U, idx] = [g.attributes.normal, g.attributes.uv, g.index!.array];
  for (let i = 0; i < N.count; i++) {
    N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));
    U.setXY(i, Math.round((TAU * r) / tile[0]) * U.getX(i), (U.getY(i) * Math.PI * r) / tile[1]);
  }
  for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
  g.setAttribute('move', new THREE.BufferAttribute(new Float32Array(N.count * 3), 3));
  g.translate(middle.x, middle.y, middle.z);
  return {
    geometry: g,
    hole: { name: 'hole', glsl: 'uniform vec4 uRoom;\nbool gone(vec3 p) { return distance(p, uRoom.xyz) < uRoom.w; }', uniforms: { uRoom: { value: new THREE.Vector4(middle.x, middle.y, middle.z, r) } } },
    // the same shape as Track.wall, worked out for every point of the picture
    mouth: {
      name: 'mouth',
      glsl: `uniform vec3 uP; uniform vec3 uF; uniform vec3 uL; uniform vec3 uU; uniform float uR;
        bool gone(vec3 p) {
          vec3 q = p - uP;
          vec2 a = vec2(dot(q, uL), dot(q, uU));
          float d = length(a);
          float bay = 1.0 - smoothstep(${BAY.half.toFixed(1)}, ${(BAY.half + BAY.ease).toFixed(1)}, abs(dot(q, uF)));
          return d < uR + ${BAY.out.toFixed(2)} * bay * pow(max(a.x / max(d, 0.001), 0.0), 0.6) + ${GAP.toFixed(2)};
        }`,
      uniforms: { uP: { value: fr.p }, uF: { value: fr.f }, uL: { value: fr.l }, uU: { value: fr.u }, uR: { value: track.radius(s) } },
    },
  };
}

/* -------------------------------------------------------------------------------------- the fork, in one piece */

/** where the fork is grown rather than swept: from here to here along z */
export const FORK = { from: 50.5, to: 69.5 } as const;

/** Grows one smooth skin round several tubes that meet: a net of points pulled onto the surface (surface nets). */
function grow(tracks: Track[], key: C3, cell: number): THREE.BufferGeometry {
  // each tube as a string of balls
  const chains = tracks.map((t, i) => {
    const balls: number[] = [];
    const p = new THREE.Vector3();
    const start = t.mark('fork') - 14;
    for (let s = start; s < t.mark('fork') + 22; s += 0.8) {
      t.point(s, p);
      if (i > 0 && p.z < 55) continue;
      balls.push(p.x, p.y, p.z, t.radius(s));
    }
    return balls;
  });
  const field = (x: number, y: number, z: number): number => {
    let d = Infinity;
    for (const b of chains) {
      let e = Infinity;
      for (let i = 0; i < b.length; i += 4) e = Math.min(e, Math.hypot(x - b[i], y - b[i + 1], z - b[i + 2]) - b[i + 3]);
      // where two tubes meet, the wall between them is rounded off
      const h = clamp(0.5 + (0.5 * (d - e)) / 1.3, 0, 1);
      d = d === Infinity ? e : lerp(d, e, h) - 1.3 * h * (1 - h);
    }
    return d;
  };
  const lo = [1, -16, FORK.from];
  const n = [26, 24, FORK.to - FORK.from].map((m) => Math.ceil(m / cell) + 1);
  const val = new Float32Array(n[0] * n[1] * n[2]);
  const id = (i: number, j: number, k: number): number => (k * n[1] + j) * n[0] + i;
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) val[id(i, j, k)] = field(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const at = new Int32Array(val.length).fill(-1);
  const [pos, nor, colour, move, uv]: number[][] = [[], [], [], [], []];
  const skin = SKINS.artery;
  for (let k = 0; k < n[2] - 1; k++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        let [x, y, z, m] = [0, 0, 0, 0];
        for (const [a, b] of EDGES) {
          const va = val[id(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))];
          const vb = val[id(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))];
          if (va < 0 === vb < 0) continue;
          const t = va / (va - vb);
          x += (a & 1) + ((b & 1) - (a & 1)) * t;
          y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
          z += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
          m++;
        }
        if (!m) continue;
        const p = [lo[0] + (i + x / m) * cell, lo[1] + (j + y / m) * cell, lo[2] + (k + z / m) * cell];
        const e = 0.15;
        const g = [field(p[0] + e, p[1], p[2]) - field(p[0] - e, p[1], p[2]), field(p[0], p[1] + e, p[2]) - field(p[0], p[1] - e, p[2]), field(p[0], p[1], p[2] + e) - field(p[0], p[1], p[2] - e)];
        const len = Math.hypot(g[0], g[1], g[2]) || 1;
        const bump = 0.12 * soft(p[0] * 0.8 + key[0], p[1] * 0.8, p[2] * 0.6);
        at[id(i, j, k)] = pos.length / 3;
        pos.push(...p.map((q, d) => q - (g[d] / len) * bump));
        nor.push(-g[0] / len, -g[1] / len, -g[2] / len);
        const patch = 0.5 + 0.5 * soft(p[0] * 0.35, p[1] * 0.35, p[2] * 0.3);
        const ring = Math.max(0, Math.sin(p[2] * 2.3 + soft(p[0] * 0.5, p[1] * 0.5, p[2] * 0.3)));
        colour.push(...blend(blend(skin.deep, skin.pale, clamp(patch * 0.8 + 0.25, 0, 1)), skin.crest, 0.3 * ring));
        move.push(0.3, 0, tracks[0].mark('fork') + p[2] - 58);
        uv.push(p[2] / TILE, (p[0] + p[1]) / TILE);
      }
  const idx: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean): void => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) idx.push(a, c, b, b, c, d);
    else idx.push(a, b, c, b, d, c);
  };
  for (let k = 0; k < n[2] - 1; k++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        const v0 = val[id(i, j, k)] < 0;
        if (j && k && v0 !== val[id(i + 1, j, k)] < 0) quad(at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j - 1, k)], at[id(i, j, k)], v0);
        if (i && k && v0 !== val[id(i, j + 1, k)] < 0) quad(at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k - 1)], at[id(i, j, k)], v0);
        if (i && j && v0 !== val[id(i, j, k + 1)] < 0) quad(at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i - 1, j, k)], at[id(i, j, k)], v0);
      }
  const out = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['color', colour, 3], ['uv', uv, 2], ['move', move, 3]] as const) out.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  out.setIndex(idx);
  return out;
}
const EDGES: [number, number][] = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

/* ----------------------------------------------------------------------------------------------- the valves */

/** A valve: two or three flaps on a ring round the vessel, whose free edges meet in the middle when it is shut. */
export class Valve {
  readonly mesh: THREE.Mesh;
  /** 0 shut, 1 open */
  open = 0;
  /** the way it lies on, or null for one that every way passes */
  only: Organ | null = null;
  private shown = -1;
  private readonly pos: THREE.BufferAttribute;
  private static readonly A = 12;
  private static readonly B = 6;

  constructor(readonly s: number, track: Track, private readonly flaps: 2 | 3, private readonly long: number, material: THREE.Material) {
    const [A, B] = [Valve.A, Valve.B];
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(flaps * (A + 1) * (B + 1) * 3), 3);
    g.setAttribute('position', this.pos);
    const colour = new Float32Array(this.pos.array.length);
    const [root, rim] = [col(0xd98f7c), col(0xf7e3d2)];
    const idx: number[] = [];
    for (let f = 0; f < flaps; f++)
      for (let i = 0; i <= A; i++)
        for (let j = 0; j <= B; j++) {
          const q = (f * (A + 1) + i) * (B + 1) + j;
          colour.set(blend(root, rim, smooth(0, 1, j / B)), q * 3);
          if (i < A && j < B) idx.push(q, q + 1, q + B + 1, q + 1, q + B + 2, q + B + 1);
        }
    g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.name = 'blood-run-valve';
    const fr = track.frame(s, makeFrame());
    this.mesh.matrixAutoUpdate = false;
    this.mesh.matrix.makeBasis(fr.l, fr.u, fr.f).setPosition(fr.p);
    this.r = track.radius(s) * 1.03;
    this.set(0);
  }
  private readonly r: number;

  /** Stand the flaps this far open. */
  set(open: number): void {
    this.open = open;
    if (Math.abs(open - this.shown) < 0.004) return;
    this.shown = open;
    const [A, B] = [Valve.A, Valve.B];
    const { r, long, flaps } = this;
    const half = Math.PI / flaps;
    const o = smooth(0, 1, open);
    for (let f = 0; f < flaps; f++) {
      const mid = (f / flaps) * TAU + (flaps === 2 ? 0 : Math.PI / 2);
      for (let i = 0; i <= A; i++) {
        const a = (i / A) * 2 - 1;
        const wall = mid + a * half;
        // where the flap is fixed: a curve that dips upstream in the middle
        const foot = [Math.cos(wall) * r, Math.sin(wall) * r, -long * 0.5 * (1 - a * a)];
        // its free edge: shut, it runs in to the middle and out again along the lines where the flaps meet
        const line = mid + Math.sign(a || 1) * half;
        const shut = [Math.cos(line) * r * Math.abs(a), Math.sin(line) * r * Math.abs(a), long * (0.55 + 0.15 * (1 - Math.abs(a)))];
        const free = [Math.cos(wall) * r * 0.93, Math.sin(wall) * r * 0.93, long * (0.35 + 0.65 * (1 - a * a))];
        for (let j = 0; j <= B; j++) {
          const b = j / B;
          const belly = Math.sin(b * Math.PI) * (1 - o) * 0.12 * r * (1 - a * a);
          const p = [0, 1, 2].map((k) => foot[k] + (lerp(shut[k], free[k], o) - foot[k]) * b);
          const q = (f * (A + 1) + i) * (B + 1) + j;
          this.pos.setXYZ(q, p[0] - Math.cos(mid) * -belly * 0.4, p[1] - Math.sin(mid) * -belly * 0.4, p[2] - belly);
        }
      }
    }
    this.pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
    this.mesh.geometry.computeBoundingSphere();
  }

  dispose(): void {
    this.mesh.geometry.dispose();
  }
}

/* ------------------------------------------------------------------------------------------- the whole network */

interface Piece {
  mesh: THREE.Mesh;
  middle: THREE.Vector3;
  reach: number;
  /** drawn only on the way through this organ; null for what every way shares */
  only: Organ | null;
}

/** the veins of the leg have valves; the veins of the kidneys, the small intestine and the liver have few or none */
function veinValves(t: Track): number[] {
  const vein = t.stretches.find((x) => x.id === 'femoral-vein');
  return vein ? [0.3, 0.55, 0.8].map((k) => lerp(vein.from, vein.to, k)) : [];
}
/** the metres of all the valves on a track */
export function valveRings(t: Track): number[] {
  const from = (id: VesselId): number => t.stretches.filter((x) => x.id === id).at(-1)!.from;
  return [from('aorta'), from('right-ventricle'), from('pulmonary-artery'), from('left-ventricle'), ...veinValves(t)];
}

/** Every vessel of the ride. Pieces far from the camera are not drawn. */
export class Vessels {
  readonly object = new THREE.Group();
  readonly valves: Valve[] = [];
  private readonly pieces: Piece[] = [];
  private readonly wall: THREE.MeshStandardMaterial;
  private readonly flap: THREE.MeshStandardMaterial;
  private readonly lining: THREE.MeshStandardMaterial;
  /** by stop: the tissue behind the wall, and how brightly it shines by itself */
  readonly tissue = new Map<StopId, { material: THREE.MeshStandardMaterial; rest: number }>();
  private readonly trash: { dispose(): void }[] = [];

  /** @param detail 1, or less on the low setting */
  constructor(private readonly tracks: Track[], pores: THREE.Texture | null, readonly drive: Drive, private readonly detail: number) {
    this.object.name = 'blood-run-vessels';
    this.wall = moving(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0, envMapIntensity: 0.5, normalMap: pores, normalScale: new THREE.Vector2(0.55, 0.55) }), drive);
    this.flap = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide, envMapIntensity: 0.5 });
    const lining = liningTex();
    this.lining = new THREE.MeshStandardMaterial({ map: lining, transparent: true, depthWrite: false, roughness: 0.25, envMapIntensity: 0.6 });
    this.trash.push(this.wall, this.flap, this.lining, lining);
  }

  /** What there is to build, one piece at a time, so that the start card never stutters. */
  *build(): Generator<void> {
    const [first] = this.tracks;
    const cell = lerp(0.95, 0.62, this.detail);
    this.add('blood-run-fork', grow(this.tracks, [0, 0, 0], cell), this.wall);
    yield;
    const tail = first.stretches.find((x) => x.id === 'right-atrium')!;
    const lung = first.stretches.find((x) => x.id === 'lung-capillary')!;
    // out from the heart, and back to it from the vena cava: shared by every way
    const forkAt = this.reach(first, FORK.from);
    yield* this.run(first, 0, forkAt + 0.8);
    yield* this.run(first, tail.from - 5, lung.from);
    yield* this.capillary(first, 'lung');
    yield* this.run(first, lung.to, first.length);
    for (const t of this.tracks) {
      let s = this.reach(t, FORK.to - 1);
      const end = t.stretches.find((x) => x.id === 'right-atrium')!.from - 5;
      for (const stop of t.stops) {
        if (stop.id === 'lung') continue;
        const c = t.stretch(stop.s);
        yield* this.run(t, s, c.from, true);
        yield* this.capillary(t, stop.id);
        s = c.to;
      }
      yield* this.run(t, s, end + 0.4, true);
    }
    // the valves: out of the ventricles, into them, and along the vein of the leg
    const from = (t: Track, id: VesselId, last = false): number => (last ? t.stretches.filter((x) => x.id === id).at(-1)! : t.stretches.find((x) => x.id === id)!).from;
    this.valve(first, from(first, 'aorta'), 3, 3.2);
    this.valve(first, from(first, 'right-ventricle'), 3, 3.6);
    this.valve(first, from(first, 'pulmonary-artery'), 3, 3);
    this.valve(first, from(first, 'left-ventricle', true), 2, 3.8);
    for (const t of this.tracks) for (const s of veinValves(t)) this.valve(t, s, 2, 2.8);
  }

  /** the metre at which a line leaves the grown part, z metres south */
  private reach(t: Track, z: number): number {
    const p = new THREE.Vector3();
    let s = 30;
    while (s < t.length && t.point(s, p).z < z) s += 0.1;
    return s;
  }

  private valve(t: Track, s: number, flaps: 2 | 3, long: number): void {
    this.only = t.stretch(s).id === 'femoral-vein' ? t.organ : null;
    const v = new Valve(s, t, flaps, long, this.flap);
    v.only = this.only;
    this.valves.push(v);
    this.add('', v.mesh.geometry, this.flap, v.mesh);
  }

  /** a length of vessel, in pieces short enough for the ones behind to be left out */
  private *run(t: Track, from: number, to: number, own = false): Generator<void> {
    const n = Math.max(1, Math.round((to - from) / 14));
    for (let i = 0; i < n; i++) {
      const [a, b] = [lerp(from, to, i / n), lerp(from, to, (i + 1) / n)];
      // what lies just beyond the fork is seen by everybody
      this.only = own && b > t.mark('fork') + 32 ? t.organ : null;
      this.add(`blood-run-${t.stretch((a + b) / 2).id}`, sweep(t, a, b, this.detail, [t.organ.length, 0, 0], valveRings(t)), this.wall);
      yield;
    }
  }

  private only: Organ | null = null;

  private *capillary(t: Track, id: StopId): Generator<void> {
    this.only = id === 'lung' ? null : t.organ;
    const c = t.stretch(t.mark(id));
    const look = LOOKS[id];
    const { map, bump } = tissueTex(id);
    // the air in an alveolus is bright: its wall is lit through
    const rest = id === 'lung' ? 0.5 : 0;
    const make = (gone?: Parameters<typeof moving>[2]): THREE.MeshStandardMaterial => {
      const mat = moving(new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 5, roughness: 0.5, envMapIntensity: 0.4, emissive: id === 'lung' ? 0xffe2dc : 0xff9c7a, emissiveIntensity: rest }), this.drive, gone);
      this.trash.push(mat);
      return mat;
    };
    this.trash.push(map, bump);
    yield;
    const sac = id === 'lung' ? airSac(t, t.mark(id), look.tile, this.detail) : null;
    const inner = make(sac?.hole);
    const lit = sac ? make(sac.mouth) : inner;
    this.tissue.set(id, { material: lit, rest });
    if (sac) this.add('blood-run-alveolus', sac.geometry, lit);
    this.add(`blood-run-tissue-${id}`, sleeve(t, c.from, c.to, GAP, look.tile, this.detail), inner);
    yield;
    const thin = this.add('blood-run-lining', sleeve(t, c.from - 0.4, c.to + 0.4, 0, [5, 6], this.detail), this.lining);
    thin.renderOrder = 2;
    yield;
  }

  private add(name: string, g: THREE.BufferGeometry, mat: THREE.Material, mesh: THREE.Mesh = new THREE.Mesh(g, mat)): THREE.Mesh {
    if (name) mesh.name = name;
    g.computeBoundingSphere();
    const ball = g.boundingSphere!;
    if (mesh.matrixAutoUpdate) mesh.matrixAutoUpdate = false;
    this.pieces.push({ mesh, middle: ball.center.clone().applyMatrix4(mesh.matrix), reach: ball.radius, only: this.only });
    this.object.add(mesh);
    return mesh;
  }

  /** Draw only what is within sight of the camera (its place in the ride's own space). */
  show(eye: THREE.Vector3, far: number, organ: Organ): void {
    for (const p of this.pieces) p.mesh.visible = (!p.only || p.only === organ) && p.middle.distanceTo(eye) - p.reach < far;
  }

  dispose(): void {
    for (const p of this.pieces) p.mesh.geometry.dispose();
    for (const x of this.trash) x.dispose();
    this.object.removeFromParent();
  }
}
