// The place the film begins and ends: a fjord in the far north of Norway on a clear night. Snowy mountains on both sides,
// the sea between them like a mirror, a few pines, a red cabin with a light on, and two people on the shore.
// Near things are in metres. The aurora and the stars are so far away that only their directions count.
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng, smooth, TAU } from '../../core/math';
import { makeNoise } from '../../world/campus/base/kit';
import type { FilmCtx, FilmView } from '../types';
import { mix, ramp, swell, type FilmSet } from '../kit/cutting';
import { NOISE } from '../kit/glsl';
import { stars } from '../kit/points';
import { makeCurtain, OVERHEAD, overhead, type Curtain } from './curtain';

/** what the sky does at a moment of the film: brightness, folding, the purple edge and the red top of the curtains */
export interface Mood {
  /** the quiet arc low in the north */
  arc: number;
  /** the curtain that dances half-way up the sky */
  dance: number;
  /** the crown overhead */
  crown: number;
  fold: number;
  edge: number;
  red: number;
  /** the curtains' own clock, so that they can hurry without a jump */
  clock: number;
}

const noise = makeNoise(69);
/** the shore the people stand on, and the fjord that opens to the north */
function height(x: number, z: number): number {
  const north = -z;
  // the water runs from the shore out to the open sea, wider as it goes
  const mid = 60 * Math.sin(north * 0.0021) + 24 * Math.sin(north * 0.006);
  const half = 120 + north * 0.17;
  const side = Math.abs(x - mid) - half;
  const shore = -north + 6 + 5 * Math.sin(x * 0.05) + 2 * Math.sin(x * 0.19);
  const land = Math.max(side * 0.9, shore * 1.0);
  if (land <= 0) return -3;
  const rise = smooth(0, 60, land) * 6 + smooth(40, 900, land) * 520;
  const ridge = 1 - Math.abs(noise(x * 0.0021 + 7, z * 0.0021, 5) * 2 - 1);
  const far = smooth(120, 900, land);
  return -0.4 + Math.min(land * 0.22, 1.5) + rise * mix(0.55, 0.35 + ridge * 1.05, far) + (noise(x * 0.03, z * 0.03, 3) - 0.5) * (2 + 22 * far) * smooth(4, 40, land);
}

function land(rings: number, round: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  const c = new THREE.Color();
  for (let j = 0; j <= rings; j++) {
    const r = 3400 * Math.pow(j / rings, 2.6);
    for (let i = 0; i <= round; i++) {
      const a = (i / round) * TAU;
      const [x, z] = [Math.sin(a) * r, Math.cos(a) * r + 4];
      const y = height(x, z);
      pos.push(x, y, z);
      const e = 2 + r * 0.012;
      const steep = Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e);
      // snow lies where it is not too steep; bare rock shows on the faces, and wet stones at the waterline
      const rock = smooth(0.85, 1.35, steep + (noise(x * 0.02, z * 0.02, 3) - 0.5) * 0.7);
      const wet = 1 - smooth(0.05, 0.7, y);
      c.setRGB(0.86, 0.9, 0.97).lerp(_c.setRGB(0.12, 0.13, 0.15), Math.max(rock * 0.9, wet * 0.85));
      col.push(c.r, c.g, c.b);
    }
  }
  const n = round + 1;
  for (let j = 0; j < rings; j++) for (let i = 0; i < round; i++) index.push(j * n + i, (j + 1) * n + i, j * n + i + 1, j * n + i + 1, (j + 1) * n + i, (j + 1) * n + i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
const _c = new THREE.Color();

/** colour a geometry evenly */
export function dye(g: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  out.deleteAttribute('uv');
  const c = new THREE.Color(hex);
  const n = out.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(col, i * 3);
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number, hex: number, ry = 0): THREE.BufferGeometry => dye(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z), hex);

function pine(): THREE.BufferGeometry {
  const parts = [dye(new THREE.CylinderGeometry(0.05, 0.09, 0.5, 6).translate(0, 0.25, 0), 0x3a2a20)];
  for (let k = 0; k < 5; k++) {
    const y = 0.35 + k * 0.5;
    const r = 0.62 * (1 - k / 5.6);
    parts.push(dye(new THREE.ConeGeometry(r, 0.72, 7, 1, true).translate(0, y + 0.31, 0), 0x16241f));
    // snow on the boughs
    parts.push(dye(new THREE.ConeGeometry(r * 0.74, 0.4, 7, 1, true).translate(0, y + 0.47, 0), 0xb8c4d2));
  }
  return mergeGeometries(parts)!;
}

/** a rounded bar from one point to another, thinner at the end */
function limb(a: [number, number, number], b: [number, number, number], ra: number, rb: number): THREE.BufferGeometry {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const g = new THREE.CylinderGeometry(rb, ra, from.distanceTo(to), 10, 1, true);
  const ends = [new THREE.SphereGeometry(ra, 10, 6).translate(0, -from.distanceTo(to) / 2, 0), new THREE.SphereGeometry(rb, 10, 6).translate(0, from.distanceTo(to) / 2, 0)];
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  return mergeGeometries([g, ...ends])!.applyQuaternion(turn).translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
}

/** A person in a thick coat and a woollen hat, seen from behind, hands in the pockets, looking up. */
function person(x: number, z: number, coat: number, hat: number, tall: number, turn: number): THREE.BufferGeometry {
  const lathe = (rows: [number, number][]): THREE.BufferGeometry => new THREE.LatheGeometry(rows.map(([r, y]) => new THREE.Vector2(r, y)), 18).scale(1, 1, 0.74);
  const parts = [
    dye(limb([-0.1, 0.06, 0], [-0.09, 0.82, 0], 0.075, 0.095), 0x1d2230),
    dye(limb([0.11, 0.06, 0.03], [0.09, 0.82, 0], 0.075, 0.095), 0x1d2230),
    dye(new THREE.CapsuleGeometry(0.07, 0.12, 3, 8).rotateX(Math.PI / 2).translate(-0.1, 0.05, -0.05), 0x14161d),
    dye(new THREE.CapsuleGeometry(0.07, 0.12, 3, 8).rotateX(Math.PI / 2).translate(0.11, 0.05, -0.02), 0x14161d),
    // the coat: wide at the hem, in at the waist, round over the shoulders
    dye(lathe([[0.0, 0.72], [0.27, 0.7], [0.255, 0.86], [0.215, 1.05], [0.23, 1.22], [0.235, 1.33], [0.2, 1.42], [0.11, 1.48], [0, 1.5]]), coat),
    dye(limb([-0.2, 1.36, 0.01], [-0.29, 1.09, 0.03], 0.085, 0.075), coat),
    dye(limb([-0.29, 1.09, 0.03], [-0.215, 0.91, -0.12], 0.075, 0.062), coat),
    dye(limb([0.2, 1.36, 0.01], [0.29, 1.09, 0.03], 0.085, 0.075), coat),
    dye(limb([0.29, 1.09, 0.03], [0.215, 0.91, -0.12], 0.075, 0.062), coat),
    dye(new THREE.SphereGeometry(0.115, 14, 10).scale(0.92, 1.12, 1).rotateX(0.35).translate(0, 1.61, -0.02), 0xd8a684),
    dye(new THREE.SphereGeometry(0.132, 14, 9, 0, TAU, 0, 1.7).scale(0.95, 1.1, 1).rotateX(0.62).translate(0, 1.635, 0.02), hat),
    dye(new THREE.SphereGeometry(0.042, 8, 6).translate(0, 1.765, 0.11), 0xf2ead8),
    dye(new THREE.TorusGeometry(0.108, 0.046, 7, 14).rotateX(Math.PI / 2).translate(0, 1.46, 0), hat),
    // the end of the scarf hangs down the back
    dye(new THREE.BoxGeometry(0.075, 0.3, 0.02).rotateX(-0.06).translate(0.05, 1.29, 0.172), hat),
  ];
  return mergeGeometries(parts)!.scale(tall, tall, tall).rotateY(turn).translate(x, height(x, z), z);
}

export function makeValley(ctx: FilmCtx, mood: (t: number) => Mood): FilmSet & { scene: THREE.Scene; title: THREE.Group } {
  const low = ctx.quality.name === 'low';
  const scene = new THREE.Scene();
  const glow = new THREE.Color();

  /* ---- the sky: about magnetic midnight in late October, at 69.6 degrees north ---- */
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(26000, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { lit: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 lit; varying vec3 vD; void main(){ float h = normalize(vD).y; vec3 c = mix(vec3(0.010, 0.020, 0.040), vec3(0.0022, 0.0042, 0.013), smoothstep(-0.02, 0.6, h));
        c += lit * (0.010 + 0.020 * exp(-max(h, 0.0) * 5.0)); gl_FragColor = vec4(c, 1.0); }`,
    }),
  );
  sky.renderOrder = -20;
  sky.frustumCulled = false;
  const heaven = stars({ radius: 25000, from: { lat: 69.6, sidereal: 32 }, faint: low ? 1400 : 3200 });
  scene.add(sky, heaven);

  const N = low ? 220 : 360;
  const arc = makeCurtain({ place: OVERHEAD, along: N, up: 7, sheets: low ? 3 : 4, thick: 16, rays: 40, uniforms: overhead(420, 0.4, 0.4) });
  const dance = makeCurtain({ place: OVERHEAD, along: N + 90, up: 7, sheets: low ? 3 : 5, thick: 8, rays: 64, uniforms: overhead(170, 2.1) });
  const second = makeCurtain({ place: OVERHEAD, along: N, up: 7, sheets: low ? 2 : 3, thick: 7, rays: 56, uniforms: overhead(255, 5.2) });
  const crown = makeCurtain({ place: OVERHEAD, along: N + 120, up: 7, sheets: low ? 3 : 5, thick: 9, rays: 80, uniforms: overhead(18, 3.3) });
  const curtains: Curtain[] = [arc, dance, second, crown];
  scene.add(...curtains.map((c) => c.mesh));

  /* ---- the land ---- */
  const ground = new THREE.Mesh(land(low ? 62 : 104, low ? 130 : 230), new THREE.MeshLambertMaterial({ vertexColors: true }));
  const r = rng(12);
  const spots: THREE.Matrix4[] = [];
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 2400 && spots.length < (low ? 110 : 270); i++) {
    const a = r() * TAU;
    const d = 26 + 460 * Math.pow(r(), 1.5);
    const [x, z] = [Math.sin(a) * d, Math.cos(a) * d];
    const y = height(x, z);
    // none in front of the people, and none high on the slopes
    if (y < 1.2 || y > 90 || (z < 12 && Math.abs(x) < 30) || Math.hypot(x + 19, z - 9) < 9) continue;
    const s = 1.7 + r() * 2.1;
    spots.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y - 0.3, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * TAU), new THREE.Vector3(s * (0.8 + r() * 0.3), s * 1.15, s * (0.8 + r() * 0.3))));
  }
  const trees = new THREE.InstancedMesh(pine(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), spots.length);
  spots.forEach((s, i) => trees.setMatrixAt(i, s));
  trees.computeBoundingSphere();
  void m4;

  // the cabin, on the left of the shore; a jetty, and a rowing boat pulled up on the snow
  const [cx, cz] = [-19, 9];
  const cy = height(cx, cz) + 0.1;
  const roof = (s: number): THREE.BufferGeometry => dye(new THREE.BoxGeometry(6.6, 0.22, 3.1).rotateX(s * 0.72).translate(0, 3.62, s * 1.22), 0xdfe7f2);
  const gable = new THREE.BufferGeometry();
  gable.setAttribute('position', new THREE.Float32BufferAttribute([2.95, 2.5, 2.2, 2.95, 2.5, -2.2, 2.95, 4.35, 0, -2.95, 2.5, -2.2, -2.95, 2.5, 2.2, -2.95, 4.35, 0], 3));
  gable.computeVertexNormals();
  gable.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2));
  const cabin = mergeGeometries([
    box(5.9, 2.7, 4.4, 0, 1.25, 0, 0x8c2a22),
    dye(gable, 0x8c2a22),
    roof(1),
    roof(-1),
    ...[-2.95, 2.95].flatMap((x) => [-2.2, 2.2].map((z) => box(0.18, 2.7, 0.18, x, 1.25, z, 0xe8e4da))),
    ...[-1.5, 1.5].flatMap((x) => [box(1.2, 0.12, 0.1, x, 2.1, -2.22, 0xe8e4da), box(1.2, 0.12, 0.1, x, 1.0, -2.22, 0xe8e4da), box(0.12, 1.2, 0.1, x - 0.55, 1.55, -2.22, 0xe8e4da), box(0.12, 1.2, 0.1, x + 0.55, 1.55, -2.22, 0xe8e4da)]),
    box(0.6, 1.3, 0.6, 1.3, 4.6, 0.5, 0x4c4a4c),
    box(0.95, 2.0, 0.1, 2.98, 1.1, 0.4, 0xe8e4da, Math.PI / 2),
  ])!
    .rotateY(-0.5)
    .translate(cx, cy, cz);
  const jetty: THREE.BufferGeometry[] = [box(1.5, 0.12, 15, 9, 0.62, -9, 0x6b5a4a)];
  for (let i = 0; i < 6; i++) for (const s of [-0.65, 0.65]) jetty.push(dye(new THREE.CylinderGeometry(0.09, 0.1, 3, 6).translate(9 + s, -0.4, -2.6 - i * 2.7), 0x4a3c30));
  const people = [person(-2.5, 0.4, 0xb0392c, 0x2c4a7c, 1.02, 0.12), person(-1.72, 0.62, 0x2c5f74, 0xd8a33a, 0.86, -0.1)];
  const things = new THREE.Mesh(mergeGeometries([cabin, ...jetty, ...people])!, new THREE.MeshLambertMaterial({ vertexColors: true }));
  const panes = new THREE.Mesh(
    mergeGeometries([-1.5, 1.5].map((x) => new THREE.PlaneGeometry(1.0, 1.0).rotateY(Math.PI).translate(x, 1.55, -2.23)))!.rotateY(-0.5).translate(cx, cy, cz),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.45, 0.55), side: THREE.DoubleSide }),
  );
  const lamp = new THREE.PointLight(0xffb060, 30, 26, 1.8);
  lamp.position.set(cx + 1.2, cy + 1.8, cz - 3.4);
  // a lantern on the snow beside the two
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 1.9, 0.7) }));
  lantern.position.set(-3.3, height(-3.3, 0.2) + 0.14, 0.2);
  const flame = new THREE.PointLight(0xffa850, 7, 12, 1.8);
  flame.position.copy(lantern.position).add(new THREE.Vector3(0, 0.35, 0.1));
  scene.add(ground, trees, things, panes, lamp, lantern, flame);

  /* ---- the light on the snow comes from the sky ---- */
  const fill = new THREE.HemisphereLight(0x6fffb0, 0x101c2a, 0.3);
  const from = new THREE.DirectionalLight(0x7affb8, 0.3);
  from.position.set(200, 700, -900);
  const star = new THREE.HemisphereLight(0x8fb4e8, 0x1a2434, 0.075);
  scene.add(fill, from, star);

  /* ---- the sea, with the sky in it ---- */
  const side = low ? 320 : 900;
  const mirror = new Reflector(new THREE.PlaneGeometry(4200, 4200), {
    textureWidth: side,
    textureHeight: Math.round(side * 0.6),
    multisample: 0,
    clipBias: 0.02,
    shader: {
      name: 'fjord',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, time: { value: 0 }, deep: { value: new THREE.Color(0.0012, 0.0035, 0.006) } },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; void main(){ vUv = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float time; uniform vec3 deep; varying vec4 vUv; varying vec3 vW; ${NOISE}
        void main(){
          vec3 e = cameraPosition - vW; float d = length(e); float up = e.y / d;
          vec2 q = vW.xz;
          // slow, long ripples; close to the shore they are finer
          float a = n3(vec3(q * 0.35, time * 0.5)) + 0.5 * n3(vec3(q * 1.3 + 9.0, time * 0.9)) - 0.75;
          float b = n3(vec3(q * 0.12 + 30.0, time * 0.3)) - 0.5;
          vec2 uv = vUv.xy / vUv.w + vec2(a * 0.012, (a * 0.03 + b * 0.05)) * min(1.0, 9.0 / d + 0.35);
          vec3 c = texture2D(tDiffuse, uv).rgb * 0.7 + texture2D(tDiffuse, uv + vec2(0.0, 0.012)).rgb * 0.3;
          float f = 0.08 + 0.92 * pow(abs(1.0 - up), 4.0);
          gl_FragColor = vec4(mix(deep, c * 0.8, f), 1.0);
        }`,
    },
  } as ConstructorParameters<typeof Reflector>[1]);
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.set(0, 0, -1200);
  // the words in the sky are not mirrored, and the drawing of the reflection does not redraw shadows
  scene.add(mirror);

  /** the title and the credits hang here */
  const title = new THREE.Group();
  scene.add(title);

  const lit = new THREE.Color();
  return {
    scene,
    title,
    near: 0.2,
    far: 60000,
    glow,
    warm: 24,
    act(t: number, _view: FilmView) {
      const k = mood(t);
      const set = (c: Curtain, bright: number, fold: number, speed = 1): void => {
        c.mesh.visible = bright > 0.003;
        c.u.bright.value = bright;
        c.u.fold.value = fold;
        c.u.time.value = k.clock * speed;
        c.u.edge.value = k.edge;
        c.u.red.value = k.red;
        c.u.ray.value = mix(0.35, 1, Math.min(1, fold * 1.4));
      };
      set(arc, k.arc * 0.62, k.fold * 0.3, 0.5);
      set(dance, k.dance, k.fold);
      set(second, k.dance * 0.6, k.fold * 0.8, 0.9);
      set(crown, k.crown, k.fold, 1.05);
      (heaven.material as THREE.ShaderMaterial).uniforms.time.value = ctx.reducedMotion ? 0 : t;
      const all = k.arc * 0.35 + k.dance * 0.8 + k.crown * 1.1;
      // the light of the whole sky on the snow: green, and pinker when the lower edge shows
      lit.setRGB(0.3 + 0.3 * k.edge + 0.2 * k.red, 1, 0.6 + 0.2 * k.edge);
      (sky.material as THREE.ShaderMaterial).uniforms.lit.value.copy(lit).multiplyScalar(all);
      fill.color.copy(lit);
      fill.intensity = 0.02 + all * 0.13;
      from.color.copy(lit);
      from.intensity = all * 0.17;
      glow.copy(lit).multiplyScalar(0.08 + all * 0.5);
      (mirror.material as THREE.ShaderMaterial).uniforms.time.value = ctx.reducedMotion ? 0 : t;
      flame.intensity = 7 + 1.2 * Math.sin(t * 9.1) * Math.sin(t * 5.3);
    },
    dispose() {
      mirror.getRenderTarget().dispose();
    },
  };
}

export { height as groundAt, ramp, swell };
