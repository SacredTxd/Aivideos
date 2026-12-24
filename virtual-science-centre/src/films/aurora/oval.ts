// The Earth from space at night, with the ring of the aurora round the magnetic pole, and the names of the places that lie
// under it. The unit is the Earth's radius. The ring is drawn about three times as high as it is, so that it can be seen.
import * as THREE from 'three';
import type { FilmCtx } from '../types';
import { swell, type FilmSet } from '../kit/cutting';
import { makeGlobe, onGlobe } from '../kit/globe';
import { NOISE } from '../kit/glsl';
import { stars } from '../kit/points';
import { words, type Words } from '../kit/words';
import { makeCurtain } from './curtain';

/** the magnetic poles: where the axis of the bar magnet that fits the Earth's field best comes out (epoch 2025) */
export const NORTH = { lat: 80.7, lon: -72.7 } as const;
export const SOUTH = { lat: -80.7, lon: 107.3 } as const;

const PLACE = /* glsl */ `
uniform vec3 pole; uniform vec3 night; uniform float storm;
vec3 place(float s, float h, float off){
  float a = s * 6.28318; float t = time;
  vec3 e1 = normalize(night - pole * dot(night, pole)); vec3 e2 = cross(pole, e1);
  // about 13 degrees from the magnetic pole by day and 23 by night; a great storm pushes it much further out
  float n = 0.5 + 0.5 * cos(a);
  float c = mix(13.5, 23.0, n) + storm * mix(3.0, 13.0, n) + off * (0.5 + n) + 0.5 * sin(a * 7.0 + t * 0.12) + 0.3 * sin(a * 19.0 - t * 0.3);
  c *= 0.0174533;
  vec3 d = pole * cos(c) + (e1 * cos(a + 0.012 * sin(a * 37.0 + t * 0.4)) + e2 * sin(a)) * sin(c);
  return d * (1.0 + h * 0.00047);
}`;

export interface OvalTimes {
  from: number;
  /** the names of places in the north come up */
  names: [number, number];
  /** the cut to the south, and back to the north for the great storm */
  south: number;
  storm: number;
  to: number;
}

/** the way to the Sun from the middle of the Earth when it is midnight at a longitude, at the time of the equinox */
const sunFor = (midnight: number): THREE.Vector3 => onGlobe(0, midnight + 180).normalize();
const NORTH_NIGHT = sunFor(-62);
const SOUTH_NIGHT = sunFor(152);

export function makeOval(ctx: FilmCtx, T: OvalTimes): FilmSet {
  const low = ctx.quality.name === 'low';
  const scene = new THREE.Scene();
  const globe = makeGlobe(ctx, { sun: NORTH_NIGHT });
  globe.u.night.value = 2.6;
  scene.add(globe.object, stars({ radius: 500, faint: low ? 1200 : 3000, bright: 0.8 }));
  const night = { value: new THREE.Vector3() };
  const storm = { value: 0 };
  // the ring as it lies on the air: arcs side by side, broad and patchy, wider on the night side
  const glow3 = { time: { value: 0 }, bright: { value: 1 }, night, storm };
  const band = (p: { lat: number; lon: number }): THREE.Mesh => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(1.018, low ? 96 : 160, 40, 0, Math.PI * 2, 0, 0.85),
      new THREE.ShaderMaterial({
        uniforms: { ...glow3, pole: { value: onGlobe(p.lat, p.lon).normalize() } },
        vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `uniform float time; uniform float bright; uniform float storm; uniform vec3 night; uniform vec3 pole; varying vec3 vP; ${NOISE}
          void main(){
            vec3 d = normalize(vP); float c = acos(clamp(dot(d, pole), -1.0, 1.0)) * 57.29578;
            vec3 e1 = normalize(night - pole * dot(night, pole)), e2 = cross(pole, e1); vec2 q = vec2(dot(d, e1), dot(d, e2)) / max(0.001, length(vec2(dot(d, e1), dot(d, e2))));
            float n = 0.5 + 0.5 * q.x;
            float mid = mix(13.5, 23.0, n) + storm * mix(3.0, 13.0, n), wide = mix(1.6, 4.4, n) * (1.0 + 0.9 * storm);
            float bend = (fbm(vec3(q * 3.0, time * 0.03)) - 0.5) * 3.4 + (fbm(vec3(q * 11.0, time * 0.05 + 4.0)) - 0.5) * 1.6;
            float x = (c - mid - bend) / wide;
            float soft = exp(-x * x * 1.6);
            // bright arcs in it, sharper on the side away from the pole
            float arcs = 0.0; for (int i = 0; i < 4; i++) { float f = float(i); float at = -0.75 + f * 0.5 + 0.5 * (fbm(vec3(q * (2.5 + f), f * 7.0 + time * 0.04)) - 0.5); float y = (x - at) * (x > at ? 16.0 : 7.0); arcs += exp(-y * y) * smoothstep(0.32, 0.72, fbm(vec3(q * 4.5, f * 3.0 + time * 0.06))); }
            float fine = 0.65 + 0.7 * fbm(vec3(q * 42.0, c * 0.7 + time * 0.12));
            float k = (soft * 0.2 + arcs * 0.85 * soft) * fine * (0.22 + 0.9 * n) * bright;
            vec3 col = mix(vec3(0.07, 0.92, 0.3), vec3(0.85, 0.08, 0.16), clamp(storm * smoothstep(0.1, 1.2, x + 0.2) * 0.9, 0.0, 1.0));
            gl_FragColor = vec4(col * k * 1.35, 1.0);
          }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), onGlobe(p.lat, p.lon).normalize());
    m.renderOrder = -6;
    return m;
  };
  const north2 = band(NORTH);
  const south2 = band(SOUTH);
  scene.add(north2, south2);
  const ring = (p: { lat: number; lon: number }) => makeCurtain({ place: PLACE, along: low ? 320 : 720, up: 7, sheets: low ? 3 : 5, thick: 2.6, rays: 90, high: 330, uniforms: { pole: { value: onGlobe(p.lat, p.lon).normalize() }, night, storm } });
  const north = ring(NORTH);
  const south = ring(SOUTH);
  scene.add(north.mesh, south.mesh);

  const tag = (text: string | string[], lat: number, lon: number, w: number, dx = 0, dy = 0.055): { l: Words; dot: THREE.Mesh } => {
    const rows = typeof text === 'string' ? [text] : text;
    const l = words(rows.map((r) => ({ text: r, size: 88, font: 'body' as const, weight: 700 })), w, { turn: true, px: Math.max(360, ...rows.map((r) => r.length * 52)), depthTest: false, glow: 1.05 });
    const at = onGlobe(lat, lon, 1.012);
    l.mesh.position.copy(at).multiplyScalar(1.03).add(new THREE.Vector3(dx, dy, 0));
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.5), transparent: true, depthTest: false }));
    dot.position.copy(at);
    dot.renderOrder = 19;
    scene.add(l.mesh, dot);
    return { l, dot };
  };
  const northern = [tag('Alaska', 65, -152, 0.22, -0.02), tag('Northern Canada', 62, -108, 0.44, -0.02), tag('Iceland', 65, -19, 0.23), tag(['Norway, Sweden', 'and Finland'], 68.6, 22, 0.42, 0.02, 0.1)];
  const southern = [tag('Antarctica', -80, 60, 0.28), tag('Tasmania', -42, 146.6, 0.25), tag('New Zealand', -43.5, 171, 0.33)];
  const glow = new THREE.Color(0.12, 0.4, 0.24);
  return {
    scene,
    near: 0.05,
    far: 900,
    glow,
    warm: T.from + 2,
    act(t) {
      const down = t >= T.south && t < T.storm;
      const to = down ? SOUTH_NIGHT : NORTH_NIGHT;
      globe.sun.copy(to);
      night.value.copy(to).negate();
      storm.value = t >= T.storm ? swell(T.storm + 1, T.storm + 6, T.to + 9, T.to + 10, t) : 0;
      for (const c of [north, south]) {
        c.u.time.value = ctx.reducedMotion ? t * 0.3 : t;
        c.u.bright.value = 0.3 + storm.value * 0.3;
        c.u.ray.value = 0.75;
        c.u.edge.value = 0.25;
        c.u.red.value = 0.35 + storm.value * 1.1;
        // (a ring has no ends)
        c.u.from.value = -1;
        c.u.to.value = 2;
      }
      glow3.time.value = ctx.reducedMotion ? t * 0.3 : t;
      glow3.bright.value = 1 + storm.value * 0.35;
      north.mesh.visible = north2.visible = !down;
      south.mesh.visible = south2.visible = down;
      northern.forEach(({ l, dot }, i) => {
        const k = down || t >= T.storm ? 0 : swell(T.names[0] + i * 1.35, T.names[0] + i * 1.35 + 0.6, T.names[1] - 0.6, T.names[1], t);
        l.show(k);
        dot.visible = k > 0.01;
        (dot.material as THREE.MeshBasicMaterial).opacity = k;
      });
      southern.forEach(({ l, dot }, i) => {
        const k = down ? swell(T.south + 3.6 + i * 1.3, T.south + 4.2 + i * 1.3, T.storm - 1, T.storm - 0.4, t) : 0;
        l.show(k);
        dot.visible = k > 0.01;
        (dot.material as THREE.MeshBasicMaterial).opacity = k;
      });
    },
    dispose: () => globe.dispose(),
  };
}
