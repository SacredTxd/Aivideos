// The campfire's light: flames, embers, sparks and the glow round them, drawn in one call. Every piece is a small
// card; the shader reads what kind it is. By day the fire is out and nothing of this is drawn.
import * as THREE from 'three';
import { smooth } from '../../core/math';

/** 0: cold ash, 1: burning well. The beach sets it by the clock; the exhibit and the lamps follow it. */
export const FIRE_LEVEL = { value: 0 };

/** the fire is lit at twenty to seven, before the night stations open */
const LIT = 18 * 60 + 40;
/** How well the fire burns at a time on the clock, in minutes since midnight. */
export const fireAt = (minutes: number): number => smooth(LIT, LIT + 12, minutes);

const VERTEX = `
  attribute vec3 aAt; attribute vec4 aSize; // aSize: width, height, seed, kind
  uniform float time; uniform float level;
  varying vec2 vUv; varying float vKind; varying float vSeed; varying float vFade;
  void main(){
    vUv = uv; vKind = aSize.w; vSeed = aSize.z; vFade = 1.0;
    vec3 at = aAt;
    vec3 eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
    vec3 p;
    if (vKind < 0.5) {
      // a flame: a card that stands upright and turns to face the camera
      vec3 to = eye - at; to.y = 0.0; to = normalize(to);
      vec3 side = vec3(to.z, 0.0, -to.x);
      float grow = level * (0.86 + 0.14 * sin(time * (2.1 + vSeed) + vSeed * 20.0));
      p = at + side * (uv.x - 0.5) * aSize.x * (0.5 + 0.5 * level) + vec3(0.0, uv.y * aSize.y * grow, 0.0);
    } else if (vKind < 1.5) {
      // glowing embers, lying flat
      p = at + vec3((uv.x - 0.5) * aSize.x, 0.0, (0.5 - uv.y) * aSize.y);
    } else if (vKind < 2.5) {
      // a spark: rises, drifts and goes out
      float t = fract(time * (0.16 + 0.17 * vSeed) + vSeed * 7.3);
      float h = t * (1.5 + 1.6 * vSeed);
      at.y += h;
      at.x += sin(vSeed * 40.0 + h * 2.6 + time * 0.7) * 0.22 * h;
      at.z += cos(vSeed * 57.0 + h * 2.1) * 0.2 * h;
      vFade = level * (1.0 - t) * step(0.25, level) * (0.55 + 0.45 * sin(time * 17.0 + vSeed * 90.0));
      vec4 mv = modelViewMatrix * vec4(at, 1.0);
      mv.xy += (uv - 0.5) * aSize.xy * (1.0 - 0.6 * t);
      gl_Position = projectionMatrix * mv;
      return;
    } else {
      // the glow round the whole fire
      vec4 mv = modelViewMatrix * vec4(at, 1.0);
      mv.xy += (uv - 0.5) * aSize.xy;
      gl_Position = projectionMatrix * mv;
      return;
    }
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;

const FRAGMENT = `
  uniform sampler2D noise; uniform float time; uniform float level;
  varying vec2 vUv; varying float vKind; varying float vSeed; varying float vFade;
  void main(){
    vec3 c = vec3(0.0);
    if (vKind < 0.5) {
      float up = vUv.y;
      float t = time * (0.55 + 0.25 * vSeed);
      float n = texture2D(noise, vec2(vUv.x * 0.34 + vSeed * 3.1, up * 0.42 - t)).r;
      float m = texture2D(noise, vec2(vUv.x * 0.9 + vSeed * 1.7, up * 0.8 - t * 1.9)).r;
      // the flame leans about more the higher it is, and narrows to a ragged tip
      float x = (vUv.x - 0.5) * 2.0 + (n - 0.5) * 1.5 * up;
      float wide = mix(0.78, 0.04, pow(abs(up), 0.75)) * smoothstep(-0.05, 0.16, up);
      float body = wide - abs(x) + (m - 0.5) * 0.75 * (0.25 + up);
      float a = smoothstep(0.0, 0.34, body) * (1.0 - smoothstep(0.62, 0.98, up + (m - 0.5) * 0.5));
      float hot = smoothstep(0.1, 0.62, body) * (1.0 - up * 0.75);
      c = mix(vec3(0.95, 0.16, 0.018), vec3(1.0, 0.58, 0.13), smoothstep(0.0, 0.55, hot + (1.0 - up) * 0.2));
      c = mix(c, vec3(1.0, 0.82, 0.45), hot * hot);
      c *= a * (0.5 + 1.15 * hot) * min(1.0, level * 1.6);
    } else if (vKind < 1.5) {
      vec2 q = (vUv - 0.5) * 2.0;
      float n = texture2D(noise, vUv * 1.1 + vSeed).r;
      float m = texture2D(noise, vUv * 3.1 - vSeed + vec2(time * 0.01, 0.0)).r;
      float edge = 1.0 - smoothstep(0.55, 1.0, max(abs(q.x), abs(q.y)) * 0.35 + length(q) * 0.65);
      float glow = smoothstep(0.4, 0.75, n * 0.55 + m * 0.6) * (0.75 + 0.25 * sin(time * 1.3 + n * 30.0));
      c = mix(vec3(0.6, 0.035, 0.004), vec3(1.0, 0.3, 0.04), glow) * (0.14 + 1.7 * glow) * edge * level;
    } else if (vKind < 2.5) {
      float r = length(vUv - 0.5) * 2.0;
      c = vec3(1.6, 0.72, 0.2) * (1.0 - smoothstep(0.1, 1.0, r)) * vFade * 1.6;
    } else {
      float r = length(vUv - 0.5) * 2.0;
      float k = max(0.0, 1.0 - r);
      c = vec3(1.0, 0.42, 0.13) * k * k * 0.17 * level * (0.92 + 0.08 * sin(time * 7.0) * sin(time * 4.3));
    }
    gl_FragColor = vec4(c, 1.0);
  }`;

export interface Flames {
  mesh: THREE.Mesh;
  /** `t` runs the flames; it stands still for someone who has asked for less motion */
  update(dt: number): void;
  dispose(): void;
}

/** The flames of a fire whose middle is at the origin, with a bed of embers that runs out to x = `bed` on one side. */
export function buildFlames(noise: THREE.Texture, bed: number, calm: boolean): Flames {
  const at: number[] = [];
  const size: number[] = [];
  const put = (x: number, y: number, z: number, w: number, h: number, seed: number, kind: number) => {
    at.push(x, y, z);
    size.push(w, h, seed, kind);
  };
  put(0, 0.85, 0, 5.2, 4.6, 0, 3);
  put(0, 0.1, 0, 1.25, 1.2, 0.2, 1);
  put(Math.sign(bed) * (Math.abs(bed) / 2 + 0.1), 0.125, 0, Math.abs(bed) - 0.1, 0.78, 0.6, 1);
  // the big flames in the middle, smaller ones round them
  const big: [number, number, number, number, number][] = [[0, 0.08, 0.95, 1.05, 0.13], [-0.15, 0.12, 0.76, 0.86, 0.41], [0.17, -0.08, 0.78, 0.92, 0.77], [0.03, 0.24, 0.62, 0.64, 0.58]];
  for (const [x, z, w, h, seed] of big) put(x, 0.1, z, w, h, seed, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    put(Math.cos(a) * 0.32, 0.08, Math.sin(a) * 0.3, 0.42, 0.42 + (i % 3) * 0.12, (i * 0.37 + 0.21) % 1, 0);
  }
  for (let i = 0; i < 26; i++) {
    const seed = (i * 0.618 + 0.11) % 1;
    put(Math.cos(i * 2.4) * 0.26 * seed, 0.35, Math.sin(i * 2.4) * 0.26 * seed, 0.035, 0.035, seed, 2);
  }
  const card = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = card.index;
  g.setAttribute('position', card.attributes.position);
  g.setAttribute('uv', card.attributes.uv);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 3));
  g.setAttribute('aSize', new THREE.InstancedBufferAttribute(new Float32Array(size), 4));
  g.instanceCount = at.length / 3;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 3);
  const time = { value: 4 };
  const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { time, level: FIRE_LEVEL, noise: { value: noise } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const mesh = new THREE.Mesh(g, material);
  mesh.name = 'beach-flames';
  mesh.renderOrder = 3;
  mesh.visible = false;
  return {
    mesh,
    update(dt) {
      mesh.visible = FIRE_LEVEL.value > 0.01;
      time.value += dt * (calm ? 0.12 : 1);
    },
    dispose() {
      g.dispose();
      material.dispose();
    },
  };
}
