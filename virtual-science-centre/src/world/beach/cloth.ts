// Everything of cloth that the wind moves: the flags, the parasols' fringes and the three kites with their strings. All
// of it is one mesh whose shape is worked out on the graphics card from the breeze (see breeze.ts): streaming out when
// it blows, hanging when it is slack. The kites fly inland by day and out over the sea at night; when the wind drops they come
// down and hang on their posts.
import * as THREE from 'three';
import { clamp, damp, smooth } from '../../core/math';
import type { Ctx } from '../../core/types';
import type { Batches } from '../hall';
import { cylinderCollider } from '../../core/geo';
import { BREEZE } from './breeze';
import type { FlagSpot, Parasol } from './things';
import { groundY } from './terrain';

/** the posts the kites are tied to, the length of string that is let out, and their colours */
const KITES: { x: number; z: number; string: number; span: number; colours: [number, number, number] }[] = [
  { x: -53.2, z: 106.0, string: 25, span: 1.9, colours: [0xd9402f, 0xf5c63a, 0xf6efe0] },
  { x: -52.6, z: 119.2, string: 31, span: 2.2, colours: [0x2378b8, 0xf6efe0, 0xe5772e] },
  { x: -52.8, z: 140.6, string: 22, span: 1.7, colours: [0x2f9e6e, 0xf5c63a, 0xd9402f] },
];
const POST = 1.55;
/** below this strength a kite cannot stay up */
const LIFT = 0.2;

interface Vertex {
  /** where the piece is fixed: the top of a flag's hoist, the hem of a parasol, or nothing for a kite */
  at: [number, number, number];
  /** flags: along the fly and down from the top, in metres, and the length of the fly. Fringes: x, y, z of the hem's outward normal. Kites: the place on the kite. */
  p: [number, number, number];
  /** which kind (0 flag, 1 fringe, 2 kite, 3 kite's tail), a number of its own, and how far along or down (0 to 1) */
  k: [number, number, number];
  c: THREE.Color;
}

export interface Cloth {
  object: THREE.Group;
  update(dt: number, t: number): void;
  /** 1 by day, 0 at night: how much daylight comes through the cloth */
  setDay(v: number): void;
  dispose(): void;
}

export function buildCloth(ctx: Ctx, near: Batches, colliders: THREE.BufferGeometry[], flags: FlagSpot[], parasols: Parasol[]): Cloth {
  const pos: number[] = [];
  const at: number[] = [];
  const kind: number[] = [];
  const col: number[] = [];
  const push = (v: Vertex): void => void (pos.push(...v.p), at.push(...v.at), kind.push(...v.k), col.push(v.c.r, v.c.g, v.c.b));
  const quad = (a: Vertex, b: Vertex, c: Vertex, d: Vertex): void => [a, b, c, a, c, d].forEach(push);

  /* ---- flags ---- */
  flags.forEach((f, n) => {
    const [NU, NV] = f.w > 0.4 ? [14, 4] : [6, 2];
    const seed = (n * 0.618) % 1;
    const v = (i: number, j: number, c: THREE.Color): Vertex => {
      const u = i / NU;
      const narrow = f.cut === 'pennant' ? 1 - 0.82 * u : 1;
      const down = (0.5 + (j / NV - 0.5) * narrow) * f.h;
      return { at: f.at, p: [u * f.w, down, f.w], k: [0, seed, u], c };
    };
    for (let i = 0; i < NU; i++)
      for (let j = 0; j < NV; j++) {
        const c = new THREE.Color(f.colours[j < NV / 2 ? 0 : 1]);
        // a white bar near the hoist of the long pennants
        if (f.cut === 'pennant' && f.w > 1 && i > 1 && i < 4) c.set(0xf6efe0);
        quad(v(i, j, c), v(i, j + 1, c), v(i + 1, j + 1, c), v(i + 1, j, c));
      }
  });

  /* ---- the fringes round the parasols: short tongues of cloth, each free at its lower edge ---- */
  const m = new THREE.Matrix4();
  const w = new THREE.Vector3();
  for (const p of parasols) {
    m.makeRotationFromEuler(new THREE.Euler(p.tilt, p.turn, 0, 'YXZ')).setPosition(p.x, p.y, p.z);
    const N = 32;
    for (let i = 0; i < N; i++) {
      const hem = (k: number): { at: [number, number, number]; n: [number, number, number] } => {
        const a = ((i + k) / N) * Math.PI * 2;
        const local = (((i + k) / N) * 8) % 1;
        w.set(Math.sin(a) * p.r, p.h - 0.3 - 0.07 * Math.sin(local * Math.PI), Math.cos(a) * p.r).applyMatrix4(m);
        const o: [number, number, number] = [w.x, w.y, w.z];
        w.set(Math.sin(a), 0, Math.cos(a)).transformDirection(m);
        return { at: o, n: [w.x, w.y, w.z] };
      };
      const c = new THREE.Color(p.colours[(Math.floor(i / 4) + 1) % 2]);
      const [a, b] = [hem(0.04), hem(0.96)];
      const v = (h: typeof a, down: number): Vertex => ({ at: h.at, p: h.n, k: [1, (i * 0.37) % 1, down], c });
      quad(v(a, 0), v(a, 0.6), v(b, 0.6), v(b, 0));
      // rounded at the foot
      const foot = { at: [(a.at[0] + b.at[0]) / 2, (a.at[1] + b.at[1]) / 2, (a.at[2] + b.at[2]) / 2] as [number, number, number], n: a.n };
      push(v(a, 0.6));
      push(v(foot, 1));
      push(v(b, 0.6));
    }
  }

  /* ---- kites: a diamond with a bowed cross-spar and a long tail of ribbons ---- */
  KITES.forEach((k, n) => {
    const s = k.span;
    const [top, left, right, low]: [number, number, number][] = [[0, 0.42 * s, 0], [-0.5 * s, 0.1 * s, -0.09 * s], [0.5 * s, 0.1 * s, -0.09 * s], [0, -0.68 * s, 0]];
    const mid: [number, number, number] = [0, 0.1 * s, 0.03 * s];
    const v = (p: [number, number, number], c: number): Vertex => ({ at: [0, 0, 0], p, k: [2, n, 0], c: new THREE.Color(c) });
    for (const [a, b, c] of [[top, left, 0], [top, right, 1], [low, left, 1], [low, right, 0]] as const) [v(mid, k.colours[c]), v(a, k.colours[c]), v(b, k.colours[c])].forEach(push);
    const SEG = 22;
    const long = 2.4 * s;
    for (let i = 0; i < SEG; i++) {
      const c = new THREE.Color(k.colours[i % 3]);
      const q = (u: number, side: number): Vertex => ({ at: [0, 0, 0], p: [side * 0.05 * (1 + 0.6 * ((i + 1) % 2)), -0.68 * s, u * long], k: [3, n, u], c });
      quad(q(i / SEG, -1), q((i + 1) / SEG, -1), q((i + 1) / SEG, 1), q(i / SEG, 1));
    }
  });

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3));
  const day = { value: 1 };
  const kites = { value: KITES.map(() => new THREE.Matrix4()) };
  const calm = ctx.reducedMotion ? 0.12 : 1;
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTime: ctx.time, uBreeze: BREEZE, uKites: kites });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 aAt; attribute vec3 aKind; uniform float uTime; uniform float uBreeze; uniform mat4 uKites[${KITES.length}];
        vec3 clothAt; vec3 clothN;
        void clothing(){
          float t = uTime * ${calm.toFixed(2)}; float hard = abs(uBreeze); float side = clamp(uBreeze * 3.0, -1.0, 1.0);
          if (aKind.x < 0.5) {
            // a flag: its fly points where the wind goes, and sinks to the pole as the wind drops
            float u = aKind.z; float up = smoothstep(0.02, 0.62, hard);
            float gust = 0.5 + 0.5 * sin(t * 1.7 + aKind.y * 40.0);
            float droop = mix(1.45, 0.06 + 0.1 * gust, up);
            vec2 d = vec2(cos(droop) * side, -sin(droop));
            // near the hoist the cloth is held; further out it follows the wind
            float bend = mix(0.75, 1.0, smoothstep(0.0, 0.35, u));
            vec2 way = normalize(vec2(d.x * bend + 0.02, d.y));
            float phase = position.x * 5.2 / max(0.4, position.z * 0.55) - t * (3.0 + 6.5 * hard) + aKind.y * 20.0 + position.y * 1.2;
            float amp = position.z * (0.015 + 0.075 * up) * smoothstep(0.0, 0.5, u);
            float wave = sin(phase) * amp;
            // hanging, it falls into folds
            float fold = sin(position.x * 16.0 / position.z + aKind.y * 9.0) * 0.07 * position.z * (1.0 - up) * smoothstep(0.0, 0.3, u);
            clothAt = aAt + vec3(way * position.x, 0.0) - vec3(0.0, position.y * mix(0.72, 1.0, up), 0.0) + vec3(0.0, wave * 0.25, wave + fold);
            // (hung flags gather towards the pole)
            clothAt.x += (1.0 - up) * 0.12 * position.z * u * (side >= 0.0 ? 1.0 : -1.0) * (0.4 + 0.6 * sin(position.y * 7.0));
            float slope = cos(phase) * amp * 5.2 / max(0.4, position.z * 0.55);
            clothN = normalize(vec3(-slope * way.x, -slope * way.y, 1.0));
          } else if (aKind.x < 1.5) {
            // a tongue of a parasol's fringe swings out to leeward
            float flap = sin(t * (5.0 + 5.0 * hard) + aKind.y * 50.0) * (0.04 + 0.22 * hard);
            float a = uBreeze * 1.0 + flap;
            clothAt = aAt + vec3(sin(a), -cos(a), 0.25 * sin(t * 4.0 + aKind.y * 30.0) * hard) * aKind.z * 0.2;
            clothN = position;
          } else {
            mat4 k = uKites[int(aKind.y + 0.5)];
            vec3 p = position;
            if (aKind.x > 2.5) {
              // the tail trails behind and wags
              float u = aKind.z; float along = position.z;
              vec3 foot = (k * vec4(position.x, position.y, 0.0, 1.0)).xyz;
              vec3 trail = vec3(side * (0.35 + 0.55 * hard), -0.95 + 0.25 * hard, 0.0);
              float wag = sin(along * 1.7 - t * (2.0 + 4.0 * hard) + aKind.y * 2.0) * 0.32 * u * (0.25 + hard);
              clothAt = foot + trail * along + vec3(wag * 0.3, 0.0, wag);
              clothN = vec3(0.0, 0.3, 1.0);
            } else {
              clothAt = (k * vec4(p, 1.0)).xyz;
              clothN = normalize(mat3(k) * vec3(p.x * 0.5, 0.0, 1.0));
            }
          }
        }`)
      .replace('#include <beginnormal_vertex>', 'clothing(); vec3 objectNormal = clothN;')
      .replace('#include <begin_vertex>', 'vec3 transformed = clothAt;');
    // light comes through thin cloth: the side away from the Sun is not dark
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.16 * uDay;').replace('#include <common>', '#include <common>\nuniform float uDay;');
    shader.uniforms.uDay = day;
  };
  material.customProgramCacheKey = () => `beach-cloth:${calm}`;
  const mesh = new THREE.Mesh(g, material);
  mesh.name = 'beach-cloth';
  mesh.frustumCulled = false;
  mesh.userData.live = true;

  /* ---- the strings ---- */
  const SEG = 14;
  const line = new THREE.BufferGeometry();
  const points = new Float32Array(KITES.length * SEG * 2 * 3);
  const attribute = new THREE.BufferAttribute(points, 3).setUsage(THREE.DynamicDrawUsage);
  line.setAttribute('position', attribute);
  const strings = new THREE.LineSegments(line, new THREE.LineBasicMaterial({ color: 0xe9e4d6, transparent: true, opacity: 0.75 }));
  strings.name = 'beach-kite-strings';
  strings.frustumCulled = false;
  strings.userData.live = true;

  /* ---- the posts ---- */
  for (const k of KITES) {
    const y = groundY(k.x, k.z);
    near.timber.cyl(0.06, 0.075, POST + 0.2, k.x, y - 0.2, k.z, 0x8d7150, 8);
    near.steel.cyl(0.028, 0.028, 0.3, k.x, y + POST - 0.06, k.z, 0xcfd6d8, 7);
    near.paint.cyl(0.09, 0.09, 0.05, k.x, y + POST - 0.42, k.z, k.colours[0], 10);
    near.paint.cyl(0.09, 0.09, 0.05, k.x, y + POST - 0.62, k.z, k.colours[0], 10);
    near.paint.cyl(0.06, 0.06, 0.16, k.x, y + POST - 0.58, k.z, 0xe9e4d6, 10);
    colliders.push(cylinderCollider(k.x, k.z, 0.1, 1.6, y));
  }

  const state = KITES.map(() => ({ out: Math.abs(BREEZE.value) > LIFT ? 1 : 0, side: BREEZE.value < 0 ? -1 : 1 }));
  const [e, v, s] = [new THREE.Euler(), new THREE.Vector3(), new THREE.Vector3(1, 1, 1)];
  const q = new THREE.Quaternion();
  const [a, b] = [new THREE.Vector3(), new THREE.Vector3()];

  return {
    object: new THREE.Group().add(mesh, strings),
    update(dt, t0) {
      const t = t0 * calm;
      const w = BREEZE.value;
      const hard = Math.abs(w);
      KITES.forEach((k, i) => {
        const o = state[i];
        // reeled in when there is too little wind, and let out again on whichever side it then blows to
        const fly = hard > LIFT && (o.out < 0.02 || Math.sign(w) === o.side) ? 1 : 0;
        if (o.out < 0.02 && hard > LIFT) o.side = Math.sign(w);
        o.out = clamp(o.out + (fly - o.out) * damp(0.35, dt), 0, 1);
        if (!fly && o.out < 0.021) o.out = 0;
        const out = smooth(0, 1, o.out);
        const y0 = groundY(k.x, k.z) + POST;
        const len = 0.5 + (k.string - 0.5) * out * (0.72 + 0.28 * smooth(0.2, 0.9, hard));
        const climb = (0.62 + 0.34 * smooth(0.25, 0.95, hard) + 0.05 * Math.sin(t * 0.43 + i * 2)) * out;
        const swing = (0.2 * Math.sin(t * 0.31 + i * 1.7) + 0.09 * Math.sin(t * 0.83 + i)) * out;
        const flat = Math.cos(climb) * len;
        v.set(k.x + o.side * flat * Math.cos(swing), y0 + Math.sin(climb) * len - (1 - out) * 0.75, k.z + flat * Math.sin(swing) + (1 - out) * 0.12);
        // it looks back down its string, tilted by the wind; on its post it hangs straight down
        e.set((0.5 + 0.12 * Math.sin(t * 1.3 + i)) * out, (-o.side * Math.PI) / 2 * out - swing * out, (0.16 * Math.sin(t * 0.9 + i * 3) + swing * 0.7) * out, 'YXZ');
        kites.value[i].compose(v, q.setFromEuler(e), s);
        // the string sags a little under its own weight
        a.set(k.x, y0, k.z);
        b.copy(v);
        for (let j = 0; j < SEG; j++)
          for (const n of [0, 1]) {
            const u = (j + n) / SEG;
            const at = (i * SEG + j) * 6 + n * 3;
            points[at] = a.x + (b.x - a.x) * u;
            points[at + 1] = a.y + (b.y - a.y) * u - 0.07 * len * out * 4 * u * (1 - u) * (1.3 - hard);
            points[at + 2] = a.z + (b.z - a.z) * u;
          }
      });
      attribute.needsUpdate = true;
    },
    setDay(v: number) {
      day.value = v;
    },
    dispose() {
      g.dispose();
      material.dispose();
      line.dispose();
      (strings.material as THREE.Material).dispose();
    },
  };
}
