// The Sun, close to: a seething surface, loops of glowing gas held up by its magnetic field, the thin corona round it, the
// solar wind that streams out of it, and one coronal mass ejection. The scene's unit is a tenth of the Sun's radius.
// The Sun is drawn in warm gold, as in pictures from space telescopes; seen from space with the bare eye it is white.
import * as THREE from 'three';
import { rng, smooth, TAU } from '../../core/math';
import type { FilmCtx } from '../types';
import { swell, type FilmSet } from '../kit/cutting';
import { NOISE } from '../kit/glsl';
import { dust, stars } from '../kit/points';
import { Wires } from '../kit/wires';

export const SUN_R = 10;
/** where the great cloud leaves the Sun: on the edge as the audience sees it, up and to the right */
const BURST = new THREE.Vector3(0.78, 0.42, 0.34).normalize();

export function makeSun(ctx: FilmCtx, burstAt: number): FilmSet {
  const low = ctx.quality.name === 'low';
  const scene = new THREE.Scene();
  const calm = ctx.reducedMotion;
  const time = { value: 0 };
  const burst = { value: -1 };

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(SUN_R, low ? 48 : 96, low ? 32 : 64),
    new THREE.ShaderMaterial({
      uniforms: { time },
      vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vE; void main(){ vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vE = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float time; varying vec3 vP; varying vec3 vN; varying vec3 vE; ${NOISE}
        void main(){
          vec3 p = vP * 0.55;
          vec3 w = vec3(fbm(p + time * 0.02), fbm(p + 5.2 - time * 0.017), fbm(p + 9.7));
          float big = fbm(p * 0.75 + w * 2.2);
          float grain = n3(vP * 6.5 + w * 3.0 + time * 0.22) * 0.6 + n3(vP * 14.0 - time * 0.3) * 0.4;
          // regions of strong magnetic field: bright all round, with dark spots in the middle
          float busy = smoothstep(0.56, 0.74, fbm(vP * 0.3 + 3.0));
          float spot = smoothstep(0.62, 0.68, n3(vP * 1.15 + 11.0)) * busy;
          float mu = max(0.0, dot(normalize(vN), vE));
          float k = 0.42 + 0.62 * big * big * 2.4 + 0.24 * (grain - 0.5) + busy * 0.7 * (0.6 + 0.4 * grain);
          k *= 1.0 - 0.85 * spot;
          vec3 c = mix(vec3(0.75, 0.13, 0.015), vec3(1.0, 0.55, 0.13), clamp(k, 0.0, 1.0)); c = mix(c, vec3(1.0, 0.86, 0.5), clamp(k - 0.85, 0.0, 1.0));
          k *= 0.45 + 0.55 * pow(abs(mu), 0.5);
          float rim = pow(abs(1.0 - mu), 3.5);
          gl_FragColor = vec4(c * k * 1.55 + vec3(1.0, 0.36, 0.07) * rim * 1.1, 1.0);
        }`,
    }),
  );
  scene.add(ball);

  // the corona: a sheet that always faces the camera, brightest at the Sun's edge and drawn out into streamers
  const corona = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms: { time, burst, eye: { value: new THREE.Vector3() } },
      vertexShader: `varying vec2 vQ; void main(){ vQ = (uv - 0.5) * 2.0 * 4.6; vec4 c = viewMatrix * vec4(0.0, 0.0, 0.0, 1.0); gl_Position = projectionMatrix * (c + vec4(vQ * ${SUN_R.toFixed(1)}, 0.0, 0.0)); }`,
      fragmentShader: `uniform float time; varying vec2 vQ; ${NOISE}
        void main(){
          float r = length(vQ); if (r < 0.96) discard; vec2 d = vQ / r;
          float s = 0.35 + 1.3 * pow(abs(n3(vec3(d * 2.3, time * 0.02))), 1.6) + 0.5 * n3(vec3(d * 9.0, r * 0.7 - time * 0.12));
          float f = 0.62 * exp(-(r - 1.0) * 4.2) + 0.2 * s * exp(-(r - 1.0) * 1.35);
          f *= smoothstep(4.6, 2.6, r);
          gl_FragColor = vec4(mix(vec3(1.0, 0.42, 0.12), vec3(1.0, 0.78, 0.55), smoothstep(1.0, 2.2, r)) * f, 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
    }),
  );
  corona.frustumCulled = false;
  scene.add(corona);

  // loops of glowing gas, in groups over the active regions
  const r = rng(405);
  const groups = low ? 7 : 12;
  const each = low ? 5 : 8;
  const loops = new Wires(groups * each, 28, 3.4);
  const lines: { a: THREE.Vector3; b: THREE.Vector3; up: number; phase: number; tilt: THREE.Vector3 }[] = [];
  const v = new THREE.Vector3();
  for (let gI = 0; gI < groups; gI++) {
    const a = r() * TAU;
    const z = (r() - 0.5) * 1.1;
    const mid = gI === 0 ? BURST.clone() : new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - z * z), z, Math.sin(a) * Math.sqrt(1 - z * z));
    const side = v.set(r() - 0.5, (r() - 0.5) * 0.4, r() - 0.5).cross(mid).normalize().clone();
    for (let k = 0; k < each; k++) {
      const wide = 0.05 + 0.13 * r();
      const off = side.clone().cross(mid).multiplyScalar((k / each - 0.5) * 0.16);
      lines.push({ a: mid.clone().addScaledVector(side, wide).add(off).normalize(), b: mid.clone().addScaledVector(side, -wide).add(off).normalize(), up: wide * (1.6 + r() * 1.4), phase: r() * TAU, tilt: off.multiplyScalar(2.4) });
    }
  }
  scene.add(loops.mesh);
  const hot = new THREE.Color(1.25, 0.55, 0.16);

  // the wind: particles of the Sun's own gas, streaming away all round
  const wind = dust({
    count: low ? 2600 : 7000,
    seed: 31,
    uniforms: { calm: { value: calm ? 0.35 : 1 } },
    head: 'uniform float calm;',
    move: `float a = r.x * 6.28318, z = r.y * 2.0 - 1.0; float q = sqrt(1.0 - z * z); vec3 d = vec3(cos(a) * q, z, sin(a) * q);
      float life = fract(r.z + time * calm * (0.035 + 0.02 * r.w));
      float far = 10.4 + 46.0 * life * (0.45 + 0.55 * life);
      d = normalize(d + 0.05 * sin(vec3(r2.x, r2.y, r2.z) * 6.28 + far * 0.2));
      p = d * far; s = 0.1 + 0.14 * r2.w;
      c = mix(vec3(1.0, 0.55, 0.22), vec3(1.0, 0.82, 0.6), smoothstep(0.1, 0.55, life)) * smoothstep(0.0, 0.05, life) * (1.0 - smoothstep(0.6, 1.0, life)) * 1.3;`,
    least: 2.6,
  });
  scene.add(wind);

  // the great cloud: a loop that swells, tears loose and flies out with a front ahead of it
  const cloud = dust({
    count: low ? 5000 : 15000,
    seed: 77,
    uniforms: { burst, way: { value: BURST } },
    head: `uniform float burst; uniform vec3 way; ${NOISE}`,
    move: `vec3 s1 = normalize(cross(way, vec3(0.0, 1.0, 0.0))), s2 = cross(way, s1);
      float a = r.x * 6.28318; float kind = r.w;
      float g = max(0.0, burst); float grow = g * 1.8 + g * g * 0.1;
      // the bubble: a round front, thicker at the sides, with the loop's bright core behind it
      float th = pow(abs(r.y), 0.62) * 1.25;
      float shell = kind < 0.66 ? 1.0 - 0.16 * r.z * r.z : 0.52 + 0.2 * (r.z - 0.5);
      if (kind >= 0.66) { th = (r.y - 0.5) * 2.2; a = r2.x < 0.5 ? 0.0 : 3.14159; a += (r2.y - 0.5) * 0.5; th = abs(th); }
      float lump = 0.85 + 0.35 * n3(vec3(cos(a) * th, sin(a) * th, kind) * 3.6 + 4.0);
      vec3 d = way * cos(th) + (s1 * cos(a) + s2 * sin(a)) * sin(th) * 1.05;
      p = way * (10.0 + grow * 0.86) + d * grow * 0.78 * shell * lump;
      p += normalize(vec3(r2.x, r2.y, r2.z) - 0.5) * 0.22 * grow * r2.w * 0.4;
      s = (kind < 0.66 ? 0.7 + 1.4 * r2.z : 0.12 + 0.4 * r2.z) * (0.55 + 0.08 * grow);
      float on = smoothstep(0.0, 0.8, g) * (1.0 - smoothstep(10.0, 15.0, g));
      c = (kind < 0.66 ? mix(vec3(1.0, 0.62, 0.32), vec3(1.0, 0.86, 0.7), smoothstep(2.0, 14.0, grow)) * 0.022 * (0.4 + 1.6 * n3(vec3(cos(a) * th, sin(a) * th, 0.3) * 5.0 + 9.0)) : vec3(1.3, 0.5, 0.14) * 0.3) * on * (1.6 / (1.0 + grow * 0.09));
      if (dot(p, p) < 100.0 || on <= 0.0) s = 0.0;`,
    least: 1.8,
  });
  cloud.visible = false;
  scene.add(cloud);

  const sky = stars({ radius: 900, faint: low ? 800 : 1800, bright: 0.6 });
  scene.add(sky);

  const glow = new THREE.Color();
  return {
    scene,
    near: 0.1,
    far: 1200,
    glow,
    warm: burstAt + 3,
    act(t) {
      time.value = calm ? t * 0.4 : t;
      ball.rotation.y = t * 0.012;
      loops.mesh.rotation.y = ball.rotation.y;
      burst.value = t - burstAt;
      cloud.visible = burst.value > 0;
      (wind.material as THREE.ShaderMaterial).uniforms.time.value = t + 60;
      (cloud.material as THREE.ShaderMaterial).uniforms.time.value = t;
      lines.forEach((l, i) => {
        const mine = i < each;
        const g = mine ? Math.max(0, burst.value + 1.2) : 0;
        const lift = l.up * (1 + 0.06 * Math.sin(t * 0.5 + l.phase)) + g * g * 0.05;
        const bright = mine && burst.value > 1.5 ? Math.max(0, 1 - (burst.value - 1.5) / 1.5) : 1;
        loops.set(
          i,
          (u, out) => {
            const k = Math.sin(u * Math.PI);
            out.copy(l.a).lerp(l.b, u).normalize().multiplyScalar(1 + lift * k * 1.05).addScaledVector(l.tilt, k * lift * 2).multiplyScalar(SUN_R);
          },
          hot,
          (u) => bright * (0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + l.phase + u * 5))) * (0.55 + 0.45 * Math.sin(u * Math.PI)),
        );
      });
      const flash = calm ? 0 : swell(burstAt - 0.1, burstAt + 0.5, burstAt + 0.7, burstAt + 3, t);
      glow.setRGB(1, 0.6, 0.28).multiplyScalar(0.75 + 0.25 * flash);
      void smooth;
    },
  };
}
