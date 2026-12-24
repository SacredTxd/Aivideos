// A curtain of the aurora: a thin, folded sheet of light that stands on the lines of the Earth's magnetic field. It is made
// of real surfaces in space, so folds are bright where the student looks along them, and rays seen from below meet in a
// crown overhead, as they do in life.
//
// Heights are true: nearly nothing below about 95 km; oxygen's green from there to about 200 km, brightest near 110 km;
// oxygen's red above about 200 km; nitrogen's blue and purple along the lower edge when the electrons come down hard.
import * as THREE from 'three';
import { NOISE } from '../kit/glsl';

/** The colour of the light at a height in km. `edge` is how strongly the purple lower border shows, `red` the top. */
const PROFILE = /* glsl */ `
vec3 light(float h, float ray, float edge, float red){
  float reach = 26.0 + 58.0 * ray;
  float green = smoothstep(93.0, 106.0, h) * exp(-max(0.0, h - 110.0) / reach);
  float up = smoothstep(150.0, 235.0, h) * exp(-max(0.0, h - 235.0) / (34.0 + 60.0 * ray));
  float low = smoothstep(86.0, 92.0, h) * (1.0 - smoothstep(93.0, 101.0, h)) * (0.25 + 1.1 * ray);
  float violet = smoothstep(110.0, 180.0, h) * exp(-max(0.0, h - 170.0) / 60.0);
  return green * vec3(0.07, 0.92, 0.29) + up * red * vec3(0.72, 0.05, 0.14) + low * edge * vec3(0.72, 0.16, 0.85) + violet * edge * 0.16 * vec3(0.25, 0.2, 1.0);
}`;

export interface CurtainOptions {
  /** GLSL for `vec3 place(float s, float h, float off)`: from the way along (0..1), the height in km and the distance across the sheet in km to a place in the scene */
  place: string;
  /** pieces along and up, and sheets side by side */
  along: number;
  up?: number;
  sheets: number;
  /** thickness of the whole curtain in km */
  thick: number;
  /** rays along the whole length */
  rays: number;
  /** the lowest and highest height drawn, in km */
  low?: number;
  high?: number;
  uniforms?: Record<string, THREE.IUniform>;
}

export interface Curtain {
  mesh: THREE.Mesh;
  u: { time: THREE.IUniform<number>; bright: THREE.IUniform<number>; edge: THREE.IUniform<number>; red: THREE.IUniform<number>; fold: THREE.IUniform<number>; ray: THREE.IUniform<number>; from: THREE.IUniform<number>; to: THREE.IUniform<number> } & Record<string, THREE.IUniform>;
}

export function makeCurtain(o: CurtainOptions): Curtain {
  const up = o.up ?? 9;
  const low = o.low ?? 84;
  const high = o.high ?? 330;
  // rows closer together near the bottom, where the light changes quickly
  const g = new THREE.BufferGeometry();
  const pos: number[] = [];
  const index: number[] = [];
  for (let k = 0; k < o.sheets; k++) {
    const base = pos.length / 3;
    for (let i = 0; i <= o.along; i++) for (let j = 0; j <= up; j++) pos.push(i / o.along, Math.pow(j / up, 1.9), o.sheets > 1 ? k / (o.sheets - 1) - 0.5 : 0);
    for (let i = 0; i < o.along; i++)
      for (let j = 0; j < up; j++) {
        const a = base + i * (up + 1) + j;
        index.push(a, a + up + 1, a + 1, a + 1, a + up + 1, a + up + 2);
      }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  const u = {
    time: { value: 0 },
    bright: { value: 1 },
    edge: { value: 0 },
    red: { value: 0.3 },
    /** how strongly it is folded: 0 a quiet arc, 1 a storm */
    fold: { value: 0 },
    /** how clearly it is drawn out into rays */
    ray: { value: 0.5 },
    /** the part of its length that is lit */
    from: { value: 0 },
    to: { value: 1 },
    ...(o.uniforms ?? {}),
  } as Curtain['u'];
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `uniform float time; uniform float fold; varying vec3 vW; varying vec3 vS; ${NOISE}
      ${o.place}
      void main(){
        float h = mix(${low.toFixed(1)}, ${high.toFixed(1)}, position.y);
        vec3 p = place(position.x, h, position.z * ${o.thick.toFixed(2)});
        vS = vec3(position.x, h, position.z);
        vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `uniform float time; uniform float bright; uniform float edge; uniform float red; uniform float ray; uniform float from; uniform float to; varying vec3 vW; varying vec3 vS; ${NOISE} ${PROFILE}
      void main(){
        float s = vS.x * ${o.rays.toFixed(1)};
        // fine rays that flicker and drift, on broad patches that brighten and fade
        float fine = n1(s * 6.0 + time * 1.9 + vS.z * 1.5) * 0.55 + n1(s * 17.0 - time * 2.6 + vS.z * 3.0) * 0.45;
        float mid = n1(s * 1.3 - time * 0.62 + 40.0);
        float broad = n1(s * 0.23 + time * 0.21 + 9.0);
        float r = mix(0.5, fine * 0.7 + mid * 0.5, ray);
        float k = mix(0.75, 0.25 + 1.6 * r * r + 0.5 * mid, ray) * (0.35 + 1.1 * broad);
        vec3 c = light(vS.y + (mid - 0.5) * 5.0, r, edge * (0.4 + broad), red);
        // a thin sheet is brighter where one looks along it
        vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); float lean = abs(dot(n, normalize(cameraPosition - vW)));
        k *= min(2.1, 0.56 / (lean + 0.2));
        float ends = smoothstep(from, from + 0.06, vS.x) * (1.0 - smoothstep(to - 0.06, to, vS.x));
        float sheet = 1.0 - abs(vS.z) * 1.4;
        gl_FragColor = vec4(c * k * ends * sheet * bright * ${(0.72 / Math.sqrt(o.sheets)).toFixed(3)}, 1.0);
      }`,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = -5;
  mesh.name = 'aurora';
  return { mesh, u };
}

/**
 * How a curtain lies over a place on the Earth where the student stands. One unit is 100 m. It runs from west to east,
 * `far` km to the north (less than 0: to the south), bends down with the round Earth, and leans with the magnetic field, which
 * in northern Norway stands 12 degrees off the upright.
 */
export const OVERHEAD = /* glsl */ `
uniform float far; uniform float seed; uniform float swirl;
vec3 place(float s, float h, float off){
  float u = s * 2.0 - 1.0;
  float x = sign(u) * pow(abs(u), 1.75) * 1500.0;
  float a = x * 0.0021 + seed, t = time;
  // broad bends, then folds that curl over like cloth, then ripples
  float y = far + 60.0 * sin(a * 1.7 + t * 0.11) + 26.0 * sin(a * 4.3 - t * 0.19 + 2.0) + off;
  float q = fold * (0.55 + 0.45 * sin(a * 2.2 - t * 0.13));
  float p1 = x * 0.034 + t * 0.62 + seed * 3.0 + 1.6 * sin(a * 5.0);
  float p2 = x * 0.081 - t * 0.95 + seed;
  y += q * (30.0 * sin(p1) + 11.0 * sin(p2)) + fold * 2.2 * sin(x * 0.21 + t * 2.1);
  x += q * (28.0 * cos(p1) + 10.0 * cos(p2)) * swirl;
  // the lines of the field lean: up and to the south
  float lean = (h - 100.0) * 0.21;
  float d2 = x * x + y * y;
  return vec3(x, h - d2 / 12742.0, -(y - lean)) * 10.0;
}`;
export const overhead = (far: number, seed: number, swirl = 1): Record<string, THREE.IUniform> => ({ far: { value: far }, seed: { value: seed }, swirl: { value: swirl } });
