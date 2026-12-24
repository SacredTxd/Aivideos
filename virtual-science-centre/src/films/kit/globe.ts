// The Earth from space: real coastlines (Natural Earth), painted once into two small pictures, with a sea that shines, clouds
// and a thin blue edge of air. Radius 1. The north pole is up, and the meridian of Greenwich faces +x.
import * as THREE from 'three';
import { clamp, smooth } from '../../core/math';
import { makeNoise } from '../../world/campus/base/kit';
import type { FilmCtx } from '../types';
import { COAST } from './coast.data';
import { NOISE } from './glsl';

const RAD = Math.PI / 180;
/** a place on the globe, `r` radii from its middle */
export const onGlobe = (lat: number, lon: number, r = 1, out = new THREE.Vector3()): THREE.Vector3 => out.set(Math.cos(lat * RAD) * Math.cos(lon * RAD) * r, Math.sin(lat * RAD) * r, -Math.cos(lat * RAD) * Math.sin(lon * RAD) * r);

/** the outlines of the land, in degrees */
export function coastlines(): [number, number][][] {
  return COAST.split('|').map((line) => {
    const n = line.split(' ').map(Number);
    const out: [number, number][] = [];
    let [x, y] = [0, 0];
    for (let i = 0; i < n.length; i += 2) {
      x += n[i];
      y += n[i + 1];
      out.push([x / 10, y / 10]);
    }
    return out;
  });
}

/** An outline whose longitudes run on past 180 degrees instead of jumping to -180; Antarctica, which goes all the way round, is closed at the pole. */
export function unrolled(line: [number, number][]): [number, number][] {
  let turn = 0;
  const out = line.map(([lon, lat], i): [number, number] => {
    if (i) {
      const step = lon - line[i - 1][0];
      if (step > 180) turn -= 360;
      else if (step < -180) turn += 360;
    }
    return [lon + turn, lat];
  });
  const last = out[out.length - 1];
  if (Math.abs(last[0] - out[0][0]) > 180) {
    const pole = last[1] > 0 ? 90 : -90;
    out.push([last[0], pole], [out[0][0], pole]);
  }
  return out;
}

/** dry lands: longitude, latitude, half width and half height in degrees */
const DESERTS: [number, number, number, number][] = [[5, 23, 30, 9], [26, 22, 12, 9], [46, 23, 11, 9], [56, 29, 9, 6], [64, 42, 15, 6], [85, 40, 9, 4], [104, 42, 11, 4], [72, 27, 5, 4], [133, -25, 14, 8], [21, -24, 7, 6], [-70, -23, 3, 8], [-68, -44, 4, 7], [-111, 33, 7, 6], [44, 8, 5, 5]];

let paint: { land: THREE.CanvasTexture; ground: THREE.DataTexture; users: number } | null = null;

function paintEarth(low: boolean): { land: THREE.CanvasTexture; ground: THREE.DataTexture } {
  const [W, H] = low ? [1024, 512] : [2048, 1024];
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#000';
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#fff';
  c.beginPath();
  const X = (lon: number): number => ((lon + 180) / 360) * W;
  const Y = (lat: number): number => ((90 - lat) / 180) * H;
  for (const line of coastlines()) {
    const round = unrolled(line);
    // an outline that crosses the edge of the map is drawn once more on its other side
    for (const by of [-360, 0, 360]) {
      if (by && !round.some(([lon]) => lon + by > -180 && lon + by < 180)) continue;
      round.forEach(([lon, lat], i) => (i ? c.lineTo(X(lon + by), Y(lat)) : c.moveTo(X(lon + by), Y(lat))));
      c.closePath();
    }
  }
  c.fill('evenodd');
  const land = new THREE.CanvasTexture(canvas);
  land.wrapS = THREE.RepeatWrapping;
  land.anisotropy = 4;
  // colours of the ground, and clouds in the fourth channel
  const [w, h] = low ? [256, 128] : [512, 256];
  const px = new Uint8Array(w * h * 4);
  const noise = makeNoise(1957);
  const col = new THREE.Color();
  const other = new THREE.Color();
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const lat = 90 - ((j + 0.5) / h) * 180;
      const lon = ((i + 0.5) / w) * 360 - 180;
      const p = onGlobe(lat, lon);
      // a smooth number over the sphere from noise on two crossed planes
      const n = (noise(p.x * 3.1 + p.y * 1.7 + 20, p.z * 3.1 - p.y * 2.3 + 20, 5) + noise(p.y * 3.7 + p.z + 50, p.x * 2.9 - p.z * 1.3 + 50, 5)) / 2;
      const cold = smooth(48, 72, Math.abs(lat) + (n - 0.5) * 16);
      const warm = 1 - smooth(8, 34, Math.abs(lat) + (n - 0.5) * 14);
      col.setRGB(0.16, 0.24, 0.09).lerp(other.setRGB(0.07, 0.2, 0.06), warm).lerp(other.setRGB(0.3, 0.29, 0.2), cold * 0.75);
      let dry = 0;
      for (const [x, y, a, b] of DESERTS) dry = Math.max(dry, 1 - smooth(0.55, 1.15, Math.hypot((lon - x) / a, (lat - y) / b) + (n - 0.5) * 1.7));
      col.lerp(other.setRGB(0.43, 0.3, 0.16), dry);
      // ice: Greenland and Antarctica
      const ice = Math.max(1 - smooth(0.75, 1.1, Math.hypot((lon + 41) / 21, (lat - 72) / 12.5)), 1 - smooth(-66, -62, lat), smooth(74, 80, lat));
      col.lerp(other.setRGB(0.86, 0.9, 0.95), ice);
      col.multiplyScalar(0.82 + 0.36 * n);
      // clouds: bands near 50 to 60 degrees and by the equator, fewer over the deserts
      const band = 0.42 + 0.22 * Math.exp(-(((Math.abs(lat) - 56) / 14) ** 2)) + 0.16 * Math.exp(-((lat / 9) ** 2)) - 0.14 * Math.exp(-(((Math.abs(lat) - 24) / 9) ** 2));
      const s = (noise(p.x * 4.5 + n * 3 + 80, p.z * 4.5 + p.y * 5.5 + 80, 5) + noise(p.y * 6 + n * 2.4 + 120, p.x * 5 + p.z * 3 + 120, 5)) / 2;
      const cloud = smooth(1 - band - 0.12, 1 - band + 0.2, s) * (1 - dry * 0.7);
      const k = (j * w + i) * 4;
      px[k] = clamp(col.r, 0, 1) * 255;
      px[k + 1] = clamp(col.g, 0, 1) * 255;
      px[k + 2] = clamp(col.b, 0, 1) * 255;
      px[k + 3] = cloud * 255;
    }
  const ground = new THREE.DataTexture(px, w, h, THREE.RGBAFormat);
  ground.flipY = true;
  ground.wrapS = THREE.RepeatWrapping;
  ground.magFilter = THREE.LinearFilter;
  ground.minFilter = THREE.LinearFilter;
  ground.needsUpdate = true;
  return { land, ground };
}

export interface Globe {
  object: THREE.Group;
  /** the way to the Sun, in the scene */
  sun: THREE.Vector3;
  u: { night: THREE.IUniform<number>; clouds: THREE.IUniform<number> };
  dispose(): void;
}

export function makeGlobe(ctx: FilmCtx, o: { sun: THREE.Vector3; small?: boolean }): Globe {
  const low = ctx.quality.name === 'low';
  paint ??= { ...paintEarth(low), users: 0 };
  paint.users++;
  const mine = paint;
  const sun = o.sun.clone().normalize();
  const u = { land: { value: mine.land }, ground: { value: mine.ground }, sun: { value: sun }, night: { value: 1 }, clouds: { value: 1 } };
  const object = new THREE.Group();
  object.name = 'earth';
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(1, o.small ? 40 : low ? 64 : 128, o.small ? 28 : low ? 48 : 96),
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vE; varying vec3 vP; void main(){ vUv = uv; vP = position; vN = normalize(mat3(modelMatrix) * position); vec4 w = modelMatrix * vec4(position, 1.0); vE = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform sampler2D land; uniform sampler2D ground; uniform vec3 sun; uniform float night; uniform float clouds; varying vec2 vUv; varying vec3 vN; varying vec3 vE; varying vec3 vP; ${NOISE}
        void main(){
          vec3 n = normalize(vN), e = normalize(vE);
          float l = smoothstep(0.35, 0.65, texture2D(land, vUv).r); vec4 g = texture2D(ground, vUv);
          float day = dot(n, sun); float lit = smoothstep(-0.12, 0.28, day) * (0.25 + 0.75 * max(day, 0.0));
          float ice = smoothstep(0.62, 0.8, g.b);
          vec3 sea = mix(vec3(0.004, 0.028, 0.085), vec3(0.55, 0.62, 0.7), ice * smoothstep(0.93, 0.98, vP.y));
          float fine = 0.75 + 0.5 * fbm(vP * 26.0);
          vec3 c = mix(sea, g.rgb * fine, l);
          float cl = smoothstep(0.25, 0.8, g.a * (0.55 + 0.9 * fbm(vP * 11.0 + 3.0))) * clouds;
          float shine = pow(max(0.0, dot(reflect(-sun, n), e)), 50.0) * (1.0 - l) * (1.0 - cl) * 0.8;
          c = mix(c, vec3(0.8), cl * 0.9);
          vec3 day3 = c * lit * 1.5 + shine * lit;
          // on the night side a little starlight, so that the land can still be told from the sea
          vec3 dark = (mix(vec3(0.004, 0.009, 0.02), vec3(0.016, 0.022, 0.026) * (0.6 + g.g), l) + cl * vec3(0.010, 0.013, 0.02)) * night;
          float rim = pow(abs(1.0 - max(0.0, dot(n, e))), 3.0);
          vec3 air = vec3(0.16, 0.42, 1.0) * rim * (0.05 * night + 1.1 * smoothstep(-0.25, 0.35, day));
          gl_FragColor = vec4(day3 + dark + air, 1.0);
        }`,
    }),
  );
  const air = new THREE.Mesh(
    new THREE.SphereGeometry(1.035, o.small ? 32 : 96, o.small ? 24 : 64),
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: 'varying vec3 vN; varying vec3 vE; void main(){ vN = normalize(mat3(modelMatrix) * position); vec4 w = modelMatrix * vec4(position, 1.0); vE = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform vec3 sun; uniform float night; varying vec3 vN; varying vec3 vE; void main(){ float k = -dot(normalize(vN), normalize(vE)); float f = pow(clamp(k * 3.8, 0.0, 1.0), 2.6); float day = dot(normalize(vN), sun); gl_FragColor = vec4(vec3(0.2, 0.5, 1.0) * f * (0.03 * night + 0.75 * smoothstep(-0.3, 0.3, day)), 1.0); }',
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  object.add(ball, air);
  return {
    object,
    sun,
    u,
    dispose() {
      if (--mine.users > 0) return;
      mine.land.dispose();
      mine.ground.dispose();
      if (paint === mine) paint = null;
    },
  };
}
