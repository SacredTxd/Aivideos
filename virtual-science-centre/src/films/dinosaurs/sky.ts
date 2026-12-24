// The sky of the plain: from a gold morning to the red hour when the rock came down again, the dark that followed, and the
// clearing. One dome with clouds, and a table of moods that everything in the landscape follows.
import * as THREE from 'three';
import { NOISE } from '../kit/glsl';

/** light and air at a moment; colours are linear red, green, blue */
export interface Mood {
  /** the Sun: compass bearing from north towards east, and height, in degrees */
  az: number;
  el: number;
  sun: [number, number, number];
  /** light of the sky and of the ground */
  up: [number, number, number];
  down: [number, number, number];
  zenith: [number, number, number];
  horizon: [number, number, number];
  /** the glow round the Sun */
  halo: [number, number, number];
  fog: [number, number, number];
  thick: number;
  /** clouds: how much of the sky they take, and their colour on the lit and the shaded side */
  cover: number;
  cloud: [number, number, number];
  shade: [number, number, number];
  /** the glow of the falling rock high in the air */
  ember: number;
  dead: number;
  ash: number;
  /** light through leaves, against the Sun */
  through: [number, number, number];
  deep: [number, number, number];
}

const base: Mood = {
  az: 62, el: 9,
  sun: [3.5, 2.35, 1.3], up: [0.55, 0.68, 0.95], down: [0.2, 0.17, 0.11],
  zenith: [0.13, 0.27, 0.52], horizon: [0.95, 0.68, 0.44], halo: [1.5, 0.85, 0.35], fog: [0.72, 0.55, 0.4], thick: 0.0042,
  cover: 0.42, cloud: [1.25, 0.86, 0.6], shade: [0.42, 0.4, 0.5], ember: 0, dead: 0, ash: 0, through: [1.5, 1.1, 0.5], deep: [0.035, 0.042, 0.026],
};
export const MOODS = {
  dawn: base,
  morning: { ...base, az: 78, el: 20, sun: [3.9, 3.2, 2.3], up: [0.7, 0.85, 1.15], zenith: [0.1, 0.28, 0.62], horizon: [0.72, 0.74, 0.74], halo: [1.0, 0.75, 0.4], fog: [0.6, 0.62, 0.6], thick: 0.0026, cover: 0.46, cloud: [1.35, 1.25, 1.1], shade: [0.5, 0.55, 0.65], through: [1.2, 1.1, 0.6] },
  quake: { ...base, az: 120, el: 42, sun: [3.6, 3.2, 2.6], up: [0.7, 0.82, 1.0], zenith: [0.12, 0.26, 0.5], horizon: [0.7, 0.68, 0.62], halo: [0.6, 0.5, 0.35], fog: [0.62, 0.58, 0.5], thick: 0.0042, cover: 0.52, cloud: [1.2, 1.1, 1.0], shade: [0.45, 0.47, 0.52], through: [0.7, 0.65, 0.35] },
  ember: { ...base, az: 200, el: 30, sun: [1.25, 0.42, 0.14], up: [0.52, 0.15, 0.06], down: [0.1, 0.04, 0.02], zenith: [0.13, 0.022, 0.012], horizon: [0.5, 0.13, 0.04], halo: [0.35, 0.1, 0.02], fog: [0.27, 0.08, 0.035], thick: 0.0075, cover: 0.62, cloud: [0.32, 0.075, 0.028], shade: [0.05, 0.018, 0.015], ember: 1, dead: 0.25, ash: 0.05, through: [0.5, 0.15, 0.04], deep: [0.03, 0.012, 0.008] },
  dark: { ...base, az: 150, el: 34, sun: [0.2, 0.215, 0.25], up: [0.17, 0.21, 0.27], down: [0.05, 0.055, 0.062], zenith: [0.022, 0.028, 0.038], horizon: [0.09, 0.103, 0.125], halo: [0.05, 0.045, 0.04], fog: [0.078, 0.09, 0.11], thick: 0.017, cover: 0.9, cloud: [0.085, 0.095, 0.115], shade: [0.032, 0.037, 0.047], dead: 0.95, ash: 0.95, through: [0, 0, 0], deep: [0.012, 0.015, 0.018] },
  grey: { ...base, az: 95, el: 26, sun: [1.7, 1.55, 1.3], up: [0.5, 0.56, 0.64], down: [0.14, 0.13, 0.12], zenith: [0.24, 0.3, 0.38], horizon: [0.6, 0.6, 0.58], halo: [0.4, 0.34, 0.24], fog: [0.44, 0.45, 0.45], thick: 0.0085, cover: 0.72, cloud: [0.8, 0.78, 0.74], shade: [0.3, 0.32, 0.36], dead: 1, ash: 0.4, through: [0.3, 0.28, 0.16] },
  spring: { ...base, az: 80, el: 24, sun: [3.6, 3.1, 2.3], up: [0.7, 0.84, 1.05], zenith: [0.12, 0.3, 0.62], horizon: [0.75, 0.78, 0.78], halo: [0.9, 0.7, 0.4], fog: [0.6, 0.64, 0.62], thick: 0.0032, cover: 0.45, cloud: [1.35, 1.27, 1.12], shade: [0.5, 0.55, 0.64], dead: 0, ash: 0, through: [1.3, 1.2, 0.6] },
} satisfies Record<string, Mood>;

/** half-way between two moods */
export function blend(a: Mood, b: Mood, k: number): Mood {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const out = {} as Record<string, number | number[]>;
  for (const key of Object.keys(a) as (keyof Mood)[]) {
    const [x, y] = [a[key], b[key]];
    out[key] = Array.isArray(x) ? x.map((v, i) => v + ((y as number[])[i] - v) * k) : (x as number) + ((y as number) - (x as number)) * k;
  }
  return out as unknown as Mood;
}

export interface Heaven {
  mesh: THREE.Mesh;
  set(m: Mood, sun: THREE.Vector3, t: number): void;
}
export function makeHeaven(): Heaven {
  const col = (): THREE.IUniform<THREE.Color> => ({ value: new THREE.Color() });
  const u = { zenith: col(), horizon: col(), halo: col(), fog: col(), cloud: col(), shade: col(), disc: col(), sun: { value: new THREE.Vector3() }, cover: { value: 0.4 }, ember: { value: 0 }, time: { value: 0 } };
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(9000, 40, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: u,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 zenith, horizon, halo, fog, cloud, shade, disc, sun; uniform float cover, ember, time; varying vec3 vD; ${NOISE}
        void main(){
          vec3 d = normalize(vD); float h = max(d.y, 0.0); float s = max(0.0, dot(d, sun));
          vec3 c = mix(horizon, zenith, pow(smoothstep(0.0, 0.62, h), 0.62));
          c += halo * (pow(abs(s), 6.0) * 0.35 + pow(abs(s), 60.0) * 0.7) + disc * smoothstep(0.99985, 0.99993, s) * 6.0;
          // two layers of cloud on a flat sheet high above
          vec2 q = d.xz / (h + 0.09);
          float a = fbm(vec3(q * 0.85 + vec2(time * 0.004, 0.0), 3.0 + time * 0.002));
          float b = fbm(vec3(q * 0.85 + sun.xz * 0.22 + vec2(time * 0.004, 0.0), 3.0 + time * 0.002));
          float fine = fbm(vec3(q * 3.4 + vec2(time * 0.006, 0.0), 9.0));
          float k = a + (fine - 0.47) * 0.32;
          float edge = 0.78 - cover * 0.62;
          float m = smoothstep(edge, edge + 0.17, k) * smoothstep(0.015, 0.14, d.y);
          float lit = clamp(0.5 + (a - b) * 5.0, 0.0, 1.0) * (1.0 - 0.55 * smoothstep(edge + 0.1, edge + 0.4, k));
          vec3 w = mix(shade, cloud * (1.0 + 1.4 * pow(abs(s), 8.0)), lit);
          c = mix(c, w, m * 0.93);
          // the rock that falls back glows in the high air, unevenly, over the whole sky
          if (ember > 0.0) { float g = fbm(vec3(q * 1.7, time * 0.13)); c += ember * vec3(1.2, 0.24, 0.04) * (0.05 + 0.95 * pow(abs(g), 3.0)) * smoothstep(0.0, 0.4, d.y + 0.1); }
          c = mix(fog, c, smoothstep(-0.01, 0.16, d.y));
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  mesh.renderOrder = -20;
  mesh.frustumCulled = false;
  mesh.name = 'heaven';
  return {
    mesh,
    set(m, sun, t) {
      for (const k of ['zenith', 'horizon', 'halo', 'fog', 'cloud', 'shade'] as const) u[k].value.setRGB(...m[k]);
      u.disc.value.setRGB(...m.sun);
      u.sun.value.copy(sun);
      u.cover.value = m.cover;
      u.ember.value = m.ember;
      u.time.value = t;
    },
  };
}
