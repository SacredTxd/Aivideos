// Rising beside a curtain of the aurora, with a scale of heights: from its purple lower edge at about 95 km, through the
// green of oxygen, to oxygen's red above 200 km. One unit is a kilometre, and heights are true.
import * as THREE from 'three';
import type { FilmCtx } from '../types';
import { swell, type FilmSet } from '../kit/cutting';
import { NOISE } from '../kit/glsl';
import { stars } from '../kit/points';
import { Wires } from '../kit/wires';
import { words, type Words } from '../kit/words';
import { makeCurtain } from './curtain';

const EARTH = 6371;
/** where the scale stands */
export const SCALE = { x: 46, z: 26 } as const;

const PLACE = /* glsl */ `
uniform float seed; uniform float back;
vec3 place(float s, float h, float off){
  float x = (s - 0.5) * 1500.0; float t = time;
  float z = back + 46.0 * sin(x * 0.0072 + seed + t * 0.05) + 17.0 * sin(x * 0.021 - t * 0.12 + seed * 2.0) + off;
  float p = x * 0.045 + t * 0.32 + 1.4 * sin(x * 0.013 + seed);
  z += 15.0 * sin(p); x += 13.0 * cos(p);
  z += 3.2 * sin(x * 0.16 - t * 0.5);
  return vec3(x + (h - 100.0) * 0.06, h - (x * x + z * z) / 12742.0, z + (h - 100.0) * 0.12);
}`;

export interface ClimbTimes {
  green: [number, number];
  red: [number, number];
  blue: [number, number];
}

export function makeClimb(ctx: FilmCtx, T: ClimbTimes): FilmSet {
  const low = ctx.quality.name === 'low';
  const scene = new THREE.Scene();
  scene.add(stars({ radius: 9000, faint: low ? 1200 : 3000, bright: 0.85, from: { lat: 69.6, sidereal: 32 } }));

  // the Earth below by night: snow, dark sea, thin cloud, lit by the aurora itself
  const u = { time: { value: 0 }, lit: { value: 1 } };
  const ground = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH, 160, 160, 0, Math.PI * 2, 0, 0.36),
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: 'varying vec3 vP; varying vec3 vW; void main(){ vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float time; uniform float lit; varying vec3 vP; varying vec3 vW; ${NOISE}
        void main(){
          vec2 q = vW.xz * 0.006; float a = fbm(vec3(q * 1.6, 3.0)); float land = smoothstep(0.47, 0.5, a + 0.05 * n3(vec3(q * 22.0, 1.0)));
          float snow = land * (0.55 + 0.6 * fbm(vec3(q * 12.0, 7.0))); float cloud = smoothstep(0.5, 0.78, fbm(vec3(q * 2.6 + 9.0, 11.0 + time * 0.004)));
          float d = length(vW.xz); float glow = exp(-pow(abs((vW.z + 20.0) / 170.0), 2.0)) * lit;
          vec3 c = mix(vec3(0.0012, 0.0030, 0.0065), vec3(0.012, 0.017, 0.026), max(snow * 0.8, cloud));
          c += vec3(0.05, 0.42, 0.17) * glow * (0.12 + 0.5 * snow + 0.55 * cloud) * 0.32;
          // the air makes the far ground hazy, up to the horizon
          vec3 e = normalize(cameraPosition - vW); float mu = max(0.0, dot(normalize(vP), e));
          c += vec3(0.014, 0.034, 0.055) * pow(abs(1.0 - mu), 5.0) * 1.6;
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  ground.position.y = -EARTH;
  ground.frustumCulled = false;
  // the thin line of the air over the horizon, with the faint green glow that is always there about 95 km up
  const air = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH + 130, 160, 120, 0, Math.PI * 2, 0, 0.5),
    new THREE.ShaderMaterial({
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vW; void main(){
          // how close the line of sight comes to the ground
          vec3 c = cameraPosition + vec3(0.0, ${EARTH.toFixed(1)}, 0.0); vec3 d = normalize(vW - cameraPosition); float b = dot(c, d); if (b > 0.0) discard;
          float h = sqrt(max(0.0, dot(c, c) - b * b)) - ${EARTH.toFixed(1)}; if (h < -2.0) discard;
          vec3 col = vec3(0.05, 0.13, 0.26) * exp(-max(h, 0.0) / 16.0) * 0.55 + vec3(0.05, 0.16, 0.07) * exp(-pow(abs((h - 95.0) / 9.0), 2.0)) * 0.42; gl_FragColor = vec4(col, 1.0); }`,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  air.position.y = -EARTH;
  air.frustumCulled = false;
  air.renderOrder = -8;
  scene.add(ground, air);

  const N = low ? 260 : 560;
  const main = makeCurtain({ place: PLACE, along: N, up: 16, sheets: low ? 3 : 6, thick: 7, rays: 72, high: 400, uniforms: { seed: { value: 0.7 }, back: { value: -40 } } });
  const behind = makeCurtain({ place: PLACE, along: N, up: 10, sheets: low ? 2 : 4, thick: 9, rays: 60, high: 380, uniforms: { seed: { value: 3.9 }, back: { value: -230 } } });
  scene.add(main.mesh, behind.mesh);

  /* ---- the scale ---- */
  const wires = new Wires(1 + 7, 2, 2.4);
  const white = new THREE.Color(1, 1, 1);
  const { x, z } = SCALE;
  wires.set(0, (k, o) => void o.set(x, 60 + k * 290, z), white, () => 0.55);
  for (let i = 0; i < 6; i++) wires.set(1 + i, (k, o) => void o.set(x + k * (i % 2 ? 4 : 8), 100 + i * 50, z), white, () => 0.8);
  wires.hide(7);
  scene.add(wires.mesh);
  const label = (text: string, w: number, lx: number, y: number, lz: number, colour: string, px = 640): Words => {
    const l = words([{ text, size: 92, font: 'body', weight: 700, colour }], w, { turn: true, px, glow: 1.05 });
    l.mesh.position.set(lx, y, lz);
    scene.add(l.mesh);
    return l;
  };
  const marks = [100, 200, 300].map((h) => label(`${h} km`, 26, x + 22, h, z, '#ffffff', 420));
  const tags = {
    green: label('Oxygen', 42, -52, 138, 30, '#ffffff'),
    red: label('Oxygen', 42, -52, 250, 34, '#ffffff'),
    blue: label('Nitrogen', 40, -48, 83, 30, '#ffffff'),
  };
  const glow = new THREE.Color();
  return {
    scene,
    near: 0.5,
    far: 20000,
    glow,
    warm: T.red[0] + 2,
    act(t) {
      u.time.value = t;
      for (const c of [main, behind]) {
        c.u.time.value = ctx.reducedMotion ? t * 0.35 : t * 0.8;
        c.u.fold.value = 0.7;
        c.u.ray.value = 0.95;
        c.u.red.value = 0.85;
      }
      main.u.bright.value = 0.72;
      behind.u.bright.value = 0.3;
      const edge = 0.3 + 0.75 * swell(T.blue[0] - 1, T.blue[0] + 1.5, T.blue[1] + 2, T.blue[1] + 3, t);
      main.u.edge.value = behind.u.edge.value = edge;
      marks.forEach((m) => m.show(0.95));
      const during = ([a, b]: [number, number]): number => swell(a + 0.6, a + 1.4, b - 0.4, b + 0.4, t);
      tags.green.show(during(T.green));
      tags.red.show(during(T.red));
      tags.blue.show(during(T.blue));
      const redness = swell(T.red[0], T.red[0] + 2, T.red[1] - 1, T.red[1] + 1, t);
      glow.setRGB(0.18 + 0.5 * redness, 0.85 - 0.45 * redness, 0.42).multiplyScalar(0.55);
    },
  };
}
