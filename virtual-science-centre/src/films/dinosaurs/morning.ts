// This morning, in Singapore: the edge of a wood with flats behind it, a red junglefowl on a fallen trunk, and birds crossing
// the sunrise. The film ends here, with its credits in the sky.
import * as THREE from 'three';
import { rng, smooth, TAU } from '../../core/math';
import { makeNoise } from '../../world/campus/base/kit';
import type { FilmCtx } from '../types';
import { swell, type FilmSet } from '../kit/cutting';
import { NOISE } from '../kit/glsl';
import { beast, fuse, type BeastModel } from './beast';
import { broadleaf, fanPalm, fern, flowerBush, makeEnv, planted, plantStuff } from './flora';
import { makeHeaven, MOODS, type Mood } from './sky';
import { toSun } from './stages';

const noise = makeNoise(88);
/** the model of the bird is made about twelve times life size */
const SIZE = 0.085;
const DAWN: Mood = { ...MOODS.dawn, az: 28, el: 7, sun: [3.9, 2.35, 1.15], up: [0.6, 0.66, 0.85], zenith: [0.12, 0.24, 0.5], horizon: [1.15, 0.72, 0.42], halo: [1.5, 0.8, 0.32], fog: [0.85, 0.6, 0.42], thick: 0.0046, cover: 0.5, cloud: [1.45, 0.85, 0.55], shade: [0.42, 0.37, 0.46], through: [1.7, 1.15, 0.45] };
export const PERCH = new THREE.Vector3(0.05, 0.4, -1.1);
const lie = (x: number, z: number): number => (noise(x * 0.12 + 2, z * 0.12, 3) - 0.5) * 0.5 * smooth(1, 9, Math.hypot(x, z)) + smooth(20, 90, -z) * -1.2;

export interface MorningTimes {
  from: number;
  /** when it crows: the beak opens and the neck goes up */
  crow: number[];
  to: number;
}
/** 0 beak shut and head at rest, 1 at the height of the crow, which lasts about 2.2 seconds */
export const crowing = (t: number, at: number[]): number => Math.max(0, ...at.map((c) => swell(c - 0.15, c + 0.25, c + 1.75, c + 2.3, t)));

export function makeMorning(ctx: FilmCtx, cock: BeastModel, at: MorningTimes): FilmSet & { sky: THREE.Group } {
  const low = ctx.quality.name === 'low';
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(new THREE.Color(...DAWN.fog), DAWN.thick);
  const heaven = makeHeaven();
  const way = toSun(DAWN, new THREE.Vector3());
  const env = makeEnv();
  env.sun.value.copy(way);
  env.through.value.setRGB(...DAWN.through);
  const stuff = plantStuff(env);
  const r = rng(2026);

  const g = new THREE.CircleGeometry(150, low ? 90 : 150, 0, TAU).rotateX(-Math.PI / 2);
  const rings = low ? 26 : 44;
  const pos: number[] = [];
  const index: number[] = [];
  const M = 96;
  for (let j = 0; j <= rings; j++)
    for (let i = 0; i <= M; i++) {
      const d = 170 * (j / rings) ** 2.2;
      const [x, z] = [Math.sin((i / M) * TAU) * d, Math.cos((i / M) * TAU) * d];
      pos.push(x, lie(x, z), z);
      if (j && i) {
        const k = j * (M + 1) + i;
        index.push(k - M - 2, k - 1, k - M - 1, k - M - 1, k - 1, k);
      }
    }
  g.dispose();
  const land = new THREE.BufferGeometry();
  land.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  land.setIndex(index);
  land.computeVertexNormals();
  const turf = new THREE.MeshStandardMaterial({ roughness: 0.95 });
  turf.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp;\n${NOISE}`).replace('#include <color_fragment>', '{ float a = fbm(vec3(vWp.xz * 0.6, 1.0)), b = n3(vec3(vWp.xz * 14.0, 2.0)), c = n3(vec3(vWp.xz * 45.0, 4.0)); diffuseColor.rgb = mix(vec3(0.1, 0.07, 0.04), vec3(0.075, 0.125, 0.03), smoothstep(0.3, 0.55, a)) * (0.55 + 0.6 * b + 0.35 * c); }');
  };
  const ground = new THREE.Mesh(land, turf);
  ground.receiveShadow = true;

  // the fallen trunk
  const log = new THREE.Mesh(
    fuse([
      new THREE.CylinderGeometry(0.15, 0.19, 3.4, 22, 8).rotateZ(Math.PI / 2).rotateY(0.18).translate(-0.1, 0.21, -1.1),
      new THREE.CylinderGeometry(0.035, 0.06, 0.55, 9).rotateZ(0.7).translate(0.95, 0.45, -1.15),
      new THREE.CylinderGeometry(0.03, 0.05, 0.4, 9).rotateZ(-0.9).rotateY(0.6).translate(-1.2, 0.4, -0.95),
    ]),
    new THREE.MeshStandardMaterial({ roughness: 0.95 }),
  );
  (log.material as THREE.MeshStandardMaterial).onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position; vNo = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWp; varying vec3 vNo;\n${NOISE}`)
      .replace('#include <color_fragment>', '{ float a = fbm(vWp * vec3(3.0, 26.0, 26.0)), m = fbm(vWp * 5.0 + 3.0), f = n3(vWp * 70.0); diffuseColor.rgb = mix(vec3(0.09, 0.06, 0.04), vec3(0.3, 0.215, 0.15), a) * (0.6 + 0.6 * f); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.17, 0.035) * (0.5 + f), smoothstep(0.42, 0.6, m + vNo.y * 0.16) * 0.9); }')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 q = vWp * vec3(6.0, 40.0, 40.0); float o = fbm(q); vec3 g = vec3(fbm(q + vec3(0.2, 0.0, 0.0)) - o, fbm(q + vec3(0.0, 0.2, 0.0)) - o, fbm(q + vec3(0.0, 0.0, 0.2)) - o); normal = normalize(normal - 2.0 * (viewMatrix * vec4(g, 0.0)).xyz); }');
  };
  log.castShadow = log.receiveShadow = true;

  const put = (n: number, least: number, most: number, size: [number, number], keep: (x: number, z: number) => boolean): { x: number; y: number; z: number; s: number; tall: number; turn: number; tint: number }[] => {
    const out: ReturnType<typeof put> = [];
    for (let i = 0; i < 6000 && out.length < n; i++) {
      const a = r() * TAU;
      const d = least + (most - least) * r();
      const [x, z] = [Math.sin(a) * d, Math.cos(a) * d];
      if (keep(x, z)) out.push({ x, y: lie(x, z) - 0.05, z, s: size[0] + (size[1] - size[0]) * r(), tall: 0.9 + r() * 0.25, turn: r() * TAU, tint: r() });
    }
    return out;
  };
  // the view towards the sunrise and the flats stays open
  const open = (x: number, z: number): boolean => z < 0 && Math.abs(x + z * -0.12) < 7 - z * 0.42;
  const fowl = beast(cock);
  const bird = new THREE.Group();
  bird.scale.setScalar(SIZE);
  bird.position.copy(PERCH);
  bird.add(fowl.mesh);
  const trees = [
    planted('trees', broadleaf(8, low ? 50 : 84), stuff, put(low ? 26 : 52, 11, 70, [0.9, 1.6], (x, z) => !open(x, z))),
    planted('palms', fanPalm(5), stuff, put(12, 8, 40, [0.9, 1.5], (x, z) => !open(x, z))),
    planted('ferns', fern(2, low ? 7 : 11, 3), stuff, put(low ? 150 : 420, 1.4, 22, [0.45, 1.05], (x, z) => Math.abs(z + 1.1) > 0.55 && !(z > -0.6 && Math.abs(x) < 1.3 + z * 0.5) && noise(x * 0.4 + 7, z * 0.4, 2) > 0.42)),
    planted('flowers', flowerBush(4), stuff, put(16, 3.4, 24, [0.6, 1.2], (x, z) => !(z > -1 && Math.abs(x) < 3) && !(open(x, z) && z > -9))),
  ];

  /* blocks of flats against the morning, with a few windows lit */
  const N = 15;
  const flats = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.ShaderMaterial({
    uniforms: { fogC: { value: new THREE.Color(...DAWN.fog) }, sun: { value: way } },
    vertexShader: 'varying vec3 vL; varying vec3 vN; varying float vK; void main(){ vec3 size = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vL = position * size; vN = normalize(mat3(instanceMatrix) * (normal / size)); vK = instanceMatrix[3].x; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 fogC, sun; varying vec3 vL; varying vec3 vN; varying float vK; ${NOISE}
      void main(){ float along = abs(vN.x) > 0.5 ? vL.z : vL.x; float floor_ = floor(vL.y / 2.8), room = floor(along / 3.4); vec2 f = vec2(fract(along / 3.4), fract(vL.y / 2.8)); float pane = step(0.18, f.x) * step(f.x, 0.82) * step(0.3, f.y) * step(f.y, 0.86);
        float on = step(0.86, h3(vec3(room, floor_, vK))); vec3 wall = vec3(0.34, 0.27, 0.27) * (0.8 + 0.25 * step(0.5, fract(floor_ / 4.0 + vK))); vec3 c = mix(wall, vec3(0.12, 0.12, 0.17), pane * 0.8) * (0.8 + 0.4 * max(0.0, dot(normalize(vN), sun))); c = mix(c, vec3(1.9, 1.15, 0.5), pane * on);
        gl_FragColor = vec4(mix(c, fogC, 0.42 + 0.35 * exp(-vL.y * 0.05)), 1.0); }`,
  }), N);
  const m = new THREE.Matrix4();
  for (let i = 0; i < N; i++) {
    const x = -150 + i * 22 + (r() - 0.5) * 12;
    m.compose(new THREE.Vector3(x + 40, -6, -250 - r() * 90), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (r() - 0.5) * 0.5), new THREE.Vector3(17 + r() * 24, 34 + r() * 46, 12));
    flats.setMatrixAt(i, m);
  }
  flats.frustumCulled = false;

  /* birds on their way: wings beaten by the shader */
  const F = low ? 26 : 46;
  const flock = ((): THREE.Mesh => {
    const h = new THREE.InstancedBufferGeometry();
    // a body and two wings of two joints each: x across, z along
    const v = [0, 0, 0.42, -0.05, 0, 0, 0.05, 0, 0, 0, 0, -0.5, 0.05, 0, 0.16, 0.05, 0, -0.12, 0.42, 0, 0.12, 0.42, 0, -0.12, 0.95, 0, -0.14, -0.05, 0, 0.16, -0.05, 0, -0.12, -0.42, 0, 0.12, -0.42, 0, -0.12, -0.95, 0, -0.14];
    h.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    h.setIndex([0, 1, 2, 1, 3, 2, 4, 5, 6, 5, 7, 6, 6, 7, 8, 9, 11, 10, 10, 11, 12, 11, 13, 12]);
    const k = new Float32Array(F * 4);
    for (let i = 0; i < k.length; i++) k[i] = r();
    h.setAttribute('k', new THREE.InstancedBufferAttribute(k, 4));
    h.instanceCount = F;
    const me = new THREE.Mesh(
      h,
      new THREE.ShaderMaterial({
        uniforms: { s: { value: 0 }, fogC: { value: new THREE.Color(...DAWN.fog) } },
        vertexShader: 'attribute vec4 k; uniform float s; varying float vF; void main(){ vec3 p = position; float o = abs(p.x); float beat = s * (9.0 + 4.0 * k.w) + k.x * 40.0; float glide = smoothstep(0.1, 0.5, sin(s * 0.8 + k.z * 9.0)); float a = sin(beat) * 0.75 * glide + 0.12; float b = sin(beat - 0.9) * 0.6 * glide; float inner = min(o, 0.42), outer = max(o - 0.42, 0.0); p.y += sin(a) * inner + sin(a + b) * outer; p.x = sign(p.x) * (cos(a) * inner + cos(a + b) * outer); p *= 0.55 + 0.25 * k.y; vec2 way = normalize(vec2(1.0, -0.22)); float along = -64.0 + s * 6.0 + (k.x - 0.5) * 30.0; vec3 c = vec3(0.0, 13.0 + 6.0 * (k.y - 0.5) + sin(s * 0.7 + k.z * 20.0) * 0.6, -36.0 + (k.z - 0.5) * 16.0); c.xz += way * along; vec3 f = vec3(way.x, 0.0, way.y); vec3 side = vec3(-way.y, 0.0, way.x); vec3 w = c + f * p.z + side * p.x + vec3(0.0, p.y, 0.0); vec4 e = viewMatrix * vec4(w, 1.0); vF = 1.0 - exp(-length(e.xyz) * 0.004); gl_Position = projectionMatrix * e; }',
        fragmentShader: 'uniform vec3 fogC; varying float vF; void main(){ gl_FragColor = vec4(mix(vec3(0.03, 0.026, 0.03), fogC, vF), 1.0); }',
        side: THREE.DoubleSide,
      }),
    );
    me.frustumCulled = false;
    return me;
  })();

  const sun = new THREE.DirectionalLight(new THREE.Color(...DAWN.sun), 1.35);
  sun.position.copy(way).multiplyScalar(60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -4, near: 1, far: 110 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  // light thrown back from the ground and the sky behind the audience, so that the bird is more than a shadow
  const kind = new THREE.DirectionalLight(0xffe0c0, 1.5);
  kind.position.set(-2, 2.6, 5);
  scene.add(heaven.mesh, ground, log, ...trees, flats, bird, flock, sun, kind, new THREE.HemisphereLight(new THREE.Color(...DAWN.up), new THREE.Color(0.32, 0.22, 0.14), 1.7));
  const sky = new THREE.Group();
  scene.add(sky);
  return {
    scene,
    sky,
    near: 0.05,
    far: 12000,
    glow: new THREE.Color(0.5, 0.33, 0.2),
    act(t) {
      const s = t - at.from;
      heaven.set(DAWN, way, t);
      env.time.value = t;
      env.wind.value = ctx.reducedMotion ? 0.2 : 0.6;
      const c = crowing(t, at.crow);
      // a bird looks about in quick, small turns
      const look = (n: number): number => (noise(Math.floor(n) * 3.7 + 0.5, 2.5, 2) - 0.5) * 2;
      const n = s / 1.7;
      const turn = look(n) + (look(n + 1) - look(n)) * smooth(0.86, 1, n % 1);
      fowl.pose({ x: 0, z: 0, yaw: -1.12, gone: 0, t: t * 1.6, turn: turn * 0.9 * (1 - c), neck: 0.1 * look(n * 0.6) + c * 0.2, nod: c * 0.32, jaw: c * (0.42 + 0.08 * Math.sin(t * 24)), pitch: c * 0.1, tail: 0.35 + c * 0.8 });
      (flock.material as THREE.ShaderMaterial).uniforms.s.value = s;
    },
    dispose() {
      stuff.dispose();
      stuff.depth.dispose();
    },
  };
}
