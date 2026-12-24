// The asteroid on its way, the strike seen from above the Earth, and the pall of dust that goes round the planet.
// In the space set the asteroid is the measure: it is 10 units across, one for each kilometre. In the strike set the Earth
// is: its radius is 1, so that the crater, 180 km wide, measures 0.0283.
import * as THREE from 'three';
import { clamp, rng, smooth } from '../../core/math';
import type { FilmCtx } from '../types';
import { ramp, swell, type FilmSet } from '../kit/cutting';
import { NOISE } from '../kit/glsl';
import { dust, stars } from '../kit/points';
import { Wires } from '../kit/wires';
import { words } from '../kit/words';
import { makeOldEarth, PLAIN, STRIKE } from './paleo';

export const EARTH_KM = 6371;
/** the crater: 180 km from rim to rim */
export const CRATER = 90 / EARTH_KM;
/** Singapore is about 50 km long */
export const SINGAPORE = 50 / EARTH_KM;

/** a dark, battered rock, 10 across on the average */
export function rock(detail: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(5, detail);
  const p = g.attributes.position;
  const r = rng(1980);
  const pits = Array.from({ length: 34 }, () => ({ at: new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(), wide: 0.12 + 0.42 * r() * r() }));
  const lumps = Array.from({ length: 9 }, () => ({ at: new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(), k: (r() - 0.45) * 0.34 }));
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let h = 1;
    for (const l of lumps) h += l.k * Math.max(0, v.dot(l.at)) ** 3;
    for (const c of pits) {
      const d = Math.acos(clamp(v.dot(c.at), -1, 1)) / c.wide;
      if (d < 1.35) h += (d < 1 ? -0.24 * (1 - d * d) + 0.03 : 0.03 * (1 - (d - 1) / 0.35)) * c.wide;
    }
    v.multiplyScalar(5 * h);
    v.y *= 0.88;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
export function rockStuff(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 1, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vP;\n${NOISE}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.45 + 0.7 * fbm(vP * 1.1) + 0.5 * n3(vP * 7.0);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 q = vP * 2.6; float o = fbm(q); vec3 g = vec3(fbm(q + vec3(0.1, 0.0, 0.0)) - o, fbm(q + vec3(0.0, 0.1, 0.0)) - o, fbm(q + vec3(0.0, 0.0, 0.1)) - o); normal = normalize(normal - 3.2 * (viewMatrix * vec4(g, 0.0)).xyz); }');
  };
  return m;
}

export interface SpaceTimes {
  from: number;
  /** the measure of 10 km with Mount Everest beside it */
  everest: [number, number];
  speed: number;
  to: number;
}
/** The asteroid between the stars, with the Earth ahead. It flies along -z. */
export function makeSpace(ctx: FilmCtx, at: SpaceTimes): FilmSet {
  const low = ctx.quality.name === 'low';
  const scene = new THREE.Scene();
  const sunWay = new THREE.Vector3(0.75, 0.35, 0.5).normalize();
  const sky = stars({ radius: 9000, faint: low ? 1500 : 3400, bright: 1.9 });
  const stone = new THREE.Mesh(rock(low ? 24 : 52), rockStuff());
  const sun = new THREE.DirectionalLight(0xfff1dd, 4.6);
  sun.position.copy(sunWay);
  const fill = new THREE.HemisphereLight(0x4a6a9a, 0x0b0d12, 0.35);
  const earth = makeOldEarth(ctx, sunWay);
  // the side with the Americas looks at the asteroid
  earth.object.quaternion.setFromUnitVectors(STRIKE.clone(), new THREE.Vector3(0.12, 0.18, 1).normalize());
  scene.add(sky, stone, sun, fill, earth.object);
  // loose stones and dust that fly with it
  const grit = dust({
    count: low ? 250 : 600,
    seed: 5,
    least: 1.2,
    most: 14,
    solid: true,
    uniforms: { sunW: { value: sunWay } },
    move: 'float d = 6.5 + 34.0 * r.x * r.x; float a = r.y * 6.2832 + time * 0.05 / (0.4 + r.x); p = vec3(cos(a) * d, (r.z - 0.5) * d * 0.9, sin(a) * d); s = 0.05 + 0.3 * r.w * r.w * r.w; c = vec3(0.07, 0.056, 0.046) * (0.4 + r2.x);',
  });
  scene.add(grit);
  /* the measure: a bracket of 10 km, and Mount Everest drawn to the same scale */
  const wires = new Wires(4, 40, 3.2);
  const pale = new THREE.Color(0.75, 0.9, 1);
  const gold = new THREE.Color(1, 0.8, 0.45);
  const ten = words([{ text: 'about 10 km', size: 110 }], 7.4, { px: 740, glow: 1.4, depthTest: false });
  const peak = words([{ text: 'Mount Everest', size: 92 }, { text: '8.8 km above the sea', size: 72, font: 'body' }], 8.6, { px: 860, glow: 1.4, depthTest: false });
  const fast = words([{ text: 'more than 40 000 km/h', size: 80 }], 13, { px: 1000, glow: 1.5, turn: true, depthTest: false });
  ten.mesh.position.set(0, 7.5, 0);
  peak.mesh.position.set(14.1, -6.9, 0);
  scene.add(wires.mesh, ten.mesh, peak.mesh, fast.mesh);
  const outline = [[0, 0], [0.07, 0.16], [0.13, 0.2], [0.24, 0.47], [0.3, 0.5], [0.36, 0.71], [0.4, 0.73], [0.5, 1], [0.57, 0.84], [0.64, 0.8], [0.72, 0.55], [0.79, 0.5], [0.9, 0.2], [1, 0]];
  const glow = new THREE.Color(0.05, 0.06, 0.08);
  const axis = new THREE.Vector3(0.3, 1, 0.2).normalize();
  return {
    scene,
    near: 0.3,
    far: 20000,
    glow,
    warm: (at.everest[0] + at.everest[1]) / 2,
    act(t) {
      const s = t - at.from;
      stone.quaternion.setFromAxisAngle(axis, s * 0.13);
      const u = (grit.material as THREE.ShaderMaterial).uniforms;
      u.time.value = s;
      // the Earth, 12 742 km across, lies ahead and comes nearer; its size here is what the eye would see from that far away
      const near = ramp(at.speed - 1, at.to, t);
      const size = 95 + 1500 * near ** 3;
      earth.object.scale.setScalar(size);
      earth.object.position.set(-1100 + 700 * near, 420 - 330 * near, -4600);
      earth.u.time.value = t;
      const k = swell(at.everest[0], at.everest[0] + 0.8, at.everest[1] - 0.6, at.everest[1], t);
      const grow = smooth(at.everest[0], at.everest[0] + 1.4, t);
      wires.mesh.visible = k > 0.01;
      if (wires.mesh.visible) {
        wires.set(0, (w, o) => void o.set((w - 0.5) * 10 * grow, 6.1, 0), pale, () => k * 1.3);
        wires.set(1, (w, o) => void o.set(-5 * grow, 5.75 + w * 0.7, 0), pale, () => k * 1.3);
        wires.set(2, (w, o) => void o.set(5 * grow, 5.75 + w * 0.7, 0), pale, () => k * 1.3);
        // the mountain stands on the level of the asteroid's foot
        const m = smooth(at.everest[1] - 3.4, at.everest[1] - 2.2, t);
        wires.set(3, (w, o) => {
          const x = w * (outline.length - 1);
          const i = Math.min(outline.length - 2, Math.floor(x));
          const f = x - i;
          o.set(6.6 + (outline[i][0] + (outline[i + 1][0] - outline[i][0]) * f) * 15, -5 + (outline[i][1] + (outline[i + 1][1] - outline[i][1]) * f) * 8.8, 0);
        }, gold, (w) => (w < m ? k * 1.5 : 0));
        ten.show(k * grow);
        peak.show(k * m);
      } else {
        ten.show(0);
        peak.show(0);
      }
      fast.mesh.position.set(13.5, -2, 0);
      fast.show(swell(at.speed + 0.4, at.speed + 1.2, at.speed + 3.6, at.speed + 4.3, t));
    },
    dispose: () => earth.dispose(),
  };
}

export interface StrikeTimes {
  from: number;
  /** the moment it hits */
  hit: number;
  /** the measure of the crater with Singapore beside it */
  measure: [number, number];
  /** a second visit: the shaking travels north */
  north: [number, number];
  /** a third visit: dust goes round the planet */
  pall: [number, number];
}
/** east, north and up at the place of the strike */
const UP = STRIKE;
const EAST = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), UP).normalize();
const NORTH = new THREE.Vector3().crossVectors(UP, EAST).normalize();
/** a place so far east, north and up from the strike, in radii of the Earth, following its curve */
export function over(east: number, north: number, up: number, out = new THREE.Vector3()): THREE.Vector3 {
  const d = Math.hypot(east, north);
  if (d < 1e-9) return out.copy(UP).multiplyScalar(1 + up);
  return out.copy(UP).multiplyScalar(Math.cos(d)).addScaledVector(EAST, (Math.sin(d) * east) / d).addScaledVector(NORTH, (Math.sin(d) * north) / d).multiplyScalar(1 + up);
}
export const STRIKE_UP = UP;

export function makeStrike(ctx: FilmCtx, at: StrikeTimes): FilmSet {
  const low = ctx.quality.name === 'low';
  const scene = new THREE.Scene();
  // late in the morning at the place of the strike
  const sunWay = UP.clone().multiplyScalar(0.78).addScaledVector(EAST, 0.55).addScaledVector(NORTH, 0.28).normalize();
  const earth = makeOldEarth(ctx, sunWay);
  scene.add(earth.object, stars({ radius: 90, faint: low ? 1200 : 2600 }));
  const glow = new THREE.Color();

  /* the asteroid and the trail of glowing air behind it: it comes down steeply from the north-east */
  const wire = new Wires(1, 60, 5);
  const hot = new THREE.Color(1, 0.86, 0.66);
  const from = over(0.17, 0.17, 0.36);
  const head = new THREE.Vector3();
  const spark = dust({ count: 1, least: 9, most: 40, uniforms: { at: { value: head }, k: { value: 1 } }, head: 'uniform vec3 at; uniform float k;', move: 'p = at; s = 0.02; c = vec3(7.0, 5.6, 4.0) * k;' });
  scene.add(wire.mesh, spark);

  /* the rock thrown out: a curtain first, then a plume above the air, on its way round the world */
  const frame = { up: { value: UP }, east: { value: EAST }, north: { value: NORTH } };
  const fly = `
    vec3 throwOut(float a, float vh, float vz, float g, float s_, out float h){
      h = vz * s_ - 0.5 * g * s_ * s_; float th = vh * s_; vec3 way = east * cos(a) + north * sin(a);
      return (up * cos(th) + way * sin(th)) * (1.0 + max(h, 0.0)); }`;
  const since = { value: -1 };
  const curtain = dust({
    count: low ? 5000 : 15000,
    seed: 11,
    least: 1.3,
    most: 34,
    solid: true,
    uniforms: { ...frame, since },
    head: `uniform vec3 up, east, north; uniform float since; ${fly}`,
    move: `float t0 = 0.15 + 0.9 * r.w; float q = since - t0; float a = r.x * 6.2832; float ray = 0.75 + 0.5 * fract(sin(floor(r.x * 46.0) * 91.7) * 437.5);
      float v = (0.010 + 0.022 * r.y * r.y) * ray; float h; p = throwOut(a, v * 0.85, v * 1.55, 0.0055, max(q, 0.0), h);
      float old = smoothstep(0.4, 4.5, q); s = (q > 0.0 && h > -0.0002) ? 0.0008 + 0.0034 * r.z * r.z * smoothstep(0.0, 3.0, q) : 0.0;
      c = mix(vec3(3.6, 1.3, 0.3), vec3(0.075, 0.048, 0.032) * (0.5 + r2.x), old);`,
  });
  const plume = dust({
    count: low ? 4000 : 12000,
    seed: 12,
    least: 1.2,
    most: 22,
    uniforms: { ...frame, since },
    head: `uniform vec3 up, east, north; uniform float since; ${fly}`,
    move: `float t0 = 0.4 + 7.0 * r.w; float q = since - t0; float a = r.x * 6.2832; float v = 0.022 + 0.06 * r.y; float k = 0.25 + 0.75 * r.z; float h;
      p = throwOut(a, v * k * 0.62, v * (1.35 - 0.55 * k), 0.0046, max(q, 0.0), h);
      s = (q > 0.0 && h > 0.0) ? 0.003 + 0.004 * r2.y : 0.0; c = mix(vec3(1.5, 0.75, 0.3), vec3(0.62, 0.2, 0.06), smoothstep(0.0, 7.0, q)) * (0.25 + 0.6 * r2.x) * (1.0 - smoothstep(20.0, 27.0, q));`,
  });
  // between the pieces the curtain is a thin sheet of dust: every point of it left the ground at the same moment, the fast ones outside
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1, low ? 90 : 200, low ? 16 : 36),
    new THREE.ShaderMaterial({
      uniforms: { ...frame, since },
      vertexShader: `uniform vec3 up, east, north; uniform float since; varying vec2 vU; varying float vH; ${fly}
        void main(){ vU = uv; float ray = 0.9 + 0.16 * sin(uv.x * 6.2832 * 23.0) * sin(uv.x * 6.2832 * 7.0 + 1.0); float v = mix(0.0085, 0.0315, uv.y) * mix(1.0, ray, uv.y); float h; vec3 p = throwOut(uv.x * 6.2832, v * 0.85, v * 1.55, 0.0055, max(since - 0.25, 0.0), h); vH = h; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float since; varying vec2 vU; varying float vH; ${NOISE}
        void main(){ if (vH < -0.0004) discard; float a = vU.x * 6.2832; vec3 q = vec3(cos(a) * 9.0, sin(a) * 9.0, vU.y * 1.6 - since * 0.05); float n = fbm(q), m = fbm(q * vec3(4.0, 4.0, 1.5) + 7.0);
          float old = smoothstep(0.5, 4.6, since + (1.0 - vU.y) * 1.2 - 1.0); vec3 c = mix(vec3(3.6, 1.35, 0.32) * (0.4 + 1.2 * m), vec3(0.15, 0.1, 0.068) * (0.35 + 1.3 * m), old);
          float k = smoothstep(0.24, 0.62, n * 0.6 + m * 0.5) * (1.0 - smoothstep(0.82, 1.0, vU.y + (n - 0.5) * 0.3)); gl_FragColor = vec4(c, k * 0.92 * (1.0 - smoothstep(9.0, 14.0, since))); }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  sheet.frustumCulled = false;
  scene.add(sheet, curtain, plume);
  // the ball of fire: a dome of light that swells and goes dull
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 24),
    new THREE.ShaderMaterial({
      uniforms: { age: { value: 0 }, up: frame.up },
      vertexShader: 'varying vec3 vN; varying vec3 vE; varying vec3 vP; void main(){ vP = position; vN = normalize(mat3(modelMatrix) * position); vec4 w = modelMatrix * vec4(position, 1.0); vE = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float age; varying vec3 vN; varying vec3 vE; varying vec3 vP; ${NOISE}
        void main(){ float f = max(0.0, dot(normalize(vN), normalize(vE))); float n = fbm(vP * 3.2 + vec3(0.0, -age * 0.35, age * 0.12)); float cool = smoothstep(0.3, 4.2, age);
          vec3 c = mix(vec3(7.0, 5.6, 4.0), mix(vec3(2.4, 0.62, 0.1), vec3(0.1, 0.05, 0.035), smoothstep(0.38, 0.62, n + cool * 0.2)), smoothstep(0.1, 1.6, age));
          float a = smoothstep(0.0, 0.5, f) * (1.0 - smoothstep(1.8, 4.2, age)) * smoothstep(0.25, 0.55, n + 0.45 - cool * 0.35); gl_FragColor = vec4(c, a); }`,
      transparent: true,
      depthWrite: false,
    }),
  );
  ball.position.copy(UP);
  scene.add(ball);

  /* measures: the crater and Singapore side by side; and the 3000 km to the plain */
  const lines = new Wires(4, 97, 4);
  const white = new THREE.Color(1, 1, 1);
  const pale = new THREE.Color(0.7, 0.9, 1);
  scene.add(lines.mesh);
  const label = (text: string, width: number, at_: THREE.Vector3, px = 560, size = 96): ReturnType<typeof words> => {
    const w = words([{ text, size }], width, { px, glow: 1.6, turn: true, plate: true, depthTest: false });
    w.mesh.position.copy(at_);
    scene.add(w.mesh);
    return w;
  };
  const wide = label('180 km', 0.0185, over(0, 0.0215, 0.002));
  const home = label('Singapore: 50 km', 0.031, over(0, -0.0285, 0.002), 920);
  const plainName = label('about 3000 km', 0.3, new THREE.Vector3().addVectors(UP, PLAIN).normalize().multiplyScalar(1.05).addScaledVector(EAST, 0.17), 820);
  const spot = dust({ count: 1, least: 8, most: 22, uniforms: { at: { value: PLAIN.clone().multiplyScalar(1.004) }, k: { value: 0 } }, head: 'uniform vec3 at; uniform float k;', move: 'p = at; s = 0.035; c = vec3(1.4, 2.6, 1.2) * k;' });
  scene.add(spot);
  const v = new THREE.Vector3();
  const lon = Math.acos(clamp(UP.dot(PLAIN), -1, 1));
  return {
    scene,
    near: 0.004,
    far: 200,
    glow,
    warm: at.hit + 2,
    act(t) {
      const s = t - at.hit;
      const u = earth.u;
      u.time.value = t;
      // coming down: the last two seconds and a half
      const fall = clamp(1 + s / 2.6, 0, 1);
      head.lerpVectors(from, UP, fall);
      const coming = s < 0 && s > -2.6;
      spark.visible = wire.mesh.visible = coming;
      if (coming) {
        (spark.material as THREE.ShaderMaterial).uniforms.k.value = 0.12 + 0.88 * smooth(0.35, 0.85, fall);
        wire.set(0, (w, o) => void o.lerpVectors(from, UP, fall - (1 - w) * 0.34), hot, (w) => w * w * w * 1.6 * smooth(0.3, 0.8, fall));
      }
      const still = t > at.north[0] - 1;
      const later = t > at.pall[0] - 1;
      since.value = s;
      const live = s > 0 && !still;
      // nothing hangs before the camera while the crater is measured
      const clear = t > at.measure[0] - 0.8 && t < at.measure[1];
      sheet.visible = curtain.visible = plume.visible = live && !clear;
      ball.visible = live && s < 4.3;
      const kick = ctx.reducedMotion ? 0.35 : 1;
      u.flash.value = s > 0 ? kick * smooth(0, 0.12, s) * Math.exp(-s * 1.25) : 0;
      u.ring.value = live && !clear ? 0.012 + 0.052 * Math.pow(s, 0.72) : 0;
      u.hole.value = s > 0 ? smooth(0.4, 2, s) * (later ? 0 : still ? 0.5 : 1) : 0;
      if (ball.visible) {
        (ball.material as THREE.ShaderMaterial).uniforms.age.value = s;
        ball.scale.setScalar(0.005 + 0.05 * (1 - Math.exp(-s * 0.9)));
      }
      const m = swell(at.measure[0], at.measure[0] + 0.7, at.measure[1] - 0.6, at.measure[1], t);
      const second = smooth(at.measure[1] - 3.6, at.measure[1] - 2.8, t);
      const go = swell(at.north[0] + 0.6, at.north[0] + 1.2, at.north[1] - 0.5, at.north[1], t);
      lines.mesh.visible = m > 0.01 || go > 0.01;
      for (let i = 0; i < 4; i++) lines.hide(i);
      if (m > 0.01) {
        lines.set(0, (w, o) => void over(Math.cos(w * Math.PI * 2) * CRATER, Math.sin(w * Math.PI * 2) * CRATER, 0.0012, o), white, () => m * 1.2);
        lines.set(1, (w, o) => void over((w * 2 - 1) * CRATER, 0.0, 0.0014, o), white, () => m * 0.9);
        lines.set(2, (w, o) => void over((w - 0.5) * SINGAPORE, -0.0215, 0.0012, o), pale, () => m * second * 1.8);
      }
      if (go > 0.01) lines.set(3, (w, o) => void o.copy(UP).applyAxisAngle(v.crossVectors(UP, PLAIN).normalize(), lon * w).multiplyScalar(1.006), pale, (w) => go * (w < ramp(at.north[0] + 0.5, at.north[0] + 2, t) ? 1.4 : 0.12));
      wide.show(m);
      home.show(m * second);
      plainName.show(go * smooth(at.north[0] + 1.4, at.north[0] + 2, t));
      spot.visible = go > 0.01;
      (spot.material as THREE.ShaderMaterial).uniforms.k.value = go;
      const p = ramp(at.pall[0], at.pall[1], t);
      u.pall.value = later ? 1 : still ? 0.85 : 0.8 * smooth(1.5, 9, s);
      u.reach.value = later ? 0.45 + 3.2 * p : still ? 0.16 : 0.02 + 0.05 * smooth(1.5, 12, s);
      glow.setRGB(0.1, 0.16, 0.28).addScalar(u.flash.value * 1.4).multiplyScalar(later ? 1 - 0.6 * p : 1);
    },
    dispose: () => earth.dispose(),
  };
}
