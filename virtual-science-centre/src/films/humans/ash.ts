// The footprints of Laetoli: a plain under wet volcanic ash, two who walk across it, and what they left behind. The prints are
// dents in the ground itself, each where a foot of the walker comes down, and they appear as it passes.
import * as THREE from 'three';
import { rng, smooth, TAU } from '../../core/math';
import { makeNoise } from '../../world/campus/base/kit';
import { makeEnv, planted, plantStuff } from '../dinosaurs/flora';
import { makeHeaven, MOODS, type Mood } from '../dinosaurs/sky';
import { mix, ramp, swell, type FilmSet } from '../kit/cutting';
import { NOISE } from '../kit/glsl';
import { dust } from '../kit/points';
import { words } from '../kit/words';
import type { FilmCtx } from '../types';
import { figure, type Figure } from './figure';
import type { Cast } from './people';
import { thornTree } from './savanna';

const noise = makeNoise(366);
/** which walker: how far its line lies to the side, how far it starts behind, the length of its legs and feet, and its hips */
export interface Track {
  z: number;
  late: number;
  leg: number;
  foot: number;
  hip: number;
}
/** where the feet of a walker come down along its way: the ankle, how far the body had come, and the side (1 left, -1 right) */
export function steps(k: Track, from: number, to: number): { x: number; z: number; gone: number; side: number }[] {
  const stride = (k.leg * 0.36 * 4) / 1.24;
  const reach = k.leg * 0.36;
  const out: { x: number; z: number; gone: number; side: number }[] = [];
  for (let n = Math.floor((from / stride) * 2) - 1; n * stride * 0.5 < to; n++) {
    const gone = n * stride * 0.5;
    const side = n % 2 === 0 ? 1 : -1;
    // the walker goes towards +x, so its left is at -z
    out.push({ x: gone + reach + k.late, z: k.z - side * k.hip * 0.65, gone: gone + k.late, side });
  }
  return out;
}
const bump = (d: number, r: number, soft: number): number => 1 - smooth(r - soft, r + soft, d);
/** the dent of a foot, 0..1: u ahead of the ankle and v to the outer side, both in lengths of the foot. `grip`: a big toe that stands off, as an ape's */
export function dent(u: number, v: number, grip: number): number {
  let k = bump(Math.hypot((u + 0.07) / 1.08, v), 0.118, 0.03);
  // the outer edge of the sole; the arch leaves the inner side higher
  const t = Math.min(1, Math.max(0, (u + 0.02) / 0.34));
  k = Math.max(k, 0.72 * bump(Math.hypot(u - (-0.02 + 0.34 * t), v - 0.05), 0.066 + (grip ? 0.035 : 0), 0.03));
  k = Math.max(k, 0.95 * bump(Math.hypot((u - 0.34 + v * 0.25) / 0.86, v / 1.16), 0.14, 0.03));
  if (grip) {
    const s = Math.min(1, Math.max(0, ((u - 0.22) * 0.55 - (v + 0.1) * 0.83) / 0.26));
    k = Math.max(k, bump(Math.hypot(u - (0.22 + 0.55 * 0.26 * s), v + 0.1 + 0.83 * 0.26 * s), 0.05, 0.02));
  } else k = Math.max(k, bump(Math.hypot((u - 0.575) / 1.25, v + 0.098), 0.05, 0.017));
  for (let i = 0; i < 4; i++) k = Math.max(k, 0.85 * bump(Math.hypot((u - (0.568 - 0.012 * i - 0.009 * i * i + (grip ? 0.03 : 0))) / (grip ? 2.1 : 1.3), v - (-0.012 + 0.06 * i)), 0.026 - 0.001 * i, 0.013));
  return k;
}

const WET: Mood = { ...MOODS.grey, az: 62, el: 17, sun: [2.5, 2.1, 1.65], up: [0.5, 0.57, 0.68], down: [0.2, 0.2, 0.2], zenith: [0.17, 0.22, 0.29], horizon: [0.62, 0.61, 0.58], halo: [0.9, 0.7, 0.42], fog: [0.42, 0.43, 0.44], thick: 0.0042, cover: 0.72, cloud: [0.95, 0.88, 0.8], shade: [0.25, 0.27, 0.31], dead: 0, ash: 1, through: [0.1, 0.1, 0.1] };

export interface AshTimes {
  from: number;
  rain: number;
  walk: number;
  /** the prints alone; the big toe; an ape's print beside it */
  prints: number;
  toe: number;
  ape: number;
  to: number;
}
/** the print that is looked at closely */
export const NEAR = { x: 0, z: 0 };

export function makeAsh(ctx: FilmCtx, cast: Cast, at: AshTimes): FilmSet {
  const low = ctx.quality.name === 'low';
  const calm = ctx.reducedMotion;
  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0xffffff, WET.thick);
  scene.fog = fog;
  const heaven = makeHeaven();
  scene.add(heaven.mesh);

  const big: Track = { z: 0.02, late: 0, leg: cast.maker.j.leg, foot: cast.maker.kind.foot, hip: cast.maker.kind.hip };
  const small: Track = { z: 0.42, late: -0.55, leg: cast.lucy.j.leg, foot: cast.lucy.kind.foot, hip: cast.lucy.kind.hip };
  const all = [big, small].flatMap((k) => steps(k, -4, 4).map((s) => ({ ...s, foot: k.foot })));
  const mine = all.filter((s) => s.foot === big.foot).sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0];
  NEAR.x = mine.x + mine.foot * 0.25;
  NEAR.z = mine.z;
  /** the ape's print beside it, turned the same way */
  const APE = { x: mine.x, z: mine.z - 0.34, foot: 0.235 };

  /* ---- the ash: a fine strip where the prints are, in a wide plain ---- */
  const plainY = (x: number, z: number): number => {
    const d = Math.hypot(x, z);
    return (noise(x * 0.05 + 4, z * 0.05, 3) - 0.5) * 1.6 * smooth(5, 40, d) + (noise(x * 0.7 + 9, z * 0.7, 2) - 0.5) * 0.05 * smooth(1, 3, Math.abs(z)) + smooth(120, 700, d) * (noise(x * 0.004, z * 0.004 + 7, 4) * 26 - 8);
  };
  const [L, W, cell] = [3.9, 1.45, low ? 0.024 : 0.0125];
  const ash = new THREE.MeshStandardMaterial({ color: 0x8a8883, roughness: 0.62 });
  const u = { gone: { value: 0 }, ape: { value: 0 }, wet: { value: 0 }, time: { value: 0 } };
  ash.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 dent; uniform float gone, ape; varying vec3 vWp; varying float vD;')
      .replace('#include <beginnormal_vertex>', 'float k_ = dent.w > 900.0 ? ape : smoothstep(dent.w - 0.02, dent.w + 0.05, gone); vec3 objectNormal = normalize(normal + vec3(dent.x, 0.0, dent.z) * k_);')
      .replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.y += dent.y * k_; vWp = transformed; vD = -dent.y * k_ * 45.0;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}\nuniform float wet, time; varying vec3 vWp; varying float vD;`)
      .replace('#include <color_fragment>', `{ vec2 q = vWp.xz; float d_ = length(vWp - cameraPosition); float a = fbm(vec3(q * 0.5, 3.0)), b = n3(vec3(q * 60.0, 1.0)), c = n3(vec3(q * 190.0, 5.0));
        float near_ = 1.0 - smoothstep(4.0, 25.0, d_); diffuseColor.rgb *= 0.72 + 0.5 * a + near_ * (0.14 * (b - 0.5) + 0.18 * (c - 0.5)); diffuseColor.rgb *= mix(1.0, 0.62, wet) * (1.0 - 0.3 * clamp(vD, 0.0, 1.0)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.95, 0.5, wet * (0.55 + 0.45 * n3(vec3(vWp.xz * 1.4, 8.0))));')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float d_ = length(vWp - cameraPosition); float k_ = 1.0 - smoothstep(2.0, 16.0, d_); if (k_ > 0.0) { vec3 q = vec3(vWp.xz * 26.0, 1.0); float o = fbm(q); vec3 g = vec3(fbm(q + vec3(0.2, 0.0, 0.0)) - o, 0.0, fbm(q + vec3(0.0, 0.2, 0.0)) - o); normal = normalize(normal - 0.75 * k_ * (viewMatrix * vec4(g, 0.0)).xyz); } }`);
  };
  const mesh = (pos: number[], dents: number[], index: number[], nor?: number[]): THREE.Mesh => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('dent', new THREE.Float32BufferAttribute(dents, 4));
    g.setIndex(index);
    if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    else g.computeVertexNormals();
    const m = new THREE.Mesh(g, ash);
    m.receiveShadow = true;
    m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  {
    const pos: number[] = [];
    const dents: number[] = [];
    const index: number[] = [];
    const nor: number[] = [];
    const base = (x: number, z: number): number => {
      const edge = Math.min(smooth(0, 0.6, W - Math.abs(z)), smooth(0, 0.9, L - Math.abs(x)));
      // at its edges the strip has the very height of the plain, so that no border shows
      return plainY(x, z) + edge * (0.006 + (noise(x * 2.1 + 5, z * 2.1, 3) - 0.5) * 0.022 + (noise(x * 14, z * 14, 2) - 0.5) * 0.003);
    };
    /** the dent at a place, and which walker's step made it */
    const sunk = (x: number, z: number): [number, number] => {
      let [d, when] = [0, 1e6];
      for (const s of all) {
        if (Math.abs(x - s.x - s.foot * 0.25) > s.foot || Math.abs(z - s.z) > s.foot * 0.6) continue;
        const [du, dv] = [(x - s.x) / s.foot, (z - s.z) / s.foot];
        const turn = 0.1 * s.side;
        const [a, b] = [du * Math.cos(turn) - dv * Math.sin(turn), (du * Math.sin(turn) + dv * Math.cos(turn)) * -s.side];
        const k = dent(a, b, 0);
        // ash is pushed up round the foot
        const rim = dent(a * 0.86 + 0.03, b * 0.8, 0) - k;
        const h = -0.02 * k + 0.0045 * Math.max(0, rim);
        if (Math.abs(h) > Math.abs(d)) [d, when] = [h, s.gone + s.foot * 0.2];
      }
      const [a, b] = [(x - APE.x) / APE.foot, ((z - APE.z) / APE.foot) * -mine.side];
      if (Math.abs(a - 0.25) < 0.8 && Math.abs(b) < 0.7) {
        const k = dent(a, b, 1);
        const h = -0.018 * k + 0.004 * Math.max(0, dent(a * 0.87 + 0.03, b * 0.82, 1) - k);
        if (Math.abs(h) > Math.abs(d)) [d, when] = [h, 1000];
      }
      return [d, when];
    };
    /** a piece of the ground in fine steps; `gap`: a place inside it that another piece fills */
    const lay = (x0: number, x1: number, z0: number, z1: number, step: number, up: number, gap?: [number, number, number, number]): void => {
      const [mx, mz] = [Math.round((x1 - x0) / step), Math.round((z1 - z0) / step)];
      const first = pos.length / 3;
      // where the steps are coarse the toes would come out as jags: there the shape is made softer
      const dip = (x: number, z: number): [number, number] => {
        const here = sunk(x, z);
        if (step < 0.007) return here;
        const s = step * 0.75;
        const near = [sunk(x - s, z), sunk(x + s, z), sunk(x, z - s), sunk(x, z + s)];
        return [(here[0] * 2 + near.reduce((a, b) => a + b[0], 0)) / 6, Math.min(here[1], ...near.map((n) => n[1]))];
      };
      for (let j = 0; j <= mz; j++)
        for (let i = 0; i <= mx; i++) {
          const [x, z] = [x0 + ((x1 - x0) * i) / mx, z0 + ((z1 - z0) * j) / mz];
          pos.push(x, base(x, z) + up, z);
          const e = Math.max(0.003, step * 0.6);
          nor.push(...new THREE.Vector3((base(x - e, z) - base(x + e, z)) / (2 * e), 1, (base(x, z - e) - base(x, z + e)) / (2 * e)).normalize().toArray());
          const [d, when] = dip(x, z);
          dents.push((dip(x - e, z)[0] - dip(x + e, z)[0]) / (2 * e), d, (dip(x, z - e)[0] - dip(x, z + e)[0]) / (2 * e), when);
          if (i && j && !(gap && x > gap[0] && x - step < gap[1] && z > gap[2] && z - step < gap[3])) {
            const k = first + j * (mx + 1) + i;
            index.push(k - mx - 2, k - 1, k - mx - 1, k - mx - 1, k - 1, k);
          }
        }
    };
    const fine: [number, number, number, number] = [NEAR.x - 0.3, NEAR.x + 0.3, NEAR.z - 0.52, NEAR.z + 0.2];
    lay(-L, L, -W, W, cell, 0, [fine[0] + cell, fine[1] - cell, fine[2] + cell, fine[3] - cell]);
    lay(...fine, low ? 0.006 : 0.0036, 0.0004);
    mesh(pos, dents, index, nor).name = 'the way of the walkers';
  }
  {
    const pos: number[] = [];
    const index: number[] = [];
    const [rings, round] = [70, 120];
    for (let j = 0; j <= rings; j++) {
      const r = 1800 * Math.pow(j / rings, 2.9) + j * 0.12;
      for (let i = 0; i <= round; i++) {
        const a = (i / round) * TAU;
        const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
        const under = smooth(0.12, 0.4, W - Math.abs(z)) * smooth(0.12, 0.4, L - Math.abs(x));
        pos.push(x, plainY(x, z) - 0.07 * under, z);
        if (j && i) {
          const k = j * (round + 1) + i;
          index.push(k - round - 2, k - 1, k - round - 1, k - round - 1, k - 1, k);
        }
      }
    }
    mesh(pos, new Array((pos.length / 3) * 4).fill(0).map((_, i) => (i % 4 === 3 ? 1e6 : 0)), index).name = 'the plain of ash';
  }

  /* ---- the volcano ---- */
  const PEAK = new THREE.Vector3(-150, 190, -760);
  const cone = ((): THREE.Mesh => {
    const g = new THREE.CylinderGeometry(26, 430, 215, 90, 40, true);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i) / 215 + 0.5, p.getZ(i)];
      const a = Math.atan2(x, z);
      // concave slopes, with gullies
      const r = mix(430, 26, Math.pow(y, 0.62)) * (1 + 0.1 * (noise(Math.sin(a) * 6 + 9, Math.cos(a) * 6 + y * 1.5, 4) - 0.5));
      p.setXYZ(i, Math.sin(a) * r, y * 215 - 12 + (y > 0.98 ? 9 * (noise(a * 3 + 9, 2, 2) - 0.6) : 0), Math.cos(a) * r);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x55524f }));
    m.position.set(PEAK.x, 0, PEAK.z);
    m.frustumCulled = false;
    m.name = 'volcano';
    return m;
  })();
  scene.add(cone);
  // its cloud: puffs that swell as they rise and drift downwind
  const plume = ((): THREE.InstancedMesh => {
    const n = low ? 26 : 44;
    const g = new THREE.PlaneGeometry(1, 1);
    const seeds = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) seeds.set([i / n, (i * 0.618) % 1], i * 2);
    g.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 2));
    const m = new THREE.ShaderMaterial({
      uniforms: { time: u.time, peak: { value: PEAK }, lit: { value: new THREE.Color(0.62, 0.58, 0.55) }, dark: { value: new THREE.Color(0.14, 0.14, 0.155) }, fogC: { value: fog.color } },
      vertexShader: `attribute vec2 seed; uniform float time; uniform vec3 peak; varying vec2 vQ; varying float vA; varying float vS; varying float vT;
        void main(){ float a = fract(seed.x + time * 0.006); vA = a; vS = seed.y; vQ = uv * 2.0 - 1.0; vT = time;
          vec3 c = peak + vec3(60.0 * a + 520.0 * a * a, 400.0 * pow(abs(a), 0.62), 40.0 * (seed.y - 0.5)) + vec3(sin(seed.y * 40.0), cos(seed.y * 71.0), 0.0) * (8.0 + 60.0 * a);
          float s = 60.0 + 380.0 * pow(abs(a), 0.8);
          vec4 e = viewMatrix * vec4(c, 1.0); e.xy += (uv - 0.5) * s; gl_Position = projectionMatrix * e; }`,
      fragmentShader: `uniform vec3 lit, dark, fogC; varying vec2 vQ; varying float vA; varying float vS; varying float vT; ${NOISE}
        void main(){ float r = length(vQ); float n = fbm(vec3(vQ * 1.6 + vS * 9.0, vT * 0.05 + vS * 5.0)); float d = smoothstep(1.0, 0.35, r + (n - 0.5) * 1.15); float l = clamp(0.5 - vQ.x * -0.35 + vQ.y * 0.45 + (n - 0.5) * 1.6, 0.0, 1.0);
          vec3 c = mix(dark, lit, l); c = mix(c, fogC, 0.42 + 0.2 * vA); gl_FragColor = vec4(c, d * smoothstep(0.0, 0.06, vA) * (1.0 - smoothstep(0.6, 1.0, vA)) * 0.9); }`,
      transparent: true,
      depthWrite: false,
    });
    const mesh = new THREE.InstancedMesh(g, m, n);
    mesh.frustumCulled = false;
    mesh.renderOrder = -5;
    mesh.name = 'plume';
    return mesh;
  })();
  scene.add(plume);

  /* ---- bare trees under ash ---- */
  const env = makeEnv();
  env.ash.value = 1;
  env.dead.value = 0.85;
  const stuff = plantStuff(env);
  const r = rng(8);
  const spots = Array.from({ length: 26 }, () => {
    const a = r() * TAU;
    const d = 16 + 150 * r();
    const [x, z] = [Math.sin(a) * d, Math.cos(a) * d];
    return { x, y: plainY(x, z) - 0.2, z, s: 0.6 + 0.5 * r(), turn: r() * TAU, lean: 0.1 * (r() - 0.5) };
  }).filter((p) => Math.abs(p.x) > 9 || p.z > 18);
  scene.add(planted('trees under ash', thornTree(6, 60), stuff, spots));

  /* ---- what falls: first ash, and then rain ---- */
  const falling = { much: { value: 0 }, eye: { value: new THREE.Vector3() }, tone: { value: new THREE.Color() } };
  const flakes = dust({
    count: low ? 500 : 1300,
    seed: 5,
    solid: true,
    uniforms: falling,
    head: 'uniform float much; uniform vec3 tone;',
    move: `vec3 q = vec3(r.x * 26.0, r.y * 11.0 - time * (0.5 + 0.4 * r.w), r.z * 26.0) + vec3(sin(time * 0.6 + r.w * 40.0), 0.0, cos(time * 0.5 + r2.x * 40.0)) * 0.35; q = mod(q - cameraPosition + vec3(13.0, 5.5, 13.0), vec3(26.0, 11.0, 26.0)) - vec3(13.0, 5.5, 13.0) + cameraPosition; p = q; s = 0.012 + 0.02 * r2.y; if (r2.z > much || p.y < 0.02) s = 0.0; c = tone * (0.7 + 0.5 * r2.w);`,
    least: 1.2,
    most: 7,
  });
  scene.add(flakes);
  const rain = ((): THREE.LineSegments => {
    const n = low ? 500 : 1400;
    const g = new THREE.BufferGeometry();
    const a = new Float32Array(n * 8);
    for (let i = 0; i < n; i++) {
      const v = [r(), r(), r()];
      a.set([...v, 0, ...v, 1], i * 8);
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    g.setAttribute('seed', new THREE.BufferAttribute(a, 4));
    const m = new THREE.ShaderMaterial({
      uniforms: { time: u.time, much: { value: 0 } },
      vertexShader: 'attribute vec4 seed; uniform float time, much; varying float vK; void main(){ vec3 b = vec3(18.0, 9.0, 18.0); vec3 q = seed.xyz * b; q.y -= time * 8.0; q = mod(q - cameraPosition + b * 0.5, b) - b * 0.5 + cameraPosition; q.y += seed.w * 0.32; vK = step(fract(seed.x * 57.0), much) * step(0.0, q.y); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0); }',
      fragmentShader: 'varying float vK; void main(){ gl_FragColor = vec4(0.75, 0.8, 0.88, 0.2 * vK); }',
      transparent: true,
      depthWrite: false,
    });
    const l = new THREE.LineSegments(g, m);
    l.frustumCulled = false;
    l.name = 'rain';
    return l;
  })();
  scene.add(rain);

  /* ---- the walkers ---- */
  const walkers: [Figure, Track][] = [[figure(cast.maker), big], [figure(cast.lucy), small]];
  for (const [f] of walkers) scene.add(f.object);

  /* ---- names ---- */
  const tag = (text: string, x: number, z: number, wide: number): ReturnType<typeof words> => {
    const w = words([{ text, size: 60 }], wide, { px: 640, glow: 1.35, plate: true, depthTest: false });
    w.mesh.rotation.x = -Math.PI / 2;
    w.mesh.rotation.z = -Math.PI / 2;
    w.mesh.position.set(x, 0.05, z);
    scene.add(w.mesh);
    return w;
  };
  const names = [tag('Walker in the ash', mine.x - 0.1, mine.z, 0.26), tag('Ape', APE.x - 0.1, APE.z, 0.26)];
  const ring = (x: number, z: number, a: number): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> => {
    const m = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>(new THREE.RingGeometry(0.88, 1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.35, 0.4), transparent: true, opacity: 0, depthTest: false, fog: false }));
    m.scale.set(0.047, 1, 0.032);
    m.rotation.y = a;
    m.position.set(x, 0.022, z);
    m.renderOrder = 15;
    scene.add(m);
    return m;
  };
  const inner = mine.side;
  const rings = [ring(mine.x + mine.foot * 0.565, mine.z + inner * 0.1 * mine.foot, 0), ring(APE.x + APE.foot * 0.3, APE.z + inner * 0.22 * APE.foot, inner * -0.98)];

  /* ---- light ---- */
  const hemi = new THREE.HemisphereLight();
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 80 });
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.01;
  const dir = new THREE.Vector3(Math.sin((WET.az * Math.PI) / 180) * Math.cos((WET.el * Math.PI) / 180), Math.sin((WET.el * Math.PI) / 180), -Math.cos((WET.az * Math.PI) / 180) * Math.cos((WET.el * Math.PI) / 180));
  sun.position.copy(dir).multiplyScalar(40);
  scene.add(hemi, sun);
  const glow = new THREE.Color(0.2, 0.2, 0.2);
  return {
    scene,
    glow,
    near: 0.04,
    far: 12000,
    warm: at.walk + 1,
    act(t) {
      // the Sun comes through when the rain is over
      const clear = smooth(at.walk - 1, at.walk + 1.5, t);
      const m: Mood = { ...WET, sun: WET.sun.map((v) => v * mix(0.3, 1, clear)) as Mood['sun'], thick: mix(0.0062, WET.thick, clear) };
      heaven.set(m, dir, t);
      fog.color.setRGB(...m.fog);
      fog.density = m.thick;
      hemi.color.setRGB(...m.up);
      hemi.groundColor.setRGB(...m.down);
      hemi.intensity = 2;
      sun.color.setRGB(...m.sun);
      sun.intensity = 1.5;
      env.time.value = u.time.value = t;
      env.wind.value = calm ? 0.2 : 0.7;
      u.wet.value = smooth(at.rain, at.rain + 2.5, t);
      falling.much.value = 1 - smooth(at.rain - 0.8, at.rain + 0.4, t);
      falling.tone.value.setRGB(0.42, 0.42, 0.43);
      flakes.visible = falling.much.value > 0.01;
      const pour = swell(at.rain - 0.3, at.rain + 0.4, at.walk - 0.5, at.walk + 0.4, t);
      ((rain.material as THREE.ShaderMaterial).uniforms.much as THREE.IUniform<number>).value = pour;
      rain.visible = pour > 0.01;
      const gone = t < at.walk ? -99 : t >= at.prints ? 99 : -3.3 + (t - at.walk) * 1.02;
      u.gone.value = gone;
      u.ape.value = smooth(at.ape - 0.3, at.ape + 0.7, t);
      for (const [f, k] of walkers) {
        f.object.visible = t >= at.walk && t < at.prints;
        const x = gone + 0;
        if (f.object.visible) f.pose({ x: x + 0, y: 0.004, z: k.z, yaw: Math.PI / 2, gone: x - k.late, walk: 1, turn: k === small ? 0.3 * Math.sin(t * 0.6) : 0.05, t });
      }
      names[0].show(smooth(at.toe - 0.4, at.toe + 0.4, t));
      names[1].show(smooth(at.ape, at.ape + 0.8, t));
      rings.forEach((q, i) => {
        q.material.opacity = [swell(at.toe, at.toe + 0.5, at.to - 1, at.to, t), swell(at.ape + 0.3, at.ape + 0.9, at.to - 1, at.to, t)][i] * (0.75 + 0.25 * Math.sin(t * 4));
        q.visible = q.material.opacity > 0.01;
      });
      glow.setRGB(...m.horizon).multiplyScalar(0.35);
      void ramp;
    },
    dispose() {
      stuff.dispose();
      stuff.depth.dispose();
    },
  };
}
