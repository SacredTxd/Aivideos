// The place of the story: a wide river plain in the west of North America, 66 million years ago. The same ground is shown on
// the last morning, in the hour of the falling rock, in the long dark, and as it turns green again.
// The audience stands on the near bank and faces north, over the river, to the forest and the far hills.
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { rng, smooth, TAU } from '../../core/math';
import { makeNoise } from '../../world/campus/base/kit';
import type { FilmCtx } from '../types';
import { NOISE } from '../kit/glsl';
import { dust } from '../kit/points';
import { broadleaf, conifer, fanPalm, fern, flowerBush, horsetails, makeEnv, planted, plantStuff } from './flora';
import { makeHeaven, type Mood } from './sky';

const noise = makeNoise(66);
const RAD = Math.PI / 180;
/** the middle of the river, and half its width */
const middle = (x: number): number => -25 + 9 * Math.sin(x * 0.016 + 0.35) + 0.00006 * x * x * Math.sign(x) * 3;
const HALF = 12;
/** the level of the water */
export const WATER = -0.55;

/** the height of the ground */
export function ground(x: number, z: number): number {
  const off = Math.abs(z - middle(x)) - HALF - 2.2 * (noise(x * 0.06, 4, 2) - 0.5) * 2;
  const bank = smooth(-7, 4.5, off);
  const flat = (noise(x * 0.035 + 3, z * 0.035, 3) - 0.5) * 1.5 * smooth(2, 22, off) + (noise(x * 0.2, z * 0.2, 2) - 0.5) * 0.22 * bank;
  const d = Math.hypot(x, z);
  const hills = smooth(190, 900, d) * (12 + 60 * noise(x * 0.0022 + 8, z * 0.0022, 4)) - smooth(190, 500, d) * 8;
  return -2.1 + bank * 2.1 + flat + hills;
}

function land(rings: number, round: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const index: number[] = [];
  const nor: number[] = [];
  const n = round + 1;
  const v = new THREE.Vector3();
  for (let j = 0; j <= rings; j++) {
    const r = 2600 * Math.pow(j / rings, 2.9) + j * 0.12;
    for (let i = 0; i <= round; i++) {
      const a = (i / round) * TAU;
      const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
      pos.push(x, ground(x, z), z);
      const e = 0.25 + r * 0.012;
      v.set(ground(x - e, z) - ground(x + e, z), 2 * e, ground(x, z - e) - ground(x, z + e)).normalize();
      nor.push(v.x, v.y, v.z);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < round; i++) index.push(j * n + i, (j + 1) * n + i, j * n + i + 1, j * n + i + 1, (j + 1) * n + i, (j + 1) * n + i + 1);
  // the triangles across the river come first: only they are drawn again for the picture in the water
  const beyond: number[] = [];
  const here: number[] = [];
  for (let i = 0; i < index.length; i += 3) (Math.min(pos[index[i] * 3 + 2], pos[index[i + 1] * 3 + 2], pos[index[i + 2] * 3 + 2]) < -26 ? beyond : here).push(index[i], index[i + 1], index[i + 2]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex([...beyond, ...here]);
  g.userData.beyond = beyond.length;
  return g;
}

/** a smooth bump: far mountains in two rows, blue with distance */
function ranges(): THREE.BufferGeometry {
  const pos: number[] = [];
  const index: number[] = [];
  const col: number[] = [];
  const N = 220;
  for (const [row, r, tall] of [[0, 5200, 520], [1, 7400, 900]] as const)
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * TAU;
      const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
      // the young Rocky Mountains stand in the west; the east is low
      const west = 0.12 + 0.88 * smooth(-0.1, -0.8, Math.sin(a) + 0.25 * Math.cos(a));
      const h = tall * west * (0.25 + 1.2 * noise(a * 7 + row * 9, row * 5 + 2, 5));
      pos.push(x, -60, z, x, h, z);
      col.push(row, 0, 0, row, 1, 0);
      if (i) {
        const k = (row * (N + 1) + i) * 2;
        index.push(k - 2, k, k - 1, k - 1, k, k + 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  return g;
}

export interface Plain {
  scene: THREE.Scene;
  glow: THREE.Color;
  /** things on the near bank: they are left out of the picture in the water */
  dry: THREE.Object3D[];
  /** set light, air, plants and water */
  set(m: Mood, t: number, o?: { quake?: number; beads?: number; fire?: number; flakes?: number; ferns?: number; focus?: [number, number]; wind?: number; /** the state of the low plants, if it is not that of the trees: 0 green, 1 dead */ herbs?: number; /** size of the low plants */ grow?: number }): void;
  dispose(): void;
}

/** where nothing tall may grow: the way of the animals and the views of the camera (x, z, radius) */
const CLEAR: [number, number, number][] = [[0, 8, 11], [9, 0, 11], [22, 2, 9], [-12, 3, 9], [-24, 1, 7], [0, -44, 13], [-14, -50, 11], [14, -52, 11], [4, -64, 9], [30, -50, 9], [0, 22, 9]];

export function makePlain(ctx: FilmCtx): Plain {
  const low = ctx.quality.name === 'low';
  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0xffffff, 0.004);
  scene.fog = fog;
  const env = makeEnv();
  const stuff = plantStuff(env);
  // the ferns and bushes wither and come back in their own time: after the disaster they are green long before the trees
  const under = { ...env, dead: { value: 0 }, grow: { value: 1 } };
  const herbs = plantStuff(under);
  const heaven = makeHeaven();
  scene.add(heaven.mesh);

  /* ---- the ground ---- */
  const growth = { value: 1 };
  const soil = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  soil.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, under, { growth });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}\nuniform float dead; uniform float ash; uniform float growth; varying vec3 vWp;`)
      .replace(
        '#include <color_fragment>',
        `{
          vec2 q = vWp.xz; float d_ = length(vWp - cameraPosition);
          float a = fbm(vec3(q * 0.09, 1.0)), b = fbm(vec3(q * 0.7, 5.0)), c = n3(vec3(q * 9.0, 2.0)), e = n3(vec3(q * 31.0, 4.0));
          float near_ = 1.0 - smoothstep(12.0, 60.0, d_);
          float moss = smoothstep(0.34, 0.58, a * 0.6 + b * 0.5) * growth;
          vec3 mud = mix(vec3(0.075, 0.052, 0.034), vec3(0.17, 0.125, 0.08), b * 0.8 + c * 0.35);
          vec3 green = mix(vec3(0.038, 0.062, 0.018), vec3(0.115, 0.15, 0.042), clamp(b * 1.1 + (c - 0.5) * 0.7 * near_, 0.0, 1.0));
          green = mix(green, vec3(0.16, 0.11, 0.055) * (0.6 + b), dead * 0.92);
          vec3 g_ = mix(mud, green, moss * 0.92);
          // dark and wet by the water
          float wet = 1.0 - smoothstep(-0.5, 0.05, vWp.y + (b - 0.5) * 0.5);
          g_ = mix(g_, vec3(0.055, 0.042, 0.03) * (0.7 + 0.6 * c), wet * 0.9);
          g_ *= 0.72 + 0.4 * c * near_ + 0.28 * e * near_;
          float dusty = ash * smoothstep(0.2, 0.62, b * 0.6 + c * 0.2 + 0.3) * (1.0 - wet * 0.8);
          diffuseColor.rgb = mix(g_, vec3(0.38, 0.39, 0.41) * (0.8 + 0.3 * c), dusty * 0.9);
        }`,
      )
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float d_ = length(vWp - cameraPosition); float k_ = 1.0 - smoothstep(5.0, 45.0, d_); if (k_ > 0.0) { vec3 q = vec3(vWp.xz * 5.0, 1.0); float o = fbm(q); vec3 g = vec3(fbm(q + vec3(0.12, 0.0, 0.0)) - o, 0.0, fbm(q + vec3(0.0, 0.12, 0.0)) - o); normal = normalize(normal - 4.5 * k_ * (viewMatrix * vec4(g, 0.0)).xyz); } }`);
  };
  const earth = new THREE.Mesh(land(low ? 60 : 84, low ? 110 : 160), soil);
  earth.receiveShadow = true;
  scene.add(earth);
  const far = new THREE.Mesh(
    ranges(),
    new THREE.ShaderMaterial({
      uniforms: { fogC: { value: new THREE.Color() }, zenith: { value: new THREE.Color() } },
      vertexShader: 'attribute vec3 color; varying vec3 vC; varying float vY; void main(){ vC = color; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 fogC, zenith; varying vec3 vC; varying float vY; void main(){ vec3 c = mix(fogC * vec3(0.62, 0.7, 0.86), fogC, vC.r * 0.45 + 0.1); gl_FragColor = vec4(mix(fogC, c, smoothstep(-30.0, 260.0, vY) * 0.85), 1.0); }',
      side: THREE.DoubleSide,
    }),
  );
  far.renderOrder = -19;
  far.frustumCulled = false;
  scene.add(far);

  /* ---- the plants ---- */
  const r = rng(166);
  type Spot = { x: number; y: number; z: number; s: number; tall?: number; turn: number; lean?: number; tint?: number };
  const spread = (n: number, tries: number, o: { least: number; most: number; near: number; pow: number; size: [number, number]; from?: number; to?: number; clear?: number; sink?: number; keep?: (x: number, z: number) => boolean }): Spot[] => {
    const out: Spot[] = [];
    for (let i = 0; i < tries && out.length < n; i++) {
      const a = r() * TAU;
      const d = o.least + (o.most - o.least) * Math.pow(r(), o.pow);
      const [x, z] = [Math.sin(a) * d, Math.cos(a) * d];
      const y = ground(x, z);
      if (y < (o.from ?? -0.15) || y > (o.to ?? 99)) continue;
      if (o.clear && CLEAR.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr * o.clear!)) continue;
      if (o.keep && !o.keep(x, z)) continue;
      if (o.near && out.some((p) => Math.hypot(p.x - x, p.z - z) < o.near)) continue;
      out.push({ x, y: y - (o.sink ?? 0.05), z, s: o.size[0] + (o.size[1] - o.size[0]) * r(), tall: 0.88 + r() * 0.3, turn: r() * TAU, lean: (r() - 0.5) * 0.08, tint: r() });
    }
    return out;
  };
  // the forest stands in belts; the open ground between them belongs to the ferns
  const wood = (x: number, z: number): boolean => {
    const across = z < middle(x);
    const deep = across ? middle(x) - HALF - 24 - z : z - middle(x) - HALF - 20;
    return noise(x * 0.018 + 5, z * 0.018, 3) + smooth(0, 60, deep) * 0.34 > 0.6;
  };
  const bushes: THREE.InstancedMesh[] = [];
  const dry: THREE.Object3D[] = [];
  const add = (list: THREE.InstancedMesh[], m: THREE.InstancedMesh): void => {
    list.push(m);
    scene.add(m);
  };
  /** only the first so many of these throw shadows: the others are out of the shadow map's reach, or would not be missed */
  const shadeOnly = (m: THREE.InstancedMesh, n: number): void => {
    let all = 0;
    m.onBeforeShadow = () => {
      all = m.count;
      m.count = Math.min(all, n);
    };
    m.onAfterShadow = () => (m.count = all);
  };
  /** A wood in two parts: near trees throw shadows, and those across the river are simpler and show in the water. */
  const grove = (name: string, close: THREE.BufferGeometry, distant: THREE.BufferGeometry, spots: Spot[]): void => {
    const mine = spots.filter((p) => p.z > middle(p.x)).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
    const near = planted(name, close, stuff, mine);
    shadeOnly(near, mine.filter((p) => Math.hypot(p.x, p.z) < 62).length);
    const beyond = planted(`${name} across the river`, distant, stuff, spots.filter((p) => p.z <= middle(p.x)), false);
    scene.add(near, beyond);
    dry.push(near);
  };
  grove('conifers', conifer(3, low ? 0.6 : 0.95), conifer(5, low ? 0.45 : 0.62), spread(low ? 70 : 125, 9000, { least: 24, most: 230, near: 4.2, pow: 0.9, size: [0.8, 1.55], clear: 1.35, sink: 0.2, keep: wood }));
  grove('broadleaves', broadleaf(8, low ? 50 : 76), broadleaf(11, low ? 34 : 46), spread(low ? 60 : 115, 9000, { least: 20, most: 170, near: 3.6, pow: 1.0, size: [0.7, 1.4], clear: 1.25, sink: 0.2, keep: wood }));
  const palm = fanPalm(5);
  grove('palms', palm, palm, spread(low ? 26 : 52, 5000, { least: 15, most: 120, near: 3, pow: 1.1, size: [0.75, 1.35], clear: 1.1, sink: 0.1, keep: (x, z) => noise(x * 0.03 + 40, z * 0.03, 2) > 0.5 }));
  // the far edge of the forest: simple shapes, hundreds of them
  const farTree = ((): THREE.BufferGeometry => {
    const g = new THREE.ConeGeometry(2.4, 15, 5, low ? 1 : 2, true);
    const p = g.attributes.position;
    const f = rng(4);
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.75 + f() * 0.5), p.getY(i) + 6.5, p.getZ(i) * (0.75 + f() * 0.5));
    g.computeVertexNormals();
    return g;
  })();
  const farMat = new THREE.MeshLambertMaterial({ color: 0x33481f });
  const farSpots = spread(low ? 420 : 1100, 9000, { least: 215, most: 1500, near: 0, pow: 1.4, size: [0.7, 1.7], sink: 0.4 });
  const farTrees = new THREE.InstancedMesh(farTree, farMat, farSpots.length);
  farSpots.forEach((p, i) => farTrees.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.turn), new THREE.Vector3(p.s * 1.25, p.s, p.s * 1.25))));
  farTrees.frustumCulled = false;
  scene.add(farTrees);

  const open = (x: number, z: number): boolean => Math.hypot(x, z - 9) > 1.6 && noise(x * 0.09 + 60, z * 0.09, 2) > 0.36;
  const fernA = planted('ferns', fern(2, low ? 7 : 10, 2), herbs, spread(low ? 420 : 860, 9000, { least: 1, most: 34, near: 0.42, pow: 0.75, size: [0.65, 1.45], keep: open }), !low);
  const fernB = planted('ferns farther away', fern(6, 6, 1), herbs, spread(low ? 700 : 1900, 9000, { least: 30, most: 105, near: 0, pow: 0.85, size: [1.0, 1.9], keep: open }), false);
  shadeOnly(fernA, 480);
  add(bushes, fernA);
  add(bushes, fernB);
  add(bushes, planted('horsetails', horsetails(3), herbs, spread(low ? 60 : 150, 9000, { least: 4, most: 70, near: 0.4, pow: 0.9, size: [0.8, 1.4], from: -0.75, to: -0.1, keep: (x, z) => noise(x * 0.12 + 9, z * 0.12, 2) > 0.52 }), false));
  add(bushes, planted('flowers', flowerBush(4), herbs, spread(low ? 14 : 24, 5000, { least: 5, most: 60, near: 2.2, pow: 0.9, size: [0.9, 1.6], clear: 0.3, keep: (x, z) => noise(x * 0.05 + 80, z * 0.05, 2) > 0.5 }), false));

  /* ---- light ---- */
  const hemi = new THREE.HemisphereLight();
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  const side = low ? 1024 : 2048;
  sun.shadow.mapSize.set(side, side);
  const cam = sun.shadow.camera;
  [cam.left, cam.right, cam.top, cam.bottom, cam.near, cam.far] = [-44, 44, 40, -40, 1, 420];
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.06;
  scene.add(hemi, sun, sun.target);

  /* ---- the river ---- */
  const wide = low ? 320 : 820;
  const river = new Reflector(new THREE.PlaneGeometry(1500, 420), {
    textureWidth: wide,
    textureHeight: Math.round(wide * 0.56),
    multisample: 0,
    clipBias: 0.02,
    shader: {
      name: 'river',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, time: { value: 0 }, deep: { value: new THREE.Color() }, fogC: { value: new THREE.Color() }, thick: { value: 0.004 }, quake: { value: 0 }, rain: { value: 0 }, sunD: { value: env.sun.value }, sunC: { value: new THREE.Color() } },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; void main(){ vUv = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float time, thick, quake, rain; uniform vec3 deep, fogC, sunD, sunC; varying vec4 vUv; varying vec3 vW; ${NOISE}
        float wave(vec2 q){ return n3(vec3(q * vec2(0.5, 1.1) + vec2(time * 0.25, 0.0), time * 0.35)) + 0.5 * n3(vec3(q * vec2(1.7, 3.1) + vec2(time * 0.5, 0.0), time * 0.6)) + quake * (2.0 * n3(vec3(q * 1.3, time * 5.0)) + 1.4 * sin(q.y * 2.2 - time * 7.0)); }
        void main(){
          vec3 e = cameraPosition - vW; float d = length(e); float up = e.y / d; vec2 q = vW.xz;
          float w0 = wave(q); vec2 g = vec2(wave(q + vec2(0.12, 0.0)) - w0, wave(q + vec2(0.0, 0.12)) - w0) / 0.12;
          // where a bead of glass falls in, a ring runs out
          for (int i = 0; i < 2; i++) { vec2 c = floor(q * 1.1 + float(i) * 0.5), f = fract(q * 1.1 + float(i) * 0.5) - 0.5; float k = h3(vec3(c, float(i))); float u = fract(time * 0.9 + k); float on = step(h3(vec3(c, floor(time * 0.9 + k) + 3.0)), rain); float l = length(f); g += on * normalize(f + 1e-4) * sin((l - u * 0.5) * 60.0) * exp(-abs(l - u * 0.5) * 22.0) * (1.0 - u) * 1.6; }
          float soft = min(1.0, 14.0 / d + 0.12);
          vec3 n = normalize(vec3(-g.x * 0.16 * soft, 1.0, -g.y * 0.16 * soft));
          vec2 uv = vUv.xy / vUv.w + n.xz * vec2(0.06, 0.22) * soft;
          uv = clamp(1.0 - abs(1.0 - abs(uv)), 0.004, 0.99);
          vec3 c = texture2D(tDiffuse, uv).rgb;
          float f = 0.05 + 0.95 * pow(abs(1.0 - clamp(dot(normalize(e), n), 0.0, 1.0)), 4.0);
          vec3 h = normalize(normalize(e) + sunD);
          c = mix(deep, c * 0.9, clamp(f * 1.15, 0.0, 0.92)) + sunC * pow(max(0.0, dot(n, h)), 420.0) * 2.5;
          float a = 1.0 - exp(-thick * thick * d * d);
          gl_FragColor = vec4(mix(c, fogC, a), 1.0);
        }`,
    },
  } as ConstructorParameters<typeof Reflector>[1]);
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, WATER, -60);
  river.name = 'river';
  // small plants and what stands on the near bank are left out of the reflection
  const mirror = river.onBeforeRender;
  river.onBeforeRender = function (...a) {
    const out = [...bushes, ...dry];
    const was = out.map((b) => b.visible);
    for (const b of out) b.visible = false;
    earth.geometry.setDrawRange(0, earth.geometry.userData.beyond as number);
    mirror.apply(this, a);
    earth.geometry.setDrawRange(0, Infinity);
    out.forEach((b, i) => (b.visible = was[i]));
  };
  scene.add(river);
  const water = river.material as THREE.ShaderMaterial;

  /* ---- what falls from the sky: glowing streaks high up, ash and flakes near by ---- */
  const N = low ? 260 : 700;
  const streaks = ((): THREE.Mesh => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3));
    g.setIndex([0, 1, 2, 1, 3, 2]);
    const k = new Float32Array(N * 4);
    const f = rng(23);
    for (let i = 0; i < k.length; i++) k[i] = f();
    g.setAttribute('k', new THREE.InstancedBufferAttribute(k, 4));
    g.instanceCount = N;
    const m = new THREE.ShaderMaterial({
      uniforms: { time: env.time, much: { value: 0 } },
      vertexShader: `attribute vec4 k; uniform float time, much; varying vec2 vQ; varying vec3 vC;
        void main(){
          // each streak crosses its own patch of the sky, again and again
          float span = 1.1 + k.z * 1.5; float c = time / span + k.w * 7.0; float u = fract(c), i = floor(c);
          float a = 6.2832 * fract(k.x + i * 0.618), h = 0.12 + 1.15 * fract(k.y + i * 0.381);
          vec3 dir = vec3(sin(a) * cos(h), sin(h), cos(a) * cos(h));
          vec3 fall = normalize(vec3(0.35 * sin(k.x * 40.0), -1.0, 0.35 * cos(k.x * 40.0)) - dir * dot(vec3(0.0, -1.0, 0.0), dir));
          vec3 p = dir * 3000.0 + fall * (u - 0.5) * 900.0;
          vec3 s = normalize(cross(dir, fall));
          float on = step(k.w, much) * smoothstep(0.0, 0.2, u) * (1.0 - smoothstep(0.55, 1.0, u));
          float w = 2.6 + 4.5 * k.z * k.z;
          p += s * position.x * w - fall * position.y * (130.0 + 260.0 * k.y);
          vQ = position.xy; vC = mix(vec3(3.2, 0.9, 0.18), vec3(4.2, 2.2, 0.8), k.z) * on * (0.5 + 1.3 * k.z * k.z);
          gl_Position = projectionMatrix * viewMatrix * vec4(p + cameraPosition, 1.0);
          if (on <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        }`,
      fragmentShader: 'varying vec2 vQ; varying vec3 vC; void main(){ float e = 1.0 - abs(vQ.x); gl_FragColor = vec4(vC * e * e * pow(abs(1.0 - vQ.y), 2.2), 1.0); }',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = -5;
    return mesh;
  })();
  scene.add(streaks);
  const flakes = dust({
    count: low ? 700 : 2200,
    seed: 31,
    solid: true,
    least: 1.6,
    most: 9,
    uniforms: { much: { value: 0 }, tone: { value: new THREE.Color(0.3, 0.3, 0.32) }, eye: { value: new THREE.Vector3() } },
    head: 'uniform float much; uniform vec3 tone; uniform vec3 eye;',
    move: `float v = 0.45 + r.w * 0.5; vec3 box = vec3(34.0, 15.0, 34.0);
      p = vec3(r.x * box.x + sin(time * 0.5 + r2.x * 30.0) * 0.5 + time * 0.25, r.y * box.y - time * v, r.z * box.z + cos(time * 0.4 + r2.y * 30.0) * 0.5);
      p = mod(p - eye + box * 0.5, box) - box * 0.5 + eye; s = r2.z < much ? 0.02 + 0.035 * r2.w : 0.0; c = tone * (0.7 + 0.6 * r2.x);`,
  });
  const falling = (flakes.material as THREE.ShaderMaterial).uniforms;
  scene.add(flakes);

  /* ---- fires at the edge of the forest ---- */
  const hearths = spread(low ? 10 : 22, 4000, { least: 60, most: 190, near: 9, pow: 0.9, size: [0.8, 1.9], keep: (x, z) => z < middle(x) - 30 && wood(x, z) });
  const flames = ((): THREE.Mesh => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3));
    g.setIndex([0, 1, 2, 1, 3, 2]);
    g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(hearths.flatMap((h, i) => [h.x, h.y, h.z, h.s, h.x + 2, h.y, h.z + 1, h.s * (i % 3 ? 4.2 : 5.5)])), 4));
    g.instanceCount = hearths.length * 2;
    const m = new THREE.ShaderMaterial({
      uniforms: { time: env.time, fire: { value: 0 }, fogC: { value: new THREE.Color() }, thick: { value: 0.01 } },
      vertexShader: `attribute vec4 at; uniform float fire; varying vec2 vQ; varying float vK; varying float vS; varying float vD;
        void main(){ vK = at.x * 0.37 + at.z; vS = step(3.5, at.w); float s = vS > 0.5 ? at.w * 7.0 : at.w * 9.0; vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), at.xyz - cameraPosition));
          vec3 p = at.xyz + r * position.x * s * (vS > 0.5 ? 0.85 : 0.6) + vec3(0.0, position.y * s * (vS > 0.5 ? 2.0 : 1.3) * fire, 0.0); vQ = position.xy; vec4 v = viewMatrix * vec4(p, 1.0); vD = length(v.xyz); gl_Position = projectionMatrix * v; if (fire < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
      // small ones are flame, and give light; large ones are smoke, and take it away
      fragmentShader: `uniform float time, fire, thick; uniform vec3 fogC; varying vec2 vQ; varying float vK; varying float vS; varying float vD; ${NOISE}
        void main(){
          float haze = exp(-thick * thick * vD * vD);
          if (vS > 0.5) { float n = fbm(vec3(vQ.x * 1.6 + vK + vQ.y * 0.5, vQ.y * 2.6 - time * 0.16, time * 0.07 + vK)); float e = 1.0 - abs(vQ.x + (vQ.y - 0.3) * 0.25) / (0.35 + 0.65 * vQ.y); float a = smoothstep(0.28, 0.75, n + e * 0.45 - 0.2) * smoothstep(0.0, 0.2, e) * smoothstep(0.0, 0.08, vQ.y) * (1.0 - smoothstep(0.55, 1.0, vQ.y)); vec3 c = mix(vec3(0.9, 0.26, 0.05), vec3(0.05, 0.022, 0.016), smoothstep(0.0, 0.35, vQ.y + n * 0.2)); gl_FragColor = vec4(mix(fogC, c, haze), a * 0.85 * fire); return; }
          float n = fbm(vec3(vQ.x * 2.2 + vK, vQ.y * 2.4 - time * 1.5, vK + time * 0.4)); float e = 1.0 - abs(vQ.x) * (0.8 + vQ.y); float f = smoothstep(0.18 + vQ.y * 0.62, 0.62 + vQ.y * 0.5, n * 0.75 + e * 0.42);
          gl_FragColor = vec4(mix(vec3(2.6, 0.5, 0.06), vec3(4.5, 2.3, 0.7), f * f) * haze + fogC * (1.0 - haze), f * step(0.0, e));
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    return mesh;
  })();
  scene.add(flames);
  const blaze = [new THREE.PointLight(0xff6a20, 0, 90, 1.6), new THREE.PointLight(0xff6a20, 0, 90, 1.6)];
  blaze[0].position.set(-26, 7, -58);
  blaze[1].position.set(30, 7, -62);
  scene.add(...blaze);

  const glow = new THREE.Color();
  const way = env.sun.value;
  const calm = ctx.reducedMotion;
  const count = [fernA.count, fernB.count];
  return {
    scene,
    glow,
    dry,
    set(m, t, o = {}) {
      way.set(Math.sin(m.az * RAD) * Math.cos(m.el * RAD), Math.sin(m.el * RAD), -Math.cos(m.az * RAD) * Math.cos(m.el * RAD));
      heaven.set(m, way, t);
      fog.color.setRGB(...m.fog);
      fog.density = m.thick;
      hemi.color.setRGB(...m.up);
      hemi.groundColor.setRGB(...m.down);
      hemi.intensity = 2.1;
      sun.color.setRGB(...m.sun);
      sun.intensity = 1.5;
      const [fx, fz] = o.focus ?? [0, -22];
      sun.target.position.set(fx, 0, fz);
      sun.position.copy(sun.target.position).addScaledVector(way, 190);
      env.time.value = t;
      env.wind.value = (o.wind ?? 1) * (calm ? 0.3 : 1);
      env.dead.value = m.dead;
      under.dead.value = o.herbs ?? m.dead;
      under.grow.value = o.grow ?? 1;
      env.ash.value = m.ash;
      env.through.value.setRGB(...m.through);
      growth.value = (1 - under.dead.value * 0.5) * (0.25 + 0.75 * (o.ferns ?? 1));
      (far.material as THREE.ShaderMaterial).uniforms.fogC.value.copy(fog.color);
      farMat.color.setRGB(0.045, 0.075, 0.018).lerp(new THREE.Color(0.06, 0.05, 0.04), m.dead);
      const u = water.uniforms;
      u.time.value = t;
      u.deep.value.setRGB(...m.deep);
      u.fogC.value.copy(fog.color);
      u.thick.value = m.thick;
      u.quake.value = (o.quake ?? 0) * (calm ? 0.4 : 1);
      u.rain.value = (o.beads ?? 0) * 0.5;
      u.sunC.value.setRGB(...m.sun).multiplyScalar(1 - m.cover * 0.6);
      (streaks.material as THREE.ShaderMaterial).uniforms.much.value = o.beads ?? 0;
      streaks.visible = (o.beads ?? 0) > 0;
      falling.time.value = t;
      falling.much.value = o.flakes ?? 0;
      falling.tone.value.setRGB(...m.up).multiplyScalar(1.7).lerp(fog.color, 0.35);
      flakes.visible = (o.flakes ?? 0) > 0;
      const fire = o.fire ?? 0;
      flames.visible = fire > 0.01;
      const f = (flames.material as THREE.ShaderMaterial).uniforms;
      f.fire.value = fire;
      f.fogC.value.copy(fog.color);
      f.thick.value = m.thick;
      blaze.forEach((b, i) => (b.intensity = fire * (900 + 260 * Math.sin(t * 7.3 + i * 2) * Math.sin(t * 4.1 + i))));
      // new growth: the ferns come up first
      const k = o.ferns ?? 1;
      fernA.count = Math.round(count[0] * Math.min(1, k * 1.4));
      fernB.count = Math.round(count[1] * k);
      fernA.visible = fernB.visible = k > 0.01;
      for (const b of bushes.slice(2)) b.visible = k > 0.5;
      glow.setRGB(...m.horizon).multiplyScalar(0.45);
    },
    dispose() {
      river.getRenderTarget().dispose();
      stuff.dispose();
      stuff.depth.dispose();
      herbs.dispose();
      herbs.depth.dispose();
    },
  };
}
