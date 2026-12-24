// The plants of the film: tall conifers, broad-leaved trees, fan palms, ferns and horsetails, as they grew by the rivers of
// western North America 66 million years ago. There is no grass: it hardly grew there yet. All plants share one picture of
// leaves and one set of dials, so that the whole landscape can wither, burn, lie under ash and turn green again.
import * as THREE from 'three';
import { rng, TAU } from '../../core/math';
import { cutoutTex } from '../../world/campus/base/kit';
import { NOISE } from '../kit/glsl';

/** the dials of a landscape */
export interface Env {
  time: THREE.IUniform<number>;
  /** how strongly the leaves move */
  wind: THREE.IUniform<number>;
  /** 0 green, 1 brown and mostly bare */
  dead: THREE.IUniform<number>;
  /** grey dust and frost on everything that faces up */
  ash: THREE.IUniform<number>;
  /** the way to the Sun, and the light that shines through leaves from behind */
  sun: THREE.IUniform<THREE.Vector3>;
  through: THREE.IUniform<THREE.Color>;
  /** how large the plants have grown: 1 is full size */
  grow: THREE.IUniform<number>;
}
export const makeEnv = (): Env => ({ time: { value: 0 }, wind: { value: 1 }, dead: { value: 0 }, ash: { value: 0 }, sun: { value: new THREE.Vector3(0, 1, 0) }, through: { value: new THREE.Color(0, 0, 0) }, grow: { value: 1 } });

/* ---- the picture of leaves: four squares ---- */
const S = 512;
function paintLeaves(c: CanvasRenderingContext2D): void {
  const r = rng(77);
  const shade = (k: number): string => `rgb(${Math.round(150 + 80 * k)},${Math.round(165 + 75 * k)},${Math.round(125 + 70 * k)})`;
  const at = (i: number, j: number, draw: () => void): void => {
    c.save();
    c.beginPath();
    c.rect(i * S + 4, j * S + 4, S - 8, S - 8);
    c.clip();
    c.translate(i * S, j * S);
    draw();
    c.restore();
  };
  // a bough of a conifer: from the stem on the left to its tip on the right
  at(0, 0, () => {
    c.lineCap = 'round';
    const twig = (x: number, y: number, a: number, long: number, w: number): void => {
      const n = Math.round(long / 5);
      for (let k = 0; k < n; k++) {
        const u = k / n;
        const [px, py] = [x + Math.cos(a) * long * u, y + Math.sin(a) * long * u];
        const l = w * (1 - u * 0.55);
        for (const s of [-1, 1]) {
          c.strokeStyle = shade(0.15 + r() * 0.7);
          c.lineWidth = 3.4;
          c.beginPath();
          c.moveTo(px, py);
          c.lineTo(px + Math.cos(a + s * 0.85) * l, py + Math.sin(a + s * 0.85) * l);
          c.stroke();
        }
      }
      c.strokeStyle = 'rgb(120,104,80)';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long);
      c.stroke();
    };
    for (let k = 0; k < 17; k++) {
      const u = k / 17;
      const long = 215 * Math.sin((0.16 + 0.84 * u) * Math.PI * 0.9) * (1 - u * 0.42) + 26;
      for (const s of [-1, 1]) twig(18 + u * 440, 256 + s * 2, s * (0.95 - u * 0.35) + (r() - 0.5) * 0.15, long, 20);
    }
    twig(18, 256, 0, 478, 20);
  });
  // a spray of broad leaves
  at(1, 0, () => {
    for (let k = 0; k < 74; k++) {
      const a = r() * TAU;
      const d = 205 * Math.sqrt(r());
      c.save();
      c.translate(256 + Math.cos(a) * d, 256 + Math.sin(a) * d);
      c.rotate(a + (r() - 0.5) * 1.6);
      const l = 34 + r() * 24;
      const w = l * (0.36 + r() * 0.12);
      c.fillStyle = shade(r());
      c.beginPath();
      c.moveTo(-l * 0.4, 0);
      c.bezierCurveTo(-l * 0.1, -w, l * 0.6, -w * 0.9, l, 0);
      c.bezierCurveTo(l * 0.6, w * 0.9, -l * 0.1, w, -l * 0.4, 0);
      c.fill();
      c.strokeStyle = 'rgba(235,245,205,0.6)';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(-l * 0.4, 0);
      c.lineTo(l * 0.9, 0);
      c.stroke();
      c.restore();
    }
  });
  // the frond of a fern, from its foot on the left
  at(0, 1, () => {
    for (let k = 0; k < 27; k++) {
      const u = k / 27;
      const x = 34 + u * 450;
      const long = (u < 0.18 ? 70 + 640 * u : 185 * Math.pow(1 - (u - 0.18) / 0.82, 0.8)) + 8;
      for (const s of [-1, 1]) {
        const a = s * (1.22 - u * 0.45);
        const m = Math.max(3, Math.round(long / 11));
        for (let q = 0; q < m; q++) {
          const v = q / m;
          const [px, py] = [x + Math.cos(a) * long * v, 256 + Math.sin(a) * long * v];
          c.fillStyle = shade(0.2 + 0.5 * v + r() * 0.3);
          c.beginPath();
          c.ellipse(px, py, 10.5 * (1 - v * 0.6), 6.4 * (1 - v * 0.5), a + 0.5, 0, TAU);
          c.ellipse(px, py, 10.5 * (1 - v * 0.6), 6.4 * (1 - v * 0.5), a - 0.5, 0, TAU);
          c.fill();
        }
      }
    }
    c.strokeStyle = 'rgb(150,140,92)';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(4, 256);
    c.lineTo(490, 256);
    c.stroke();
  });
  // the leaf of a fan palm: its stalk on the left
  at(1, 1, () => {
    const n = 27;
    for (let k = 0; k < n; k++) {
      const a = ((k / (n - 1)) * 2 - 1) * 1.95;
      const l = 300 * (0.72 + 0.28 * Math.cos(a * 0.75));
      c.save();
      c.translate(168, 256);
      c.rotate(a);
      c.fillStyle = shade(k % 2 ? 0.25 + r() * 0.2 : 0.65 + r() * 0.3);
      c.beginPath();
      c.moveTo(0, -4);
      c.lineTo(l * 0.62, -13);
      c.lineTo(l, 0);
      c.lineTo(l * 0.62, 13);
      c.lineTo(0, 4);
      c.fill();
      c.restore();
    }
    c.strokeStyle = 'rgb(150,150,95)';
    c.lineWidth = 11;
    c.beginPath();
    c.moveTo(4, 256);
    c.lineTo(172, 256);
    c.stroke();
  });
}
let leaves: { map: THREE.DataTexture; users: number } | null = null;

/** The stuff all plants are made of. `leaf` in the geometry tells leaves (1) from wood (0), `flex` how far a point sways. */
export function plantStuff(env: Env): { mat: THREE.MeshStandardMaterial; depth: THREE.MeshDepthMaterial; dispose(): void } {
  leaves ??= { map: cutoutTex(S * 2, S * 2, paintLeaves, [150, 165, 120]), users: 0 };
  leaves.users++;
  const mine = leaves;
  const mat = new THREE.MeshStandardMaterial({ map: mine.map, vertexColors: true, side: THREE.DoubleSide, roughness: 0.78, metalness: 0 });
  const sway = `{
    transformed *= grow;
    vec4 o_ = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float w_ = flex * wind;
    transformed.x += w_ * (sin(time * 1.1 + o_.x * 0.31 + position.y * 0.6) * 0.6 + sin(time * 2.9 + o_.z * 0.7 + position.z * 2.0) * 0.25);
    transformed.z += w_ * cos(time * 0.9 + o_.z * 0.27 + position.x * 0.8) * 0.45;
    vL = leaf; vKey = fract(sin(dot(o_.xz, vec2(12.9898, 78.233))) * 43758.5) ;
  }`;
  const headV = 'attribute float leaf; attribute float flex; uniform float time; uniform float wind; uniform float grow; varying float vL; varying float vKey; varying vec3 vWp;';
  // a withered plant loses its leaves in patches, not all at once
  const cut = `if (vL > 0.5) { if (diffuseColor.a < 0.42) discard; float gone = h1(floor(vMapUv.x * 26.0) + 57.0 * floor(vMapUv.y * 26.0) + vKey * 91.0); if (gone < dead * 0.72 - 0.02) discard; } diffuseColor.a = 1.0;`;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, env);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${headV}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${sway}\nvWp = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}\nuniform float dead; uniform float ash; uniform vec3 sun; uniform vec3 through; varying float vL; varying float vKey; varying vec3 vWp;`)
      .replace('#include <map_fragment>', '#ifdef USE_MAP\n vec4 tex_ = texture2D(map, vMapUv); if (vL > 0.5) diffuseColor *= tex_; else diffuseColor.rgb *= 0.72 + 0.5 * n3(vWp * vec3(9.0, 1.6, 9.0));\n#endif')
      .replace('#include <color_fragment>', `#include <color_fragment>\n${cut}
        { float y = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)); float d = clamp(dead * 1.25 - 0.25 * vKey, 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, y * vec3(1.0, 0.72, 0.42), d * 0.9); }`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (vL > 0.5) normal = normalize(vNormal);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n{ vec3 wn = inverseTransformDirection(normalize(vNormal), viewMatrix); float a_ = ash * smoothstep(-0.1, 0.75, wn.y + (n3(vWp * 3.0) - 0.5) * 0.7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.43, 0.45), a_ * 0.85); }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vL > 0.5) { vec3 e_ = normalize(vWp - cameraPosition); float k_ = pow(max(0.0, dot(e_, sun)), 3.0) * 0.8 + 0.2 * max(0.0, dot(e_, sun)); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.15, 1.2, 0.5) * through * k_ * (1.0 - ash) * (1.0 - 0.8 * dead); }');
  };
  mat.customProgramCacheKey = () => 'flora';
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mine.map, side: THREE.DoubleSide });
  depth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, env);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${headV}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${sway}\nvWp = vec3(0.0);`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}\nuniform float dead; varying float vL; varying float vKey; varying vec3 vWp;`)
      .replace('#include <map_fragment>', `diffuseColor = texture2D(map, vMapUv);\n${cut}`);
  };
  depth.customProgramCacheKey = () => 'flora-depth';
  return {
    mat,
    depth,
    dispose() {
      if (--mine.users > 0) return;
      mine.map.dispose();
      if (leaves === mine) leaves = null;
    },
  };
}

/* ---- the shapes ---- */
export class Build {
  private pos: number[] = [];
  private nor: number[] = [];
  private uv: number[] = [];
  private col: number[] = [];
  private leaf: number[] = [];
  private flex: number[] = [];
  private index: number[] = [];
  /** A strip of leaf from `a`, `long` in the direction `yaw`, bent: `rise` and `drop` give the height at its middle and end. */
  strip(o: { a: number[]; yaw: number; long: number; wide: number; rise: number; drop: number; segs: number; roll?: number; cell: [number, number]; normal(p: number[]): number[]; tint: number[]; flex: number; from?: number }): void {
    const base = this.pos.length / 3;
    const [s, c] = [Math.sin(o.yaw), Math.cos(o.yaw)];
    const roll = o.roll ?? 0;
    for (let i = 0; i <= o.segs; i++) {
      const u = i / o.segs;
      const d = o.long * Math.sin(u * 1.45) * 1.007;
      const y = o.rise * Math.sin(u * Math.PI) + o.drop * u * u;
      for (const v of [-1, 1]) {
        const side = (v * o.wide) / 2;
        const [sx, sy] = [side * Math.cos(roll), side * Math.sin(roll)];
        const p = [o.a[0] + s * d + c * sx, o.a[1] + y + sy, o.a[2] + c * d - s * sx];
        this.pos.push(...p);
        this.nor.push(...o.normal(p));
        const f = o.from ?? 0.01;
        this.uv.push((o.cell[0] + f + u * (0.98 - f)) / 2, 1 - (o.cell[1] + 0.5 + v * 0.49) / 2);
        const dark = 0.62 + 0.38 * u;
        this.col.push(o.tint[0] * dark, o.tint[1] * dark, o.tint[2] * dark);
        this.leaf.push(1);
        this.flex.push(o.flex * u);
      }
      if (i) {
        const k = base + i * 2;
        this.index.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
    }
  }
  /** a flat spray of leaves with its middle at p, facing n */
  card(p: number[], n: THREE.Vector3, turn: number, size: number, cell: [number, number], normal: number[], tint: number[], flex: number): void {
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), turn));
    const base = this.pos.length / 3;
    const v = new THREE.Vector3();
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      v.set((x * size) / 2, (y * size) / 2, 0).applyQuaternion(q);
      this.pos.push(p[0] + v.x, p[1] + v.y, p[2] + v.z);
      this.nor.push(...normal);
      this.uv.push((cell[0] + 0.5 + x * 0.48) / 2, 1 - (cell[1] + 0.5 - y * 0.48) / 2);
      this.col.push(...tint);
      this.leaf.push(1);
      this.flex.push(flex);
    }
    this.index.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }
  /** wood: a round bar through points, each with its radius */
  wood(rows: [number, number, number, number][], round: number, tint: number[], bend = 0): void {
    const base = this.pos.length / 3;
    rows.forEach(([x, y, z, r], j) => {
      for (let i = 0; i <= round; i++) {
        const a = (i / round) * TAU;
        this.pos.push(x + Math.sin(a) * r, y, z + Math.cos(a) * r);
        this.nor.push(Math.sin(a), 0.1, Math.cos(a));
        this.uv.push(0.25, 0.25);
        this.col.push(...tint);
        this.leaf.push(0);
        this.flex.push(bend * (j / (rows.length - 1)) ** 2);
      }
      if (j) for (let i = 0; i < round; i++) {
        const [k, p] = [base + j * (round + 1) + i, base + (j - 1) * (round + 1) + i];
        this.index.push(p, p + 1, k, p + 1, k + 1, k);
      }
    });
  }
  geo(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    const f = (n: string, a: number[], k: number): void => void g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    f('position', this.pos, 3);
    f('normal', this.nor, 3);
    f('uv', this.uv, 2);
    f('color', this.col, 3);
    f('leaf', this.leaf, 1);
    f('flex', this.flex, 1);
    g.setIndex(this.index);
    return g;
  }
}
export const unit = (x: number, y: number, z: number): number[] => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};

/** A tall conifer like the dawn redwood, 15 m high */
export function conifer(seed: number, fine = 1): THREE.BufferGeometry {
  const r = rng(seed);
  const b = new Build();
  const H = 15;
  b.wood([[0, -0.4, 0, 0.46], [0, 0.6, 0, 0.3], [0.05, 5, 0.04, 0.22], [0, 10, 0.05, 0.12], [0, H - 0.4, 0, 0.03]], 7, [0.34, 0.23, 0.16], 0.25);
  const n = Math.round(17 * fine);
  for (let k = 0; k < n; k++) {
    const u = k / n;
    const y = 2.1 + u * (H - 2.3);
    const long = 3.5 * Math.pow(1 - u, 0.72) * (0.85 + r() * 0.3) + 0.35;
    const m = u > 0.8 ? 4 : 6;
    for (let i = 0; i < m; i++) {
      const yaw = ((i + (k % 2) * 0.5 + (r() - 0.5) * 0.5) / m) * TAU;
      const g = 0.8 + r() * 0.35;
      b.strip({ a: [0, y + (r() - 0.5) * 0.4, 0], yaw, long, wide: long * 0.68, rise: long * 0.1, drop: -long * (0.3 - 0.35 * u), segs: u > 0.6 ? 1 : 2, roll: (i % 2 ? 1 : -1) * (0.35 + r() * 0.4), cell: [0, 0], normal: (p) => unit(p[0], 0.8 + (p[1] - y) * 0.4, p[2]), tint: [0.2 * g, 0.34 * g, 0.15 * g], flex: 0.05 + 0.05 * u });
    }
  }
  // the tip
  for (const a of [0, 1.57]) b.strip({ a: [0, H - 1.1, 0], yaw: a, long: 0.02, wide: 0.7, rise: 0, drop: 1.8, segs: 1, cell: [0, 0], normal: () => [0, 1, 0], tint: [0.22, 0.36, 0.16], flex: 0.12 });
  return b.geo();
}

/** A broad-leaved tree, related to the laurels and planes, 9 m high */
export function broadleaf(seed: number, cards = 84): THREE.BufferGeometry {
  const r = rng(seed);
  const b = new Build();
  const bark = [0.4, 0.34, 0.27];
  b.wood([[0, -0.4, 0, 0.42], [0.05, 0.6, 0, 0.26], [0.18, 2.2, 0.1, 0.2], [0.1, 3.6, 0.12, 0.17], [0.05, 6.4, 0, 0.06]], 7, bark, 0.12);
  const tops: number[][] = [[0.1, 7.1, 0, 2.1]];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + r() * 0.8;
    const d = 1.9 + r() * 0.9;
    const y = 4.6 + r() * 1.5;
    b.wood([[0.12, 2.6 + i * 0.25, 0.1, 0.13], [Math.sin(a) * d * 0.5, 3.9 + i * 0.12, Math.cos(a) * d * 0.5, 0.085], [Math.sin(a) * d, y, Math.cos(a) * d, 0.03]], 5, bark, 0.1);
    tops.push([Math.sin(a) * d, y + 0.3, Math.cos(a) * d, 1.65 + r() * 0.5]);
  }
  const n = new THREE.Vector3();
  for (let i = 0; i < cards; i++) {
    const [cx, cy, cz, cr] = tops[i % tops.length];
    n.set(r() * 2 - 1, r() * 1.7 - 0.6, r() * 2 - 1).normalize();
    const d = cr * (0.55 + 0.45 * r());
    const p = [cx + n.x * d, cy + n.y * d * 0.8, cz + n.z * d];
    const out = unit(p[0], (p[1] - 4.6) * 0.8 + 0.6, p[2]);
    n.x += (r() - 0.5) * 0.9;
    n.y += (r() - 0.5) * 0.9 + 0.3;
    n.normalize();
    const g = (0.62 + 0.5 * Math.min(1, Math.max(0, (p[1] - 3.6) / 4.5))) * (0.85 + r() * 0.3);
    b.card(p, n, r() * TAU, 1.7 + r() * 0.8, [1, 0], out, [0.29 * g, 0.42 * g, 0.14 * g], 0.12);
  }
  return b.geo();
}

/** A fan palm, 5 m high */
export function fanPalm(seed: number): THREE.BufferGeometry {
  const r = rng(seed);
  const b = new Build();
  const H = 3.8;
  b.wood([[0, -0.3, 0, 0.24], [0.02, 0.3, 0, 0.18], [0.1, 2, 0.05, 0.15], [0.05, H, 0, 0.17]], 7, [0.36, 0.3, 0.22], 0.1);
  for (let i = 0; i < 20; i++) {
    const u = i / 20;
    const yaw = i * 2.4 + r() * 0.3;
    const up = 1.5 - u * 2.3;
    const g = 0.75 + 0.35 * (1 - u) + r() * 0.12;
    const dry = u > 0.86;
    b.strip({ a: [0.05, H - 0.05, 0], yaw, long: 1.75 + r() * 0.35 - (1 - u) * 0.5, wide: 1.85, rise: 0.25, drop: up * 1.15 - (dry ? 0.8 : 0), segs: 2, roll: (r() - 0.5) * 0.5, cell: [1, 1], normal: (p) => unit(p[0], 0.9 + (p[1] - H) * 0.5, p[2]), tint: dry ? [0.5, 0.4, 0.22] : [0.26 * g, 0.4 * g, 0.16 * g], flex: 0.09 });
  }
  return b.geo();
}

/** A fern, one metre across */
export function fern(seed: number, fronds = 11, segs = 3): THREE.BufferGeometry {
  const r = rng(seed);
  const b = new Build();
  for (let i = 0; i < fronds; i++) {
    const yaw = (i / fronds) * TAU + (r() - 0.5) * 0.4;
    const inner = i % 3 === 0;
    const long = (inner ? 0.42 : 0.6) * (0.85 + r() * 0.35);
    const g = 0.8 + r() * 0.35;
    b.strip({ a: [0, 0.0, 0], yaw, long, wide: long * 0.62, rise: inner ? 0.34 : 0.3, drop: inner ? 0.24 : -0.02 - r() * 0.1, segs, roll: (r() - 0.5) * 0.4, cell: [0, 1], normal: (p) => unit(p[0] * 0.7, 1, p[2] * 0.7), tint: [0.3 * g, 0.47 * g, 0.15 * g], flex: 0.05 });
  }
  return b.geo();
}

/** Horsetails: jointed green stalks that stand in the wet ground by the water, half a metre high */
export function horsetails(seed: number): THREE.BufferGeometry {
  const r = rng(seed);
  const b = new Build();
  for (let i = 0; i < 9; i++) {
    const a = r() * TAU;
    const d = 0.3 * Math.sqrt(r());
    const h = 0.45 + r() * 0.55;
    const [x, z] = [Math.sin(a) * d, Math.cos(a) * d];
    b.wood([[x, 0, z, 0.013], [x * 1.12, h * 0.6, z * 1.12, 0.012], [x * 1.25, h, z * 1.25, 0.002]], 3, [0.24, 0.38, 0.17], 0.04);
  }
  return b.geo();
}

/** A bush with white flowers, like the first magnolias; one metre high */
export function flowerBush(seed: number): THREE.BufferGeometry {
  const r = rng(seed);
  const b = new Build();
  const n = new THREE.Vector3();
  for (let i = 0; i < 16; i++) {
    n.set(r() * 2 - 1, r() * 1.2, r() * 2 - 1).normalize();
    const p = [n.x * 0.5, 0.35 + n.y * 0.4, n.z * 0.5];
    const g = 0.75 + r() * 0.4;
    b.card(p, n.clone(), r() * TAU, 0.8, [1, 0], unit(p[0], p[1], p[2]), [0.24 * g, 0.4 * g, 0.14 * g], 0.05);
  }
  for (let i = 0; i < 11; i++) {
    n.set(r() * 2 - 1, 0.35 + r() * 1.1, r() * 2 - 1).normalize();
    const p = [n.x * 0.62, 0.42 + n.y * 0.5, n.z * 0.62];
    // six petals in a cup
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU;
      const [dx, dz] = [Math.sin(a), Math.cos(a)];
      const w = 0.022;
      b.wood([[p[0], p[1], p[2], 0.006], [p[0] + dx * 0.045, p[1] + 0.045, p[2] + dz * 0.045, w], [p[0] + dx * 0.085, p[1] + 0.085, p[2] + dz * 0.085, 0.004]], 3, [1.5, 1.4, 1.25], 0.03);
    }
  }
  return b.geo();
}

/** Put many copies of a plant on the ground. */
export function planted(name: string, geo: THREE.BufferGeometry, stuff: { mat: THREE.Material; depth: THREE.Material }, spots: { x: number; y: number; z: number; s: number; tall?: number; turn: number; lean?: number; tint?: number }[], cast = true): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geo, stuff.mat, Math.max(1, spots.length));
  mesh.name = name;
  mesh.count = spots.length;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const c = new THREE.Color();
  spots.forEach((p, i) => {
    q.setFromEuler(new THREE.Euler(p.lean ?? 0, p.turn, 0, 'XYZ'));
    mesh.setMatrixAt(i, m.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(p.s, p.s * (p.tall ?? 1), p.s)));
    const k = p.tint ?? 0.5;
    mesh.setColorAt(i, c.setRGB(0.85 + 0.4 * k, 0.95 + 0.15 * k, 1.0 - 0.25 * k));
  });
  mesh.customDepthMaterial = stuff.depth;
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}
