// Africa, as it slowly dried. One landscape that can be a misty forest, an open woodland or a sea of grass, by one dial: how dry
// it is. It has the sky of the dinosaur film (sky.ts), its broad-leaved trees, and grass and umbrella thorns of its own.
import * as THREE from 'three';
import { rng, smooth, TAU } from '../../core/math';
import { makeNoise } from '../../world/campus/base/kit';
import { broadleaf, Build, fern, makeEnv, planted, plantStuff, unit } from '../dinosaurs/flora';
import { makeHeaven, MOODS, type Mood } from '../dinosaurs/sky';
import { NOISE } from '../kit/glsl';
import type { FilmCtx } from '../types';

const noise = makeNoise(77);

const day: Mood = { ...MOODS.morning, az: 80, el: 32, sun: [3.9, 3.35, 2.5], up: [0.62, 0.76, 1.02], down: [0.3, 0.23, 0.13], zenith: [0.09, 0.25, 0.56], horizon: [0.78, 0.76, 0.68], halo: [0.7, 0.55, 0.3], fog: [0.7, 0.65, 0.54], thick: 0.0022, cover: 0.36, through: [0.8, 0.62, 0.26] };
export const AIR = {
  /** the wet forest: mist between the trees */
  forest: { ...MOODS.dawn, az: 118, el: 24, sun: [3.3, 2.75, 1.7], up: [0.5, 0.66, 0.68], down: [0.13, 0.14, 0.07], zenith: [0.2, 0.36, 0.5], horizon: [0.74, 0.78, 0.68], halo: [0.9, 0.75, 0.42], fog: [0.44, 0.54, 0.46], thick: 0.0125, cover: 0.5, through: [1.25, 1.3, 0.5] },
  day,
  gold: { ...MOODS.dawn, az: 285, el: 15, sun: [4.2, 2.75, 1.35], up: [0.5, 0.56, 0.78], down: [0.26, 0.17, 0.08], zenith: [0.13, 0.25, 0.48], horizon: [0.98, 0.7, 0.42], halo: [1.4, 0.8, 0.32], fog: [0.74, 0.53, 0.35], thick: 0.0032, cover: 0.34, cloud: [1.35, 0.92, 0.62], through: [1.7, 1.05, 0.4] },
  dusk: { ...MOODS.dawn, az: 278, el: 5.5, sun: [3.6, 1.55, 0.55], up: [0.36, 0.34, 0.52], down: [0.14, 0.08, 0.05], zenith: [0.1, 0.13, 0.32], horizon: [1.25, 0.56, 0.22], halo: [2.0, 0.85, 0.25], fog: [0.72, 0.36, 0.2], thick: 0.0042, cover: 0.46, cloud: [1.5, 0.62, 0.32], shade: [0.3, 0.22, 0.34], through: [1.5, 0.6, 0.16] },
  /** the cold grasslands of the north, in the ice age */
  steppe: { ...MOODS.grey, az: 250, el: 21, sun: [2.7, 2.35, 1.9], up: [0.6, 0.7, 0.9], down: [0.2, 0.19, 0.15], zenith: [0.18, 0.31, 0.5], horizon: [0.8, 0.78, 0.74], fog: [0.62, 0.64, 0.64], thick: 0.0042, cover: 0.56, cloud: [1.1, 1.05, 0.98], shade: [0.42, 0.46, 0.55], dead: 0, ash: 0, through: [0.7, 0.6, 0.32] },
} satisfies Record<string, Mood>;

/** the height of the ground; level where the figures walk */
export function level(x: number, z: number, strip = false): number {
  const far = Math.hypot(x, z);
  const d = strip ? Math.max(Math.abs(z) * 2.2, Math.abs(x) - 110) : far;
  return relief(x, z, d, far);
}
function relief(x: number, z: number, d: number, far: number): number {
  return (noise(x * 0.03 + 11, z * 0.03 + 2, 3) - 0.5) * 2.4 * smooth(16, 60, d) + (noise(x * 0.5, z * 0.5, 2) - 0.5) * 0.05 + smooth(170, 900, far) * (4 + 46 * noise(x * 0.002 + 3, z * 0.002, 4)) - smooth(170, 500, far) * 9;
}

/** an umbrella thorn: a short trunk, limbs that spread, and a flat crown 6 m high */
export function thornTree(seed: number, cards: number): THREE.BufferGeometry {
  const r = rng(seed);
  const b = new Build();
  const bark = [0.24, 0.19, 0.14];
  b.wood([[0, -0.4, 0, 0.3], [0.08, 0.7, 0.03, 0.2], [0.2, 1.7, 0.1, 0.17]], 7, bark, 0.04);
  const pads: number[][] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + r() * 0.7;
    const d = 1.6 + r() * 1.6;
    const y = 4.9 + r() * 0.8;
    b.wood([[0.18, 1.45, 0.1, 0.12], [Math.sin(a) * d * 0.4 + 0.1, 2.9, Math.cos(a) * d * 0.4, 0.075], [Math.sin(a) * d, y, Math.cos(a) * d, 0.03]], 5, bark, 0.06);
    pads.push([Math.sin(a) * d, y + 0.1, Math.cos(a) * d, 1.5 + r() * 0.7]);
  }
  const n = new THREE.Vector3();
  for (let i = 0; i < cards; i++) {
    const [cx, cy, cz, cr] = pads[i % pads.length];
    const [a, d] = [r() * TAU, cr * Math.sqrt(r())];
    const p = [cx + Math.sin(a) * d, cy + (r() - 0.35) * 0.55 * (1 - (d / cr) ** 2 * 0.6), cz + Math.cos(a) * d];
    n.set((r() - 0.5) * 0.9, 1, (r() - 0.5) * 0.9).normalize();
    const g = 0.7 + 0.5 * r();
    b.card(p, n, r() * TAU, 1.25 + r() * 0.6, [1, 0], unit(p[0] * 0.12, 1, p[2] * 0.12), [0.3 * g, 0.36 * g, 0.13 * g], 0.07);
  }
  return b.geo();
}

/** a tuft of grass 1 m high */
function tuft(seed: number, blades: number, wide: number, flat = false): THREE.BufferGeometry {
  const r = rng(seed);
  const pos: number[] = [];
  const nor: number[] = [];
  const up: number[] = [];
  const index: number[] = [];
  for (let i = 0; i < blades; i++) {
    const a = r() * TAU;
    const d = 0.2 * Math.sqrt(r());
    const [x, z] = [Math.sin(a) * d, Math.cos(a) * d];
    const h = 0.55 + 0.45 * r();
    const lean = 0.12 + 0.34 * r();
    const out = a + (r() - 0.5) * 1.6;
    const face = r() * TAU;
    const w = wide * (0.7 + 0.6 * r());
    const [fx, fz] = [Math.cos(face) * w, Math.sin(face) * w];
    const base = pos.length / 3;
    const steps = flat ? [[0, 1], [1, 0]] : [[0, 0.8], [0.5, 1], [1, 0]];
    for (const [u, k] of steps) {
      const bend = lean * u * u;
      for (const s of k ? [-1, 1] : [0]) {
        pos.push(x + Math.sin(out) * bend + fx * k * s, h * u * (1 - 0.25 * lean * u), z + Math.cos(out) * bend + fz * k * s);
        nor.push(Math.sin(out) * 0.35 * u, 1, Math.cos(out) * 0.35 * u);
        up.push(u * h);
      }
    }
    if (flat) index.push(base, base + 1, base + 2);
    else index.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('up', new THREE.Float32BufferAttribute(up, 1));
  g.setIndex(index);
  return g;
}

export interface Savanna {
  scene: THREE.Scene;
  glow: THREE.Color;
  set(m: Mood, t: number, o: { /** 0 wet forest, 1 dry grassland */ dry: number; /** how high the grass stands, in metres */ grass: number; focus?: [number, number]; /** half the side of the ground that has shadows */ reach?: number; wind?: number; /** clouds that race, for the years flying by */ rush?: number; /** more light from the sky */ fill?: number; /** false on the cold steppe */ trees?: boolean }): void;
  /** the limb of a great tree, 6 m above the ground, to sit on */
  perch: THREE.Group;
  dispose(): void;
}

export interface Lay {
  /** a long strip along x for the line of mothers, not a round place */
  strip?: boolean;
  /** where nothing grows: x, z, radius */
  bare?: [number, number, number][];
  /** where no tree stands */
  open: [number, number, number][];
}

export function makeSavanna(ctx: FilmCtx, lay: Lay): Savanna {
  const low = ctx.quality.name === 'low';
  const high = (x: number, z: number): number => level(x, z, lay.strip);
  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0xffffff, 0.004);
  scene.fog = fog;
  const heaven = makeHeaven();
  scene.add(heaven.mesh);
  const stay = makeEnv();
  // the trees that will not live through the drying share the light and the wind of the others
  const go = { ...stay, dead: { value: 0 }, grow: { value: 1 } };
  const stuff = plantStuff(stay);
  const dying = plantStuff(go);

  /* ---- the ground ---- */
  const dry = { value: 0 };
  const grassy = { value: 1 };
  const soil = new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0 });
  soil.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { dry, grassy });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}\nuniform float dry, grassy; varying vec3 vWp;`)
      .replace(
        '#include <color_fragment>',
        `{
          vec2 q = vWp.xz; float d_ = length(vWp - cameraPosition);
          float a = fbm(vec3(q * 0.06, 1.0)), b = fbm(vec3(q * 0.6, 5.0)), c = n3(vec3(q * 9.0, 2.0)), e = n3(vec3(q * 37.0, 4.0));
          float near_ = 1.0 - smoothstep(10.0, 60.0, d_);
          vec3 wet = mix(vec3(0.05, 0.042, 0.022), vec3(0.1, 0.13, 0.035), clamp(a * 1.4 + (b - 0.5), 0.0, 1.0));
          vec3 earth = mix(vec3(0.2, 0.125, 0.07), vec3(0.34, 0.235, 0.135), b * 0.8 + c * 0.35);
          vec3 straw = mix(vec3(0.27, 0.2, 0.085), vec3(0.44, 0.34, 0.16), clamp(b * 0.9 + a * 0.5 - 0.2, 0.0, 1.0));
          float cover = smoothstep(0.3, 0.56, a * 0.55 + b * 0.5) * grassy;
          vec3 g_ = mix(wet, mix(earth, straw, cover), smoothstep(0.15, 0.85, dry + (a - 0.5) * 0.7));
          g_ *= 0.74 + 0.34 * c * near_ + 0.3 * e * near_ + 0.1 * (1.0 - near_);
          diffuseColor.rgb = g_;
        }`,
      )
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float d_ = length(vWp - cameraPosition); float k_ = 1.0 - smoothstep(4.0, 30.0, d_); if (k_ > 0.0) { vec3 q = vec3(vWp.xz * 6.0, 1.0); float o = fbm(q); vec3 g = vec3(fbm(q + vec3(0.12, 0.0, 0.0)) - o, 0.0, fbm(q + vec3(0.0, 0.12, 0.0)) - o); normal = normalize(normal - 3.4 * k_ * (viewMatrix * vec4(g, 0.0)).xyz); } }`);
  };
  const [rings, round] = low ? [54, 90] : [76, 140];
  const pos: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= rings; j++) {
    const r = 2400 * Math.pow(j / rings, 2.9) + j * 0.12;
    for (let i = 0; i <= round; i++) {
      const a = (i / round) * TAU;
      const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
      pos.push(x, high(x, z), z);
      if (j && i) {
        const k = j * (round + 1) + i;
        index.push(k - round - 2, k - 1, k - round - 1, k - round - 1, k - 1, k);
      }
    }
  }
  const land = new THREE.BufferGeometry();
  land.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  land.setIndex(index);
  land.computeVertexNormals();
  const earth = new THREE.Mesh(land, soil);
  earth.receiveShadow = true;
  earth.name = 'ground';
  scene.add(earth);

  /* ---- hills far away ---- */
  const hills = ((): THREE.Mesh => {
    const P: number[] = [];
    const C: number[] = [];
    const I: number[] = [];
    const N = 200;
    for (const [row, r, tall] of [[0, 3600, 210], [1, 6200, 520]] as const)
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * TAU;
        const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
        // old volcanoes and the flat top of an escarpment
        const h = tall * (0.12 + Math.min(0.72, 1.25 * noise(Math.sin(a) * 4 + row * 9 + 10, Math.cos(a) * 4 + 8, 4)));
        P.push(x, -60, z, x, h, z);
        C.push(row, 0, 0, row, 1, 0);
        if (i) {
          const k = (row * (N + 1) + i) * 2;
          I.push(k - 2, k, k - 1, k - 1, k, k + 1);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setIndex(I);
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { fogC: { value: new THREE.Color() } },
        vertexShader: 'attribute vec3 color; varying vec3 vC; varying float vY; void main(){ vC = color; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 fogC; varying vec3 vC; varying float vY; void main(){ vec3 c = mix(fogC * vec3(0.55, 0.62, 0.78), fogC, vC.r * 0.42 + 0.14); gl_FragColor = vec4(mix(fogC, c, smoothstep(-40.0, 160.0, vY) * 0.85), 1.0); }',
        side: THREE.DoubleSide,
      }),
    );
    m.renderOrder = -19;
    m.frustumCulled = false;
    m.name = 'hills';
    return m;
  })();
  scene.add(hills);

  /* ---- the plants ---- */
  const r = rng(lay.strip ? 31 : 12);
  type Spot = { x: number; y: number; z: number; s: number; tall?: number; turn: number; lean?: number; tint?: number };
  const spread = (n: number, o: { least: number; most: number; pow: number; near: number; size: [number, number]; clear: boolean; sink?: number }): Spot[] => {
    const out: Spot[] = [];
    for (let i = 0; i < n * 40 && out.length < n; i++) {
      const a = r() * TAU;
      const d = o.least + (o.most - o.least) * Math.pow(r(), o.pow);
      let [x, z] = [Math.sin(a) * d, Math.cos(a) * d];
      if (lay.strip) [x, z] = [(r() * 2 - 1) * (44 + o.most * 0.6), (r() < 0.8 ? -1 : 1) * d];
      if (o.clear && lay.open.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr)) continue;
      if (o.near && out.some((p) => Math.hypot(p.x - x, p.z - z) < o.near)) continue;
      out.push({ x, y: high(x, z) - (o.sink ?? 0.15), z, s: o.size[0] + (o.size[1] - o.size[0]) * r(), tall: 0.88 + r() * 0.3, turn: r() * TAU, lean: (r() - 0.5) * 0.08, tint: r() });
    }
    return out;
  };
  const forest: THREE.Object3D[] = [];
  const standing: THREE.Object3D[] = [];
  if (!lay.strip) {
    const tall = broadleaf(8, low ? 60 : 92);
    const wide = broadleaf(21, low ? 60 : 92);
    const spots = spread(low ? 70 : 150, { least: 9, most: 105, pow: 0.85, near: 3.4, size: [1.25, 2.4], clear: true, sink: 0.4 });
    const a = planted('forest', tall, dying, spots.filter((_, i) => i % 2 === 0));
    const b = planted('forest too', wide, dying, spots.filter((_, i) => i % 2 === 1));
    const kept = planted('woodland', broadleaf(5, low ? 50 : 80), stuff, spread(low ? 12 : 26, { least: 15, most: 120, pow: 0.9, near: 9, size: [0.85, 1.25], clear: true, sink: 0.3 }));
    const ferns = planted('ferns', fern(4, 8, 2), dying, spread(low ? 180 : 420, { least: 2, most: 42, pow: 0.8, near: 0.5, size: [0.7, 1.6], clear: false, sink: 0.05 }), false);
    forest.push(a, b, ferns);
    standing.push(kept);
    scene.add(a, b, kept, ferns);
  }
  const thorns = planted('thorn trees', thornTree(3, low ? 60 : 110), stuff, spread(low ? 14 : lay.strip ? 26 : 22, { least: lay.strip ? 15 : 24, most: 190, pow: 0.8, near: 15, size: [0.8, 1.35], clear: true, sink: 0.2 }));
  scene.add(thorns);
  // the far country: hundreds of small crowns
  const crown = new THREE.IcosahedronGeometry(3, 1);
  crown.scale(1, 0.42, 1).translate(0, 5, 0);
  const farMat = new THREE.MeshLambertMaterial();
  const farSpots = spread(low ? 200 : 420, { least: 190, most: 1700, pow: 1.3, near: 0, size: [0.8, 2], clear: false });
  const farTrees = new THREE.InstancedMesh(crown, farMat, farSpots.length);
  const m4 = new THREE.Matrix4();
  const flat = new THREE.Quaternion();
  farSpots.forEach((p, i) => farTrees.setMatrixAt(i, m4.compose(new THREE.Vector3(p.x, p.y, p.z), flat, new THREE.Vector3(p.s, p.s, p.s))));
  farTrees.frustumCulled = false;
  farTrees.name = 'far trees';
  scene.add(farTrees);
  standing.push(thorns, farTrees);

  /* ---- the grass ---- */
  const u = { time: stay.time, wind: stay.wind, tall: { value: 0.6 }, sunD: stay.sun, through: stay.through, dry };
  const blade = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  blade.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float up; uniform float time, wind, tall; varying float vU; varying float vK; varying vec3 vWp;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        { vec4 o_ = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); vK = fract(sin(dot(o_.xz, vec2(12.9898, 78.233))) * 43758.5);
          transformed.y *= tall * (0.7 + 0.6 * vK); transformed.xz *= 0.45 + 0.55 * min(1.0, tall * 1.4);
          float g_ = sin(time * 1.3 - o_.x * 0.35 + o_.z * 0.1) * 0.5 + 0.5; float k_ = up * up * tall * wind;
          transformed.x += k_ * (0.1 + 0.26 * g_ + 0.05 * sin(time * 5.0 + vK * 30.0 + up * 3.0)); transformed.z += k_ * 0.07 * sin(time * 2.1 + vK * 20.0);
          vU = up; vWp = (instanceMatrix * vec4(transformed, 1.0)).xyz; }`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 sunD, through; uniform float dry; varying float vU; varying float vK; varying vec3 vWp;')
      .replace('#include <color_fragment>', `{ vec3 gold = mix(vec3(0.16, 0.115, 0.04), mix(vec3(0.5, 0.37, 0.15), vec3(0.66, 0.53, 0.29), vK), smoothstep(0.0, 0.75, vU)); vec3 green = mix(vec3(0.07, 0.085, 0.02), mix(vec3(0.24, 0.27, 0.08), vec3(0.38, 0.35, 0.13), vK), smoothstep(0.0, 0.8, vU)); diffuseColor.rgb = mix(green, gold, smoothstep(0.55, 1.0, dry + (vK - 0.5) * 0.5)); }`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <emissivemap_fragment>', '{ vec3 e_ = normalize(vWp - cameraPosition); float k_ = pow(max(0.0, dot(e_, sunD)), 3.0) * 0.8 + 0.15 * max(0.0, dot(e_, sunD)); totalEmissiveRadiance += diffuseColor.rgb * through * k_ * smoothstep(0.05, 0.6, vU); }');
  };
  const meadow = (name: string, g: THREE.BufferGeometry, spots: Spot[]): THREE.InstancedMesh => {
    const m = new THREE.InstancedMesh(g, blade, spots.length);
    spots.forEach((p, i) => m.setMatrixAt(i, m4.compose(new THREE.Vector3(p.x, p.y, p.z), flat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.turn), new THREE.Vector3(p.s, p.tall!, p.s))));
    m.frustumCulled = false;
    m.receiveShadow = true;
    m.name = name;
    scene.add(m);
    return m;
  };
  const patchy = (p: Spot): boolean => noise(p.x * 0.35 + 50, p.z * 0.35, 2) > 0.34 && !(lay.bare ?? []).some(([x, z, c]) => Math.hypot(p.x - x, p.z - z) < c);
  const near = meadow('grass', tuft(4, 13, 0.0075), spread(low ? 1300 : 3400, { least: lay.strip ? 0.7 : 0.2, most: lay.strip ? 24 : 32, pow: lay.strip ? 1.5 : 0.72, near: 0, size: [0.8, 1.5], clear: false, sink: 0.02 }).filter(patchy));
  const wide = meadow('grass farther away', tuft(9, 9, 0.026, true), spread(low ? 1300 : 3400, { least: 24, most: 150, pow: 0.8, near: 0, size: [2.2, 4.4], clear: false, sink: 0.05 }).filter((p) => noise(p.x * 0.05 + 50, p.z * 0.05, 2) > 0.36));

  /* ---- a limb to sit on ---- */
  const perch = new THREE.Group();
  if (!lay.strip) {
    const line = new THREE.CatmullRomCurve3([[-3.4, 5.1, -0.5], [-2, 5.55, -0.15], [-0.6, 5.86, 0], [0.8, 6.0, 0.02], [2.4, 6.3, -0.25], [4.4, 6.9, -0.8]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const limb = new THREE.TubeGeometry(line, 90, 0.15, 18);
    const trunk = new THREE.CylinderGeometry(0.62, 0.95, 12, 28, 40).translate(-3.9, 5, -0.7);
    for (const g of [limb, trunk]) {
      const p = g.attributes.position;
      const n = g.attributes.normal;
      const c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
        // ridges of bark, and moss on the upper side
        const k = g === limb ? noise(x * 1.6, Math.atan2(y - 5.8, z) * 3, 3) : noise(Math.atan2(x + 3.9, z + 0.7) * 5 + 9, y * 0.8, 3);
        const taper = g === limb ? 1.25 - 0.13 * (x + 3.4) : 1;
        const push = (k - 0.5) * (g === limb ? 0.07 : 0.2) + (taper - 1) * 0.15;
        p.setXYZ(i, x + n.getX(i) * push, y + n.getY(i) * push, z + n.getZ(i) * push);
        const moss = smooth(0.1, 0.8, n.getY(i) + (noise(x * 3, z * 3 + y, 2) - 0.5) * 0.9) * (g === limb ? 1 : 0) + 0.5 * smooth(0.5, 0.66, noise(x * 2 + 9, y * 1.1, 3));
        const b = 0.6 + 0.8 * k;
        c.set([0.12 * b * (1 - moss) + 0.085 * moss, 0.088 * b * (1 - moss) + 0.12 * moss, 0.06 * b * (1 - moss) + 0.03 * moss], i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
      m.castShadow = m.receiveShadow = true;
      perch.add(m);
    }
    const bough = (x: number, y: number, z: number, s: number, turn: number): Spot => ({ x, y, z, s, turn, tint: 0.5 });
    const leaves = planted('boughs', broadleaf(14, 70), dying, [bough(3.6, 2.7, -2.4, 0.75, 1), bough(-2.4, 4.6, -3.1, 0.8, 2), bough(5.2, 4.2, -0.6, 0.6, 4), bough(1.2, 2.0, -5.2, 1, 3), bough(-5.5, 5.4, 0.6, 0.6, 5)]);
    const sprigs = planted('ferns on the limb', fern(8, 7, 2), dying, [bough(-1.7, 5.72, 0.02, 0.5, 1), bough(1.75, 6.22, -0.12, 0.42, 3), bough(-2.6, 5.5, -0.2, 0.6, 2)]);
    perch.add(leaves, sprigs);
  }
  perch.visible = false;
  scene.add(perch);

  /* ---- light ---- */
  const hemi = new THREE.HemisphereLight();
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048);
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.025;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 260;
  scene.add(hemi, sun, sun.target);
  const glow = new THREE.Color();
  const dir = new THREE.Vector3();
  return {
    scene,
    glow,
    perch,
    set(m, t, o) {
      const [az, el] = [(m.az * Math.PI) / 180, (m.el * Math.PI) / 180];
      dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
      heaven.set(m, dir, t + (o.rush ?? 0));
      fog.color.setRGB(...m.fog);
      fog.density = m.thick;
      hemi.color.setRGB(...m.up);
      hemi.groundColor.setRGB(...m.down);
      hemi.intensity = 2.1 + (o.fill ?? 0);
      sun.color.setRGB(...m.sun);
      sun.intensity = 1.5;
      const [fx, fz] = o.focus ?? [0, 0];
      sun.target.position.set(fx, 0, fz);
      sun.position.copy(dir).multiplyScalar(120).add(sun.target.position);
      const reach = o.reach ?? 26;
      const c = sun.shadow.camera;
      if (c.right !== reach) {
        [c.left, c.right, c.top, c.bottom] = [-reach, reach, reach, -reach];
        c.updateProjectionMatrix();
      }
      const d = o.dry;
      dry.value = d;
      stay.time.value = t;
      stay.wind.value = o.wind ?? 1;
      stay.sun.value.copy(dir);
      stay.through.value.setRGB(...m.through);
      stay.dead.value = 0.12 * smooth(0.6, 1, d);
      go.dead.value = smooth(0.12, 0.7, d);
      go.grow.value = 1 - 0.9 * smooth(0.4, 0.92, d);
      for (const f of forest) f.visible = d < 0.92;
      for (const f of standing) f.visible = o.trees !== false;
      u.tall.value = o.grass;
      near.visible = wide.visible = o.grass > 0.04;
      grassy.value = smooth(0, 0.3, o.grass);
      farMat.color.setRGB(0.05, 0.085, 0.022).lerp(_c.setRGB(0.14, 0.13, 0.055), smooth(0.3, 1, d));
      ((hills.material as THREE.ShaderMaterial).uniforms.fogC.value as THREE.Color).copy(fog.color);
      glow.setRGB(...m.horizon).multiplyScalar(0.45);
    },
    dispose() {
      for (const s of [stuff, dying]) {
        s.dispose();
        s.depth.dispose();
      }
    },
  };
}
const _c = new THREE.Color();
