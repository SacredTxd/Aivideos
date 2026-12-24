// The Earth's magnetic field in the solar wind, seen from the side. The unit is the Earth's radius, and the Sun is far away in
// the direction of -x. The field starts as that of a bar magnet; the wind squeezes its day side and draws the night side
// out into a tail; in the tail the lines break and join again, and electrons run down the lines to a ring round each
// magnetic pole. Sizes are about right (the day side's edge near 10 Earth radii); a real tail is far longer.
import * as THREE from 'three';
import { clamp, rng, smooth, TAU } from '../../core/math';
import { ease, mix, ramp, swell, type FilmSet } from '../kit/cutting';
import { makeGlobe, onGlobe } from '../kit/globe';
import { NOISE } from '../kit/glsl';
import { dust, sized, stars } from '../kit/points';
import { Wires } from '../kit/wires';
import { words, type Words } from '../kit/words';
import type { FilmCtx } from '../types';

export interface ShieldTimes {
  /** the core glows, the lines come out */
  core: [number, number];
  lines: number;
  /** the wind arrives */
  wind: number;
  /** the field is pushed out of shape */
  squeeze: [number, number];
  /** energy builds up in the tail */
  load: [number, number];
  /** the lines break */
  snap: number;
  end: number;
}

/** where the lines come apart, in Earth radii down the tail */
const BREAK = 22;
/** the ring of the aurora lies about here, in degrees of magnetic latitude */
export const RING = 67;

/** the turn that brings the Earth's magnetic pole (80.7 N, 72.7 W) upright */
export const MAGNETIC = new THREE.Quaternion().setFromUnitVectors(onGlobe(80.7, -72.7), new THREE.Vector3(0, 1, 0));

/**
 * A place on a line of the field: `L` is how far out a bar magnet's line would cross the plane of the equator, `phi` its direction
 * (0 towards the Sun, pi away from it), `lat` the magnetic latitude along it. `k` is how hard the wind has pushed, `pull` how far
 * the tail is drawn out besides, `pinch` how close the two halves of the tail have come at the break.
 */
export function fieldPoint(L: number, phi: number, lat: number, k: number, pull: number, pinch: number, out: THREE.Vector3): THREE.Vector3 {
  const r = L * Math.cos(lat) ** 2;
  let x = -Math.cos(phi) * r * Math.cos(lat);
  let z = Math.sin(phi) * r * Math.cos(lat);
  let y = r * Math.sin(lat);
  const w = smooth(2.6, 10, Math.hypot(x, y, z)) * k;
  if (x < 0) {
    x *= 1 - 0.34 * w * clamp(-x / 6, 0, 1);
  } else {
    const away = clamp(x / 6, 0, 1);
    x *= 1 + w * away * (0.9 + 0.085 * x + pull * (0.5 + 0.05 * x));
    y *= 1 + w * away * 0.35;
    y *= 1 - pinch * 0.93 * Math.exp(-(((x - BREAK) / 7) ** 2));
  }
  z *= 1 + 0.1 * w;
  return out.set(x, y, z);
}

export function makeShield(ctx: FilmCtx, T: ShieldTimes): FilmSet {
  const low = ctx.quality.name === 'low';
  const scene = new THREE.Scene();
  const globe = makeGlobe(ctx, { sun: new THREE.Vector3(-1, 0.12, 0.25) });
  globe.object.quaternion.copy(MAGNETIC);
  scene.add(globe.object, stars({ radius: 900, faint: low ? 1000 : 2600, bright: 0.5 }));

  // the outer core, seen through the Earth: 0.546 of its radius
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.546, 48, 32),
    new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, show: { value: 0 } },
      vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vE; void main(){ vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vE = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float time; uniform float show; varying vec3 vP; varying vec3 vN; varying vec3 vE; ${NOISE}
        void main(){ float mu = max(0.0, dot(normalize(vN), normalize(vE)));
          // columns of flow that run along the axis and turn
          float a = atan(vP.z, vP.x); float f = fbm(vec3(cos(a) * 2.2 + time * 0.12, vP.y * 1.6, sin(a) * 2.2 - time * 0.1) * 1.8 + fbm(vP * 6.0 + time * 0.2));
          vec3 c = mix(vec3(0.75, 0.12, 0.02), vec3(1.6, 0.75, 0.2), smoothstep(0.3, 0.75, f));
          gl_FragColor = vec4(c * (0.35 + 0.65 * mu) * show, show * 0.92); }`,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  core.renderOrder = 5;
  scene.add(core);

  /* ---- the lines ---- */
  const shells = low ? [2.4, 4.2, 7, 10.5, 14] : [2, 3, 4.4, 6.4, 9, 12, 15];
  const planes = low ? 10 : 14;
  const POINTS = low ? 44 : 64;
  const lines = new Wires(shells.length * planes, POINTS, 3.4);
  lines.material.uniforms.run.value.set(2, 0.16, 0.0, 0);
  // the piece of the tail that is thrown off: rings of field that fly away from the Sun
  const rings = new Wires(low ? 8 : 14, 40, 2.6);
  scene.add(lines.mesh, rings.mesh);
  const cool = new THREE.Color(0.22, 0.6, 1.15);
  const hot = new THREE.Color(1.3, 0.75, 0.3);
  const paint = new THREE.Color();

  const flash = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 30),
    new THREE.ShaderMaterial({
      uniforms: { k: { value: 0 } },
      vertexShader: 'varying vec2 q; void main(){ q = (uv - 0.5) * 2.0; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); gl_Position = projectionMatrix * (c + vec4(position.xy, 0.0, 0.0)); }',
      fragmentShader: 'uniform float k; varying vec2 q; void main(){ float r = length(q * vec2(0.8, 1.6)); float x = exp(-min(abs(q.y - q.x * 0.32), abs(q.y + q.x * 0.32)) * 26.0) * exp(-r * 4.0); gl_FragColor = vec4(vec3(1.0, 0.86, 0.6) * (exp(-r * 9.0) * 2.2 + x * 0.9) * k, 1.0); }',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  flash.position.set(BREAK, 0, 0);
  flash.frustumCulled = false;
  scene.add(flash);

  /* ---- the wind, which flows round the field ---- */
  const wind = dust({
    count: low ? 3000 : 9000,
    seed: 5,
    uniforms: { on: { value: 0 }, calm: { value: ctx.reducedMotion ? 0.35 : 1 } },
    head: 'uniform float on; uniform float calm;',
    move: `float x = -70.0 + mod(r.x * 150.0 + time * calm * (9.0 + 3.0 * r2.x), 150.0);
      // more than half of it is in the slice through the poles, where its way round the field shows best from the side
      float slice = step(r2.z, 0.6); float a = mix(r.y * 6.28318, (r.y - 0.5) * 0.6 + 3.14159 * step(0.5, r2.w), slice), b = mix(sqrt(r.z), r.z, slice) * 34.0;
      // the edge of the field: about 10 radii out on the day side, opening into the tail
      float m = 25.0 * sqrt(clamp((x + 10.8) / 40.0, 0.0, 1.0)) * smoothstep(-13.0, -4.0, x);
      float q = sqrt(b * b + m * m * 1.02);
      p = vec3(x + 1.5 * smoothstep(9.0, 0.0, b) * exp(-pow(abs((x + 14.0) / 5.0), 2.0)), cos(a) * q, sin(a) * q);
      s = 0.34; float edge = smoothstep(-70.0, -52.0, x) * (1.0 - smoothstep(50.0, 80.0, x));
      c = mix(vec3(1.0, 0.6, 0.3), vec3(0.5, 0.75, 1.2), step(0.5, r.w)) * edge * 1.7 * on;`,
    least: 3,
    most: 14,
  });
  scene.add(wind);

  /* ---- the electrons that run down the lines, and the ring they light ---- */
  const N = low ? 700 : 1800;
  const r = rng(8);
  const runners = Array.from({ length: N }, () => ({ phi: Math.PI + (r() - 0.5) * 2.4 * Math.sqrt(r()), L: 6.4 + r() * 1.3, at: r(), speed: 0.75 + r() * 0.5, side: r() < 0.5 ? 1 : -1, size: 0.6 + r() }));
  const eg = new THREE.BufferGeometry();
  const ep = new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const ec = new THREE.BufferAttribute(new Float32Array(N), 1).setUsage(THREE.DynamicDrawUsage);
  eg.setAttribute('position', ep);
  eg.setAttribute('lit', ec);
  const electrons = sized(
    new THREE.Points(
      eg,
      new THREE.ShaderMaterial({
        uniforms: { px: { value: 900 } },
        vertexShader: 'attribute float lit; uniform float px; varying float vL; void main(){ vec4 q = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * q; float w = 0.07 * px * projectionMatrix[1][1] * 0.5 / max(0.01, -q.z); float least = 2.2 * px / 1000.0; gl_PointSize = min(max(w, least), 14.0 * px / 1000.0); vL = lit; }',
        fragmentShader: 'varying float vL; void main(){ float d = 1.0 - smoothstep(0.0, 0.5, length(gl_PointCoord - 0.5)); gl_FragColor = vec4(vec3(0.55, 0.95, 1.5) * d * vL, 1.0); }',
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    ),
  );
  scene.add(electrons);

  // the rings round the magnetic poles: brighter and further from the pole on the night side
  const oval = (s: number): THREE.Mesh => {
    const n = 180;
    const pos: number[] = [];
    const q: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU;
      const night = 0.5 - 0.5 * Math.cos(a);
      const mid = mix(13.5, 90 - RING, night);
      const wide = mix(1.4, 4.2, night);
      for (let j = 0; j <= 6; j++) {
        const colat = ((mid + (j / 6 - 0.5) * 2 * wide) * Math.PI) / 180;
        pos.push(-Math.cos(a) * Math.sin(colat) * 1.022, s * Math.cos(colat) * 1.022, Math.sin(a) * Math.sin(colat) * 1.022);
        q.push(j / 6, i / n, 0.25 + 0.75 * night);
        if (i < n && j < 6) {
          const k = i * 7 + j;
          idx.push(k, k + 1, k + 7, k + 1, k + 8, k + 7);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('q', new THREE.Float32BufferAttribute(q, 3));
    g.setIndex(idx);
    return new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: ringU,
        vertexShader: 'attribute vec3 q; varying vec3 vQ; void main(){ vQ = q; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float time; uniform float k; varying vec3 vQ; ${NOISE} void main(){ float e = 1.0 - abs(vQ.x * 2.0 - 1.0); float f = 0.45 + 0.9 * n1(vQ.y * 60.0 + time * 0.7) * n1(vQ.y * 170.0 - time * 1.4); gl_FragColor = vec4(vec3(0.16, 1.0, 0.42) * smoothstep(0.0, 0.8, e) * f * vQ.z * k * 1.7, 1.0); }`,
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
  };
  const ringU = { time: { value: 0 }, k: { value: 0 } };
  scene.add(oval(1), oval(-1));

  /* ---- a few words ---- */
  const label = (text: string, w: number, x: number, y: number, z: number, colour = '#ffffff'): Words => {
    const l = words([{ text, size: 84, font: 'body', weight: 700, colour }], w, { turn: true, px: 900, glow: 1.1 });
    l.mesh.position.set(x, y, z);
    scene.add(l.mesh);
    return l;
  };
  const tags = {
    core: label('Outer core: moving liquid iron', 1.9, -0.2, -1.28, 0.4, '#ffd9a8'),
    sun: label('To the Sun', 15, -20, 10, 0, '#ffd9a0'),
    wind: label('Solar wind', 15.5, -19, -12.5, 0, '#ffd9a0'),
    day: label('Day side', 13, -7.5, 13.5, 0),
    night: label('Night side', 15.5, 18, 14.5, 0),
    snap: label('Magnetic reconnection', 23, BREAK - 2, -10.5, 0, '#ffe7bd'),
  };

  const glow = new THREE.Color();
  const p = new THREE.Vector3();
  return {
    scene,
    near: 0.02,
    far: 1200,
    glow,
    warm: T.snap + 1.4,
    act(t) {
      const out = ramp(T.lines, T.lines + 3.2, t);
      const k = ease(ramp(T.squeeze[0], T.squeeze[1], t));
      const load = ease(ramp(T.load[0], T.load[1], t));
      const after = t - T.snap;
      // the tail springs back within a second and a half, and shakes a little
      const back = after > 0 ? 1 - Math.exp(-after * 2.4) : 0;
      const pull = load * 1.1 * (1 - back * 1.25);
      const pinch = smooth(T.snap - 2.2, T.snap, t) * (1 - ease(ramp(0, 0.8, after)));
      let n = 0;
      for (const L of shells)
        for (let j = 0; j < planes; j++, n++) {
          const phi = ((j + 0.5) / planes) * TAU;
          const night = 0.5 - 0.5 * Math.cos(phi);
          const tail = L > 8.5 && night > 0.7;
          const edge = Math.acos(Math.sqrt(1 / L));
          // outer lines come out last
          const grown = clamp(out * 1.5 - (L / 15) * 0.5, 0, 1);
          paint.copy(cool).lerp(hot, tail ? load * (after > 0 ? Math.exp(-after * 0.7) : 1) * 0.85 : 0);
          const cut = tail && after > 0 && after < 0.55 ? 0.35 + after : 1;
          const strength = (0.2 + 0.22 * (1 - L / 16)) * (tail ? 1 + load * 0.9 : 1) * cut;
          lines.set(n, (u, o) => void fieldPoint(L, phi, (u * 2 - 1) * edge * 0.999, k, pull, tail ? pinch : 0, o), paint, (u) => strength * smooth(0, 0.06, Math.min(u, 1 - u) + 0.02) * (grown >= 1 ? 1 : smooth(0.5 - Math.min(u, 1 - u), 0.5 - Math.min(u, 1 - u) + 0.12, grown * 0.62)));
        }
      const thrown = after > 0 && after < 7;
      rings.mesh.visible = thrown;
      if (thrown)
        for (let i = 0; i < rings.lines; i++) {
          const size = 1 + (i % 4) * 0.75;
          const z = (Math.floor(i / 4) - 1.2) * 4.2;
          const cx = BREAK + 7 + after * (7 + after * 2.4) + (i % 4) * 0.2;
          const f = Math.exp(-after * 0.42) * smooth(0, 0.25, after);
          rings.set(i, (u, o) => void o.set(cx + Math.cos(u * TAU) * size * (2.3 + after * 0.5), Math.sin(u * TAU) * size * (0.75 + after * 0.12), z), hot, () => f * 0.5);
        }
      (flash.material as THREE.ShaderMaterial).uniforms.k.value = (ctx.reducedMotion ? 0.35 : 1) * swell(-0.25, 0.08, 0.2, 2.4, after);
      flash.visible = after > -0.3 && after < 2.6;
      lines.material.uniforms.time.value = t;
      const wu = (wind.material as THREE.ShaderMaterial).uniforms;
      wu.time.value = t;
      wu.on.value = smooth(T.wind, T.wind + 2.5, t) * mix(1, 0.35, smooth(T.snap + 1, T.snap + 4, t));
      const cu = (core.material as THREE.ShaderMaterial).uniforms;
      cu.time.value = t;
      cu.show.value = swell(T.core[0], T.core[0] + 1, T.core[1] - 1, T.core[1], t);
      core.visible = cu.show.value > 0.003;

      // the electrons: from the break down to the ring, faster as they fall
      const go = after - 0.35;
      electrons.visible = go > 0;
      if (go > 0) {
        const top = Math.acos(Math.sqrt(1 / 6.55));
        runners.forEach((e, i) => {
          const u = (go * 0.42 * e.speed + e.at * 1.6 - 1.6 * Math.max(0, 1 - go * 0.6)) % 1.6;
          const on = u > 0 && u < 1 ? smooth(0, 0.12, u) * (1 - smooth(0.96, 1, u)) : 0;
          fieldPoint(e.L, e.phi, e.side * top * Math.min(1, Math.max(0, u)) ** 0.8, k, pull * 0.4, 0, p);
          ep.setXYZ(i, p.x, p.y, p.z);
          ec.setX(i, on * e.size * 0.9);
        });
        ep.needsUpdate = ec.needsUpdate = true;
      }
      ringU.time.value = ctx.reducedMotion ? 0 : t;
      ringU.k.value = smooth(1.6, 4.5, after);

      tags.core.show(swell(T.core[0] + 0.6, T.core[0] + 1.4, T.core[1] - 1.4, T.core[1] - 0.6, t));
      tags.sun.show(swell(T.wind + 0.5, T.wind + 1.5, T.load[0], T.load[0] + 1, t));
      tags.wind.show(swell(T.wind + 0.8, T.wind + 1.8, T.squeeze[0] + 1, T.squeeze[0] + 2, t));
      tags.day.show(swell(T.squeeze[0] + 1.5, T.squeeze[0] + 2.3, T.load[0] - 1, T.load[0], t));
      tags.night.show(swell(T.squeeze[0] + 4, T.squeeze[0] + 5, T.load[0] + 1, T.load[0] + 2, t));
      tags.snap.show(swell(T.snap + 0.6, T.snap + 1.4, T.end - 12, T.end - 11, t));
      glow.setRGB(0.25, 0.42, 0.7).multiplyScalar(0.45 + 0.4 * swell(0, 0.2, 0.4, 2, after));
    },
    dispose: () => globe.dispose(),
  };
}
