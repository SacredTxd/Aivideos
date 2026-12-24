// The Earth as it was 66 million years ago. The coastlines of today are cut into the plates they lie on, and each plate is
// moved back to about where it was: the Atlantic is narrower, India is an island on its way north, Australia is still joined
// to Antarctica, and shallow seas cover parts of Europe and the edge of what is now Mexico. It is a simplified map.
import * as THREE from 'three';
import { smooth } from '../../core/math';
import { makeNoise } from '../../world/campus/base/kit';
import type { FilmCtx } from '../types';
import { coastlines, onGlobe, unrolled } from '../kit/globe';
import { NOISE } from '../kit/glsl';

type Place = [lat: number, lon: number];
interface Plate {
  /** a point near its middle today, and where that point was; then the turn about it, in degrees anticlockwise from above */
  now: Place;
  then: Place;
  turn: number;
  /** does this place of today's map belong to the plate? */
  has(lat: number, lon: number): boolean;
}
const box = (lat: number, lon: number, a: number, b: number, c: number, d: number): boolean => lat >= a && lat <= b && lon >= c && lon <= d;
/** today's lands between Africa and Asia: a line from the Red Sea to the Gulf, and the foot of the Himalaya */
const inIndia = (lat: number, lon: number): boolean => lon > 66 && lon < 93 && lat > 4 && lat < 34 - 0.32 * (lon - 70) - (lon > 89 ? (lon - 89) * 3 : 0);
const inAfrica = (lat: number, lon: number): boolean => lon > -20 && lon < 60 && lat < 37.6 && lat > -36 && !(lat > 30 && lon > 34 && lat > 37 - (lon - 34) * 0.55) && !(lon > 48 && lat > 26.5) && !(lat > 35.4 && lon > 12) && !(lat > 35.9 && lon < -1);
const inGreenland = (lat: number, lon: number): boolean => lat > 59 && lon > -74 && lon < -10 && !(lat < 78 && lon < -58);
export const PLATES: Plate[] = [
  { now: [5, 20], then: [-7, 14], turn: 6, has: inAfrica },
  { now: [22, 79], then: [-18, 66], turn: 34, has: inIndia },
  { now: [-15, -58], then: [-19, -44], turn: -4, has: (a, o) => a < 12.8 && a > -57 && o < -33 && o > -82.5 && !(a > 7.5 && o < -77.4) },
  { now: [45, -100], then: [50, -78], turn: -8, has: (a, o) => (a > 15.6 && o < -50 && !inGreenland(a, o) && !box(a, o, 15, 27, -86.2, -60)) || (a > 60 && o < -168) },
  { now: [72, -40], then: [67, -27], turn: 0, has: inGreenland },
  { now: [-25, 134], then: [-51, 128], turn: -12, has: (a, o) => a < 0 && a > -48 && o > 110 && o < 156 && !(a > -10 && o < 130) },
  { now: [-42, 173], then: [-60, -170], turn: 0, has: (a, o) => a < -33 && a > -49 && o > 165 },
  { now: [-80, 0], then: [-80, 0], turn: 0, has: (a) => a < -60 },
  { now: [55, 60], then: [54, 62], turn: 2, has: (a, o) => a > -11 && o > -13 && !inAfrica(a, o) && !inIndia(a, o) && !(a < 0 && o > 130) },
];

const Y = new THREE.Vector3(0, 1, 0);
/** the turn that carries a plate from where it is to where it was */
function moved(p: Plate): THREE.Quaternion {
  const a = onGlobe(...p.now);
  const b = onGlobe(...p.then);
  // face north at both places, so that the plate keeps its bearing but for its own turn
  const frame = (v: THREE.Vector3): THREE.Quaternion => {
    const east = new THREE.Vector3().crossVectors(Y, v).normalize();
    const north = new THREE.Vector3().crossVectors(v, east);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(east, north, v));
  };
  const turn = new THREE.Quaternion().setFromAxisAngle(b, (p.turn * Math.PI) / 180);
  return turn.multiply(frame(b)).multiply(frame(a).invert());
}

/** where a place of today's map was then */
export function backThen(lat: number, lon: number): THREE.Vector3 {
  const p = PLATES.find((x) => x.has(lat, lon));
  const v = onGlobe(lat, lon);
  return p ? v.applyQuaternion(moved(p)) : v;
}
/** The crater: at the edge of what is now Mexico (21.3 degrees north, 89.5 degrees west today) */
export const STRIKE = backThen(21.3, -89.5).normalize();
/** the river plain of the film, in what is now Montana and the Dakotas */
export const PLAIN = backThen(47, -104).normalize();

let paint: { map: THREE.DataTexture; users: number } | null = null;

/** land, height and cloud in one small picture */
function paintMap(low: boolean): THREE.DataTexture {
  const [W, H] = [1440, 720];
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  c.fillStyle = '#000';
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#fff';
  c.beginPath();
  for (const line of coastlines()) {
    const round = unrolled(line);
    for (const by of [-360, 0, 360]) {
      if (by && !round.some(([lon]) => lon + by > -180 && lon + by < 180)) continue;
      round.forEach(([lon, lat], i) => (i ? c.lineTo(((lon + by + 180) / 360) * W, ((90 - lat) / 180) * H) : c.moveTo(((lon + by + 180) / 360) * W, ((90 - lat) / 180) * H)));
      c.closePath();
    }
  }
  c.fill('evenodd');
  const now = c.getImageData(0, 0, W, H).data;
  const [w, h] = low ? [512, 256] : [1024, 512];
  const px = new Uint8Array(w * h * 4);
  const noise = makeNoise(660);
  const back = PLATES.map((p) => new THREE.Matrix4().makeRotationFromQuaternion(moved(p).invert()));
  const v = new THREE.Vector3();
  const q = new THREE.Vector3();
  const near = STRIKE;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const lat = 90 - ((j + 0.5) / h) * 180;
      const lon = ((i + 0.5) / w) * 360 - 180;
      onGlobe(lat, lon, 1, v);
      let land = 0;
      let flood = 0;
      for (let k = 0; k < PLATES.length && land < 0.5; k++) {
        q.copy(v).applyMatrix4(back[k]);
        const a = (Math.asin(Math.max(-1, Math.min(1, q.y))) * 180) / Math.PI;
        const o = (Math.atan2(-q.z, q.x) * 180) / Math.PI;
        if (!PLATES[k].has(a, o)) continue;
        // Hudson Bay and the straits of the Arctic islands were dry land; there was no bridge to South America yet
        const filled = k === 3 && (box(a, o, 50.5, 71, -96, -73) || box(a, o, 66, 76, -122, -84));
        const s = filled ? 1 : now[(Math.min(H - 1, Math.floor(((90 - a) / 180) * H)) * W + Math.min(W - 1, Math.floor(((o + 180) / 360) * W))) * 4] / 255;
        if (s > land) land = s;
        // shallow seas: Europe was a group of islands, and the sea reached inland along the Gulf and over North Africa
        if (k === 8 && o < 62 && a < 62 && a > 34) flood = 0.5;
        if (k === 3 && a > 25 && a < 37 && o > -98 && o < -78) flood = 0.62 - (a - 25) * 0.03;
        if (k === 0 && a > 18 && o > -5 && o < 34) flood = 0.4;
        if (k === 2 && a < -30) flood = 0.36;
      }
      const n = noise(v.x * 6 + v.y * 4 + 20, v.z * 6 - v.y * 3 + 20, 5);
      if (flood && n < flood) land = 0;
      // the shelf where the asteroid fell lay under water, with land to the south and west
      const d = (Math.acos(Math.min(1, v.dot(near))) * 180) / Math.PI;
      if (d < 4.6 + (n - 0.5) * 3) land = 0;
      const shelf = land > 0.5 ? 1 : flood || d < 9 ? 0.55 : 0;
      const s2 = (noise(v.x * 4.5 + n * 3 + 80, v.z * 4.5 + v.y * 5.5 + 80, 5) + noise(v.y * 6 + n * 2.4 + 120, v.x * 5 + v.z * 3 + 120, 5)) / 2;
      const k = (j * w + i) * 4;
      px[k] = land * 255;
      px[k + 1] = n * 255;
      px[k + 2] = smooth(0.42, 0.66, s2) * 255;
      px[k + 3] = shelf * 255;
    }
  const t = new THREE.DataTexture(px, w, h, THREE.RGBAFormat);
  t.flipY = true;
  t.wrapS = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export interface OldEarth {
  object: THREE.Group;
  u: {
    sun: THREE.IUniform<THREE.Vector3>;
    /** 0 clear, 1: dust and soot round the whole planet */
    pall: THREE.IUniform<number>;
    /** how far the pall has spread from the place of the strike, in radians */
    reach: THREE.IUniform<number>;
    /** the flash and the ring of the blast */
    flash: THREE.IUniform<number>;
    ring: THREE.IUniform<number>;
    /** the glowing hole */
    hole: THREE.IUniform<number>;
    time: THREE.IUniform<number>;
  };
  dispose(): void;
}

export function makeOldEarth(ctx: FilmCtx, sun: THREE.Vector3): OldEarth {
  const low = ctx.quality.name === 'low';
  paint ??= { map: paintMap(low), users: 0 };
  paint.users++;
  const mine = paint;
  const u: OldEarth['u'] & Record<string, THREE.IUniform> = { map: { value: mine.map }, sun: { value: sun.clone().normalize() }, strike: { value: STRIKE }, pall: { value: 0 }, reach: { value: 0 }, flash: { value: 0 }, ring: { value: 0 }, hole: { value: 0 }, time: { value: 0 } };
  const object = new THREE.Group();
  object.name = 'old earth';
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(1, low ? 96 : 192, low ? 64 : 128),
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vE; varying vec3 vP; void main(){ vUv = uv; vP = position; vN = normalize(mat3(modelMatrix) * position); vec4 w = modelMatrix * vec4(position, 1.0); vE = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform sampler2D map; uniform vec3 sun, strike; uniform float pall, reach, flash, ring, hole, time; varying vec2 vUv; varying vec3 vN; varying vec3 vE; varying vec3 vP; ${NOISE}
        void main(){
          vec3 n = normalize(vN), e = normalize(vE); vec3 p = normalize(vP); float away = length(vE);
          // the map is coarse: noise breaks its edges up when the camera is near
          float f1 = fbm(p * 40.0), f2 = fbm(p * 150.0 + 4.0), f3 = fbm(p * 620.0 + 9.0);
          vec4 m = texture2D(map, vUv + (vec2(f1, f2) - 0.47) * 0.006);
          float edge = m.r + (f2 - 0.47) * 0.5 + (f3 - 0.47) * 0.25;
          float l = smoothstep(0.42, 0.58, edge);
          float cold = smoothstep(0.62, 0.95, abs(p.y) + (m.g - 0.5) * 0.3), warm = 1.0 - smoothstep(0.2, 0.55, abs(p.y) + (m.g - 0.5) * 0.3);
          float dry = smoothstep(0.5, 0.72, m.g + 0.22 * exp(-pow(abs((abs(p.y) - 0.42) * 6.0), 2.0)));
          vec3 g = mix(vec3(0.055, 0.13, 0.035), vec3(0.03, 0.12, 0.03), warm); g = mix(g, vec3(0.3, 0.21, 0.12), dry * 0.75); g = mix(g, vec3(0.13, 0.15, 0.09), cold);
          g *= 0.5 + 0.7 * f2 + 0.45 * f1 + 0.3 * f3;
          float shelf = max(m.a, smoothstep(0.2, 0.5, edge));
          vec3 sea = mix(vec3(0.005, 0.03, 0.085), vec3(0.02, 0.16, 0.2), shelf * (0.55 + 0.5 * f1));
          vec3 c = mix(sea, g, l);
          float day = dot(n, sun); float lit = smoothstep(-0.12, 0.28, day) * (0.25 + 0.75 * max(day, 0.0));
          float cl = smoothstep(0.3, 0.86, m.b * (0.5 + 0.7 * f1 + 0.35 * f2)) ;
          // the blast clears the clouds and throws up a wall as it runs out
          float d = acos(clamp(dot(p, strike), -1.0, 1.0));
          float front = ring; cl *= mix(1.0, smoothstep(front - 0.004, front + 0.02, d), step(0.0001, front));
          float shine = pow(max(0.0, dot(reflect(-sun, n), e)), 240.0) * (1.0 - l) * (1.0 - cl) * (0.35 + 0.9 * f2);
          c = mix(c, vec3(0.82), cl * 0.92);
          vec3 o = c * lit * 1.5 + shine * lit * 0.55;
          // the glowing hole and the hot rock about it
          float r = d / 0.0141; // 1 is the edge of the crater, 90 km from its middle
          float cr = fbm(p * 900.0 + 3.0), cr2 = fbm(p * 2600.0); float hot = hole * ((0.75 * exp(-pow(abs(r * 1.1), 6.0)) + 0.5 * exp(-pow(abs((r - 0.45) * 7.0), 2.0)) + 0.35 * exp(-pow(abs((r - 0.97) * 9.0), 2.0))) * smoothstep(0.3, 0.62, cr * 0.7 + cr2 * 0.4) + 0.28 * exp(-r * 0.8) * f3 * smoothstep(0.42, 0.6, cr2)); o *= 1.0 - 0.8 * hole * exp(-pow(abs(r * 0.95), 6.0));
          o += hot * mix(vec3(1.6, 0.32, 0.04), vec3(3.4, 1.7, 0.5), clamp(hot * 1.2 - 0.35, 0.0, 1.0));
          o += exp(-pow(abs((d - front) * 260.0), 2.0)) * step(0.0001, front) * vec3(1.3, 1.05, 0.8) * exp(-front * 9.0);
          o += flash * vec3(5.0, 4.4, 3.4) * exp(-d * 13.0) + flash * vec3(1.2, 0.9, 0.6) * exp(-d * 2.6);
          // dust and soot: brown at first, then a grey-brown pall over everything
          float cover = 0.0;
          if (pall > 0.0) { float w = fbm(p * 5.0 + vec3(time * 0.05, 0.0, 0.0)), w2 = fbm(p * 13.0 + vec3(time * 0.08, 2.0, w * 2.0)); float a = reach - d + (w - 0.47) * 1.3 + (w2 - 0.47) * 0.4; cover = pall * smoothstep(-0.12, 0.34, a) * (0.72 + 0.28 * w2 * 1.6); vec3 dirt = mix(vec3(0.15, 0.085, 0.048), vec3(0.036, 0.031, 0.029), smoothstep(0.1, 1.5, a)) * (0.55 + 0.9 * w2); o = mix(o, dirt * lit * 1.5, clamp(cover, 0.0, 0.985)); }
          float rim = pow(abs(1.0 - max(0.0, dot(n, e))), 3.0) * smoothstep(0.0, 0.6, away);
          o += mix(vec3(0.16, 0.42, 1.0), vec3(0.45, 0.28, 0.16), clamp(cover, 0.0, 1.0)) * rim * 1.1 * smoothstep(-0.25, 0.35, day);
          gl_FragColor = vec4(o, 1.0);
        }`,
    }),
  );
  const air = new THREE.Mesh(
    new THREE.SphereGeometry(1.035, 96, 64),
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: 'varying vec3 vN; varying vec3 vE; void main(){ vN = normalize(mat3(modelMatrix) * position); vec4 w = modelMatrix * vec4(position, 1.0); vE = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform vec3 sun; uniform float pall; varying vec3 vN; varying vec3 vE; void main(){ float k = -dot(normalize(vN), normalize(vE)); float f = pow(clamp(k * 3.8, 0.0, 1.0), 2.6); float day = dot(normalize(vN), sun); gl_FragColor = vec4(mix(vec3(0.2, 0.5, 1.0), vec3(0.4, 0.27, 0.17), pall * 0.85) * f * 0.75 * smoothstep(-0.3, 0.3, day), 1.0); }',
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  object.add(ball, air);
  return {
    object,
    u,
    dispose() {
      if (--mine.users > 0) return;
      mine.map.dispose();
      if (paint === mine) paint = null;
    },
  };
}
