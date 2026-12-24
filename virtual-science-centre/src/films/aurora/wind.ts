// Riding with the solar wind: electrons and positive ions all round the camera, the Sun behind and one small blue dot
// ahead. Nothing here is to scale: the particles are far larger and far closer together than in the real wind.
import * as THREE from 'three';
import type { FilmCtx } from '../types';
import type { FilmSet } from '../kit/cutting';
import { dust, stars } from '../kit/points';
import { makeGlobe } from '../kit/globe';

export function makeWind(ctx: FilmCtx, from: number, to: number): FilmSet {
  const low = ctx.quality.name === 'low';
  const scene = new THREE.Scene();
  // the camera sits still at the middle and looks along -z; the others overtake it or fall behind
  const L = 90;
  const stream = (count: number, seed: number, colour: string, size: number, slow: number, sign: '+' | '-'): THREE.Points =>
    dust({
      count,
      seed,
      uniforms: { calm: { value: ctx.reducedMotion ? 0.35 : 1 } },
      head: 'uniform float calm;',
      move: `float way = 9.0 + r2.x * 16.0; float a = r.x * 6.28318; float q = 1.6 + pow(abs(r.y), 0.6) * 26.0;
        // they gyrate round the magnetic field that the wind carries with it
        float turn = time * calm * (1.4 + r2.y * 2.0) * ${slow.toFixed(1)} + r2.z * 6.28;
        p = vec3(cos(a) * q + cos(turn) * 0.22, sin(a) * q + sin(turn) * 0.22, ${(L / 2).toFixed(1)} - mod(r.z * ${L.toFixed(1)} + time * calm * way, ${L.toFixed(1)}));
        float edge = smoothstep(0.0, 12.0, ${(L / 2).toFixed(1)} - abs(p.z)); s = ${size.toFixed(3)} * (0.7 + 0.6 * r.w); c = ${colour} * edge * (0.6 + 0.8 * r2.w);`,
      least: 3,
      most: 64,
      sign,
    });
  const ions = stream(low ? 700 : 1700, 11, 'vec3(1.5, 0.72, 0.28)', 0.62, 0.6, '+');
  const electrons = stream(low ? 700 : 1700, 12, 'vec3(0.42, 0.9, 1.7)', 0.34, 1.8, '-');
  // streaks: the same wind, further off
  const far = dust({
    count: low ? 900 : 2600,
    seed: 13,
    move: `float a = r.x * 6.28318; float q = 18.0 + r.y * 70.0; p = vec3(cos(a) * q, sin(a) * q, 160.0 - mod(r.z * 320.0 + time * (9.0 + r2.x * 9.0), 320.0));
      s = 0.34; c = mix(vec3(1.0, 0.62, 0.32), vec3(0.5, 0.75, 1.2), step(0.5, r.w)) * 0.7 * smoothstep(0.0, 40.0, 160.0 - abs(p.z));`,
    least: 2.4,
    most: 9,
  });
  scene.add(ions, electrons, far, stars({ radius: 1800, faint: low ? 1200 : 3000, bright: 0.4 }));

  const sun = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 420),
    new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vQ; void main(){ vQ = (uv - 0.5) * 2.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec2 vQ; void main(){ float r = length(vQ); float d = 1.0 - smoothstep(0.045, 0.052, r); float g = 0.03 / (r * r * 3.0 + 0.02) * smoothstep(1.0, 0.3, r); gl_FragColor = vec4(vec3(1.0, 0.86, 0.66) * d * 7.0 + vec3(1.0, 0.7, 0.42) * g, 1.0); }',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  sun.position.set(-60, 40, 900);
  sun.lookAt(0, 0, 0);
  // the Earth and the Moon, lit from behind the camera
  const globe = makeGlobe(ctx, { sun: new THREE.Vector3(-0.35, 0.2, 1), small: true });
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 12), new THREE.MeshLambertMaterial({ color: 0xb5b2ac }));
  const light = new THREE.DirectionalLight(0xffffff, 2.6);
  light.position.set(-0.35, 0.2, 1);
  scene.add(sun, globe.object, moon, light);

  const glow = new THREE.Color(0.28, 0.3, 0.38);
  return {
    scene,
    near: 0.1,
    far: 2400,
    glow,
    warm: from + 5,
    act(t) {
      for (const p of [ions, electrons, far]) (p.material as THREE.ShaderMaterial).uniforms.time.value = t;
      const u = (t - from) / (to - from);
      // from a dot to a small disc
      const away = 380 * Math.pow(0.12, Math.min(1, Math.max(0, u))) + 8;
      globe.object.position.set(0, 0, -away);
      globe.object.rotation.y = t * 0.02;
      moon.position.set(4.6, 1.1, -away - 5);
    },
    dispose: () => globe.dispose(),
  };
}
