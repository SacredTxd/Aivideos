// How we know: a cliff of layered rock with the thin clay layer in it, what lies in that clay, the buried crater on today's
// globe, and the lava fields of India.
import * as THREE from 'three';
import { rng, smooth, TAU } from '../../core/math';
import { makeNoise } from '../../world/campus/base/kit';
import type { FilmCtx } from '../types';
import { swell, type FilmSet } from '../kit/cutting';
import { makeGlobe, onGlobe } from '../kit/globe';
import { NOISE } from '../kit/glsl';
import { dust, stars } from '../kit/points';
import { words } from '../kit/words';
import { Wires } from '../kit/wires';
import { fuse, tube } from './beast';
import { makeHeaven, MOODS, type Mood } from './sky';
import { toSun } from './stages';

const noise = makeNoise(1980);

/* ------------------------------------------------------------- the cliff -------------------------------------------------- */
export interface CliffTimes {
  from: number;
  /** the name of the layer */
  layer: [number, number];
  bones: [number, number];
  above: [number, number];
  /** the graph of iridium */
  iridium: [number, number];
  to: number;
}
/** the height of the layer above the foot of the cliff, and its thickness: 3 centimetres */
export const LAYER = 1.62;
export const CLAY = 0.03;
const DAY: Mood = { ...MOODS.morning, az: 150, el: 44, sun: [3.9, 3.5, 2.9], zenith: [0.08, 0.24, 0.62], horizon: [0.62, 0.74, 0.86], halo: [0.4, 0.35, 0.25], fog: [0.6, 0.68, 0.74], thick: 0.0012, cover: 0.3, cloud: [1.3, 1.27, 1.2], shade: [0.55, 0.6, 0.7] };

/** the clay layer waves a little */
const layerAt = (x: number): number => LAYER + 0.035 * Math.sin(x * 0.9) + 0.005 * Math.sin(x * 8);

/** how far the face of the rock stands out at a place */
function face(x: number, y: number): number {
  // a gentle slope with ribs and gullies, and ledges where the harder beds are
  const gully = 1 - Math.abs(noise(x * 0.32 + 4, y * 0.05 + 2, 3) * 2 - 1);
  const near = Math.exp(-((x / 2.2) ** 2));
  return -y * 0.42 - gully * 1.3 * smooth(0.6, 5, Math.abs(x)) + (noise(x * 1.7, y * 2.6, 4) - 0.5) * 0.34 * (1 - near * 0.7) + 0.09 * Math.sin(y * 5.1 + noise(x * 0.2, 3, 2) * 2) * (1 - near) + near * y * 0.32;
}

export function makeCliff(ctx: FilmCtx, at: CliffTimes): FilmSet {
  const low = ctx.quality.name === 'low';
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(new THREE.Color(...DAY.fog), DAY.thick);
  const heaven = makeHeaven();
  const way = toSun(DAY, new THREE.Vector3());
  // the cliff faces the audience, who look north; the Sun stands behind their right shoulder
  const g = new THREE.PlaneGeometry(1, 1, low ? 160 : 330, low ? 80 : 150);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2;
    const v = p.getY(i) + 0.5;
    // finer in the middle, where the camera goes close
    const x = Math.sign(u) * Math.abs(u) ** 2.4 * 60;
    const y = v < 0.5 ? LAYER + (v - 0.5) * 2 * (LAYER + 0.6) * Math.abs((v - 0.5) * 2) ** 0.5 : LAYER + ((v - 0.5) * 2) ** 1.7 * 11;
    p.setXYZ(i, x, y, face(x, y));
  }
  g.computeVertexNormals();
  const u = { lift: { value: 0 }, metal: { value: 0 }, time: { value: 0 } };
  const stone = new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0 });
  stone.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vP; uniform float lift, metal, time;\n${NOISE}\nfloat bed(float y){ return y - ${LAYER.toFixed(3)} - 0.035 * sin(vP.x * 0.9) - 0.005 * sin(vP.x * 8.0) + (n3(vP * 60.0) - 0.5) * 0.006; }`)
      .replace(
        '#include <color_fragment>',
        `{ float b = bed(vP.y); float d_ = length(vP - cameraPosition); vec3 q = vP * vec3(1.0, 1.0, 1.0);
          float a = fbm(q * vec3(0.7, 3.5, 0.7)), c = fbm(q * 5.0), e = n3(q * 42.0), f = n3(q * 170.0);
          // below: grey and olive mudstone with darker beds; above: yellow-brown silt with thin seams of coal
          vec3 under = mix(vec3(0.27, 0.25, 0.21), vec3(0.4, 0.37, 0.31), a); under = mix(under, vec3(0.2, 0.17, 0.16), smoothstep(0.55, 0.75, n3(vec3(3.0, vP.y * 3.1, 1.0))) * 0.7);
          vec3 over = mix(vec3(0.42, 0.33, 0.2), vec3(0.56, 0.46, 0.3), a); over = mix(over, vec3(0.09, 0.08, 0.075), smoothstep(0.66, 0.72, n3(vec3(9.0, vP.y * 2.3, 1.0))) * 0.8);
          over = mix(vec3(0.075, 0.065, 0.06), over, smoothstep(0.02, 0.09, b - ${(CLAY / 2).toFixed(3)} + (c - 0.5) * 0.03));
          vec3 k = b > 0.0 ? over : under;
          float w = ${(CLAY / 2).toFixed(4)}; float in_ = smoothstep(w, w * 0.8, abs(b));
          vec3 clay = mix(vec3(0.55, 0.36, 0.25), vec3(0.72, 0.54, 0.41), a * 0.5 + e * 0.4) * (0.82 + 0.3 * f);
          k = mix(k, clay, in_);
          k *= 0.66 + 0.45 * c + 0.18 * e;
          float crack = smoothstep(0.035, 0.0, abs(n3(q * vec3(11.0, 26.0, 11.0) + c * 3.0) - 0.5)) * smoothstep(0.45, 0.65, a) * (1.0 - in_ * 0.8); k *= 1.0 - 0.35 * crack; k *= 0.8;
          diffuseColor.rgb = k; }`,
      )
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 q = vP * 9.0; float o = fbm(q); vec3 g_ = vec3(fbm(q + vec3(0.12, 0.0, 0.0)) - o, fbm(q + vec3(0.0, 0.12, 0.0)) - o, fbm(q + vec3(0.0, 0.0, 0.12)) - o); normal = normalize(normal - 3.4 * (viewMatrix * vec4(g_, 0.0)).xyz); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float b = bed(vP.y); float w = ${(CLAY / 2).toFixed(4)}; float in_ = smoothstep(w * 1.15, w * 0.7, abs(b)); totalEmissiveRadiance += vec3(1.0, 0.62, 0.3) * lift * (in_ * 0.7 + 0.12 * exp(-abs(b) * 30.0));
          // iridium: a trace of a silvery metal, shown as sparks (far more than there are)
          vec3 q = floor(vP * 260.0); float r = h3(q); float tw = 0.5 + 0.5 * sin(time * 2.0 + r * 90.0); totalEmissiveRadiance += vec3(1.3, 1.6, 2.0) * metal * in_ * step(0.965, r) * tw * 2.4; }`);
  };
  const cliff = new THREE.Mesh(g, stone);
  cliff.receiveShadow = cliff.castShadow = true;
  // the foot: sand and fallen crumbs
  const foot = new THREE.Mesh(new THREE.PlaneGeometry(160, 60, 80, 40).rotateX(-Math.PI / 2).translate(0, 0, 28), new THREE.MeshStandardMaterial({ color: 0x8d7a5e, roughness: 1 }));
  const fp = foot.geometry.attributes.position;
  for (let i = 0; i < fp.count; i++) fp.setY(i, (noise(fp.getX(i) * 0.3, fp.getZ(i) * 0.3, 3) - 0.5) * 0.5 - 0.1 - 0.03 * Math.max(0, fp.getZ(i) - 5));
  foot.geometry.computeVertexNormals();
  foot.receiveShadow = true;
  // hills of the same beds on both sides, far away
  const hills = new THREE.Mesh(
    (() => {
      const h = new THREE.PlaneGeometry(1400, 1, 260, 14);
      const q = h.attributes.position;
      const col = new Float32Array(q.count * 3);
      for (let i = 0; i < q.count; i++) {
        const x = q.getX(i);
        const v = q.getY(i) + 0.5;
        const top = 26 + 46 * noise(x * 0.011 + 4, 7, 4) + (Math.abs(x) < 90 ? 0 : 8);
        q.setXYZ(i, x, v * top, -260 + Math.abs(x) * 0.24 - v * 30 + 30 * noise(x * 0.03, v * 2, 3));
        const band = 0.5 + 0.5 * Math.sin(v * top * 0.55);
        new THREE.Color(0.42 + band * 0.12, 0.36 + band * 0.08, 0.28 + band * 0.04).toArray(col, i * 3);
      }
      h.setAttribute('color', new THREE.BufferAttribute(col, 3));
      h.computeVertexNormals();
      return h;
    })(),
    new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  );
  const sun = new THREE.DirectionalLight(new THREE.Color(...DAY.sun), 1.15);
  sun.position.copy(way).multiplyScalar(60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -5, near: 1, far: 140 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(heaven.mesh, cliff, foot, hills, sun, new THREE.HemisphereLight(new THREE.Color(...DAY.up), new THREE.Color(0.3, 0.24, 0.17), 1.7));

  /* bones in the lower beds: a thigh bone, ribs, some vertebrae and a tooth */
  const bone = new THREE.MeshStandardMaterial({ color: 0xcbb48c, roughness: 0.7 });
  const out = (x: number, y: number, k = 0.0): number => face(x, y) + k;
  const bones = new THREE.Mesh(
    fuse([
      tube([[-1.5, 0.74, 0, 0.12, 0.11], [-1.42, 0.735, 0, 0.13, 0.12], [-1.25, 0.72, 0, 0.075, 0.07], [-0.9, 0.7, 0, 0.066, 0.06], [-0.5, 0.67, 0, 0.075, 0.066], [-0.34, 0.66, 0, 0.12, 0.1], [-0.24, 0.65, 0, 0.1, 0.09]].map(([x, y, , w, h]) => [x, y, out(x, y, -0.045), w, h]), 40, 14),
      ...[0, 1, 2, 3, 4].map((i) => {
        const x = 0.34 + i * 0.17;
        return tube([[x, 1.02 - i * 0.02, 0.014, 0.014], [x + 0.05, 0.84, 0.021, 0.021], [x + 0.04, 0.6, 0.02, 0.02], [x - 0.04, 0.44 + i * 0.03, 0.012, 0.012]].map(([a, b, w, h]) => [a, b, out(a, b, 0.0), w, h]), 18, 8);
      }),
      ...[0, 1, 2, 3, 4, 5].map((i) => {
        const x = 0.22 + i * 0.155;
        const y = 1.11 - i * 0.012;
        const z = out(x, y, -0.025);
        return fuse([new THREE.CylinderGeometry(0.055, 0.055, 0.105, 14).rotateZ(Math.PI / 2).translate(x, y, z), new THREE.BoxGeometry(0.05, 0.13, 0.05).translate(x, y + 0.09, out(x, y + 0.09, 0.004))]);
      }),
      tube([[-0.02, 0.36, 0.034, 0.03], [0.0, 0.28, 0.03, 0.026], [0.035, 0.2, 0.004, 0.004]].map(([a, b, w, h]) => [a, b, out(a, b, 0.012), w, h]), 12, 10),
    ]),
    bone,
  );
  bones.castShadow = bones.receiveShadow = true;
  // a hammer leans against the rock, to show the size: 33 cm
  const hz = out(0.72, 1.5, 0.0);
  const hammer = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa2a8, roughness: 0.35, metalness: 0.75 });
  const grip = new THREE.MeshStandardMaterial({ color: 0x23508a, roughness: 0.7 });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material): void => {
    const o = new THREE.Mesh(geo, m);
    o.castShadow = true;
    hammer.add(o);
  };
  add(new THREE.CylinderGeometry(0.009, 0.009, 0.2, 10).translate(0, 0.2, 0), steel);
  add(new THREE.CapsuleGeometry(0.0155, 0.13, 4, 12).translate(0, 0.075, 0), grip);
  add(new THREE.BoxGeometry(0.05, 0.026, 0.026).translate(0.04, 0.305, 0), steel);
  add(new THREE.ConeGeometry(0.014, 0.1, 4).rotateZ(Math.PI / 2).translate(-0.062, 0.305, 0), steel);
  add(new THREE.BoxGeometry(0.03, 0.03, 0.028).translate(0, 0.305, 0), steel);
  hammer.position.set(0.62, 1.5, hz + 0.075);
  hammer.rotation.set(-0.3, 0, -0.16);
  scene.add(bones, hammer);

  /* names, and the graph: how much iridium there is, layer by layer */
  const tag = (text: string, w: number, px: number, x: number, y: number, z: number, more?: string): ReturnType<typeof words> => {
    const t = words([{ text, size: 96 }, ...(more ? [{ text: more, size: 74, font: 'body' as const }] : [])], w, { px, glow: 1.15, plate: true, depthTest: false });
    t.mesh.position.set(x, y, z);
    scene.add(t.mesh);
    return t;
  };
  const name = tag('66 million years old', 1.12, 1080, -0.95, LAYER + 0.21, out(-0.9, LAYER, 0.32));
  const below = tag('Bones of the great dinosaurs', 1.25, 1480, -0.82, 1.2, out(-0.8, 1.2, 0.3));
  const gone = tag('None above', 0.8, 660, -0.2, LAYER + 0.72, out(-0.2, 2.3, 0.4));
  const graph = new Wires(3, 180, 5);
  const metalName = tag('Iridium', 0.12, 470, 0.115, LAYER + 0.062, 0);
  const G = 0.3;
  const gz = out(0.04, LAYER, 0.055);
  metalName.mesh.position.z = gz + 0.004;
  scene.add(graph.mesh);
  const white = new THREE.Color(1, 1, 1);
  const blue = new THREE.Color(0.55, 0.85, 1);
  return {
    scene,
    near: 0.05,
    far: 12000,
    glow: new THREE.Color(0.42, 0.42, 0.4),
    warm: (at.iridium[0] + at.iridium[1]) / 2,
    act(t) {
      heaven.set(DAY, way, t);
      u.time.value = t;
      u.lift.value = 0.85 * swell(at.layer[0], at.layer[0] + 0.8, at.layer[1] - 1, at.layer[1], t);
      const k = swell(at.iridium[0], at.iridium[0] + 0.8, at.to + 1, at.to + 2, t);
      u.metal.value = k;
      name.show(swell(at.layer[0] + 0.3, at.layer[0] + 1, at.bones[0] + 0.4, at.bones[0] + 1, t));
      below.show(swell(at.bones[0], at.bones[0] + 0.7, at.bones[1], at.bones[1] + 0.6, t));
      gone.show(swell(at.above[0], at.above[0] + 0.5, at.above[1], at.above[1] + 0.6, t));
      graph.mesh.visible = k > 0.01;
      if (graph.mesh.visible) {
        const d = smooth(at.iridium[0] + 0.6, at.iridium[0] + 3, t);
        const mid = layerAt(-0.1);
        const amount = (y: number): number => 0.012 + 0.21 * Math.exp(-Math.abs(y) / (y > 0 ? 0.017 : 0.007));
        graph.set(0, (w, o) => void o.set(-0.13, mid + (w - 0.5) * G, gz), white, () => 0.55 * k);
        graph.set(1, (w, o) => void o.set(-0.13 + amount((w - 0.5) * G), mid + (w - 0.5) * G, gz), blue, (w) => (w < d ? 1.7 * k : 0));
        graph.set(2, (w, o) => void o.set(-0.13 + 0.25 * w, mid - G / 2, gz), white, () => 0.55 * k);
      }
      metalName.show(k * smooth(at.iridium[0] + 1.6, at.iridium[0] + 2.3, t));
    },
  };
}

/* ------------------------------------------------------- beads and shocked quartz ----------------------------------------- */
export function makeGrains(_ctx: FilmCtx, at: { from: number; quartz: number; to: number }): FilmSet {
  const scene = new THREE.Scene();
  const back = new THREE.Mesh(
    new THREE.SphereGeometry(40, 24, 16),
    new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 vP; ${NOISE} void main(){ vec3 d = normalize(vP); float n = fbm(d * 3.0); float v = pow(max(0.0, dot(d, normalize(vec3(0.25, 0.35, -1.0)))), 2.0); gl_FragColor = vec4(mix(vec3(0.008, 0.011, 0.018), vec3(0.16, 0.13, 0.11), v * (0.5 + 0.7 * n)), 1.0); }` }),
  );
  back.renderOrder = -10;
  scene.add(back);
  // light through glass and crystal: drawn by a small shader, without a real refraction
  const lit = `vec3 room(vec3 d){ float a = smoothstep(0.72, 0.95, dot(d, normalize(vec3(-0.5, 0.75, 0.45)))); float b = smoothstep(0.8, 0.98, dot(d, normalize(vec3(0.8, 0.25, 0.4)))); return vec3(0.03, 0.035, 0.045) + vec3(2.3, 2.1, 1.8) * a + vec3(0.7, 1.0, 1.5) * b + vec3(0.18, 0.15, 0.12) * smoothstep(-0.2, 0.9, -d.z); }`;
  const V = 'varying vec3 vN; varying vec3 vE; varying vec3 vP; void main(){ vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vE = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }';
  const r = rng(66);
  const glass = new THREE.ShaderMaterial({
    vertexShader: V,
    fragmentShader: `varying vec3 vN; varying vec3 vE; varying vec3 vP; ${NOISE} ${lit}
      void main(){ vec3 n = normalize(vN), e = normalize(vE); float f = 0.05 + 0.95 * pow(abs(1.0 - max(0.0, dot(n, e))), 4.0); vec3 t = refract(-e, n, 0.66); float sw = fbm(vP * 1.7 + vec3(0.0, fbm(vP * 2.3) * 2.0, 0.0));
        // dark glass, with streaks and small bubbles in it
        vec3 body = mix(vec3(0.02, 0.03, 0.018), vec3(0.3, 0.24, 0.09), smoothstep(0.35, 0.75, sw)) * (0.25 + 1.6 * pow(max(0.0, -t.z), 1.5) * max(0.0, dot(n, e))); float bub = smoothstep(0.76, 0.82, n3(vP * 5.0)); body += bub * 0.12;
        vec3 c = body + room(reflect(-e, n)) * f * 1.25; gl_FragColor = vec4(c, 1.0); }`,
  });
  const beads = Array.from({ length: 11 }, (_, i) => {
    // most are balls, some are drops
    const s = [1.25, 0.8, 0.95, 0.6, 0.5, 0.7, 0.42, 0.55, 0.36, 0.62, 0.48][i];
    const drop = i % 4 === 2;
    const g = drop ? new THREE.LatheGeometry(Array.from({ length: 25 }, (_, k) => { const u = k / 24; return new THREE.Vector2(Math.max(0.0001, Math.sin(Math.PI * u) * (1 - 0.55 * u)), -Math.cos(Math.PI * u) * 1.35); }), 32) : new THREE.SphereGeometry(1, 40, 28);
    const m = new THREE.Mesh(g, glass);
    m.scale.setScalar(s);
    m.userData.at = i === 0 ? [-0.1, 0.1, 0] : [(r() - 0.5) * 8.4, (r() - 0.5) * 4.2, -0.6 - r() * 4];
    m.userData.spin = [r() * 3, r() * 3];
    scene.add(m);
    return m;
  });
  // a grain of quartz: a clear, broken chip with two sets of fine parallel planes in it
  const chip = ((): THREE.BufferGeometry => {
    const g = new THREE.IcosahedronGeometry(1.7, 14);
    const planes = Array.from({ length: 30 }, () => ({ n: new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(), d: 0.92 + r() * 0.42 }));
    const p = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      for (const q of planes) {
        const over = v.dot(q.n) - q.d;
        if (over > 0) v.addScaledVector(q.n, -over);
      }
      p.setXYZ(i, v.x * 1.18, v.y * 0.96, v.z * 0.8);
    }
    const flat = g.index ? g.toNonIndexed() : g;
    flat.computeVertexNormals();
    return flat;
  })();
  const crystal = new THREE.Mesh(
    chip,
    new THREE.ShaderMaterial({
      uniforms: { marks: { value: 0 } },
      vertexShader: V,
      fragmentShader: `uniform float marks; varying vec3 vN; varying vec3 vE; varying vec3 vP; ${NOISE} ${lit}
        float set_(vec3 n, float k){ float x = dot(vP, normalize(n)) * k + (n3(vP * 1.4) - 0.5) * 0.35; float w = fwidth(x); float a = abs(fract(x) - 0.5); return (1.0 - smoothstep(0.02, 0.02 + w * 1.5, a)) * smoothstep(0.25, 0.7, n3(vP * 1.8 + n * 5.0)); }
        void main(){ vec3 n = normalize(vN), e = normalize(vE); float f = 0.05 + 0.95 * pow(abs(1.0 - max(0.0, dot(n, e))), 4.0); vec3 t = refract(-e, n, 0.7);
          vec3 c = vec3(0.13, 0.14, 0.155) + room(t) * 0.5 + vec3(0.12, 0.13, 0.15) * fbm(vP * 2.2) + room(reflect(-e, n)) * (f + 0.06);
          float l = max(set_(vec3(0.9, 0.42, 0.25), 7.5), set_(vec3(-0.35, 0.9, 0.3), 6.5)); c = mix(c, vec3(0.95, 0.9, 0.82), l * marks * 0.7); gl_FragColor = vec4(c, 1.0); }`,
    }),
  );
  scene.add(crystal);
  const one = words([{ text: 'Beads of glass', size: 100 }], 2.9, { px: 820, glow: 1.3, depthTest: false });
  const two = words([{ text: 'Shocked quartz', size: 100 }], 3.0, { px: 860, glow: 1.3, depthTest: false });
  one.mesh.position.set(0, -2.35, 1);
  two.mesh.position.set(0, -2.35, 1);
  scene.add(one.mesh, two.mesh);
  return {
    scene,
    near: 0.1,
    far: 100,
    glow: new THREE.Color(0.1, 0.09, 0.08),
    warm: at.quartz + 1.2,
    act(t) {
      const s = t - at.from;
      const go = smooth(at.quartz - 0.7, at.quartz + 0.5, t);
      beads.forEach((b, i) => {
        const [x, y, z] = b.userData.at as number[];
        b.position.set(x - go * (11 + i * 0.4), y + 0.12 * Math.sin(s * 0.5 + i), z);
        b.rotation.set(s * 0.12 + b.userData.spin[0], s * 0.2 + b.userData.spin[1], 0);
      });
      crystal.position.set((1 - go) * 11, 0.05, 0);
      crystal.rotation.set(0.2 + 0.05 * s, -0.5 + s * 0.1, 0.1);
      (crystal.material as THREE.ShaderMaterial).uniforms.marks.value = smooth(at.quartz + 0.7, at.quartz + 1.8, t);
      one.show(swell(at.from + 0.4, at.from + 1, at.quartz - 0.7, at.quartz - 0.2, t));
      two.show(smooth(at.quartz + 0.5, at.quartz + 1.1, t));
    },
  };
}

/* ---------------------------------------------------- the crater on today's globe ----------------------------------------- */
export const CHICXULUB = { lat: 21.3, lon: -89.5 };
export function makeToday(ctx: FilmCtx, at: { from: number; to: number }): FilmSet {
  const scene = new THREE.Scene();
  const globe = makeGlobe(ctx, { sun: onGlobe(38, -18, 1) });
  globe.u.clouds.value = 0.3;
  const ring = new Wires(1, 90, 6);
  const name = words([{ text: 'Chicxulub crater', size: 100 }, { text: '180 km wide, now buried', size: 72, font: 'body' }], 0.17, { px: 900, glow: 1.3, turn: true, plate: true, depthTest: false });
  scene.add(globe.object, ring.mesh, name.mesh, stars({ radius: 60, faint: 1500 }));
  const mid = onGlobe(CHICXULUB.lat, CHICXULUB.lon, 1);
  const east = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), mid).normalize();
  const north = new THREE.Vector3().crossVectors(mid, east);
  name.mesh.position.copy(mid).multiplyScalar(1.004).addScaledVector(north, 0.066).addScaledVector(east, 0.02);
  const gold = new THREE.Color(1, 0.62, 0.25);
  const R = 90 / 6371;
  return {
    scene,
    near: 0.02,
    far: 100,
    glow: new THREE.Color(0.1, 0.14, 0.2),
    act(t) {
      const k = smooth(at.from + 1.2, at.from + 2.2, t);
      ring.set(0, (w, o) => void o.copy(mid).multiplyScalar(1.0012).addScaledVector(east, Math.cos(w * TAU) * R).addScaledVector(north, Math.sin(w * TAU) * R), gold, () => k * (1.3 + 0.5 * Math.sin(t * 2.4)));
      name.show(smooth(at.from + 1.8, at.from + 2.5, t));
    },
    dispose: () => globe.dispose(),
  };
}

/* -------------------------------------------------------- the lava of India ---------------------------------------------- */
const DUSK: Mood = { ...MOODS.ember, az: 262, el: 6, sun: [1.5, 0.62, 0.25], up: [0.26, 0.2, 0.22], down: [0.12, 0.05, 0.03], zenith: [0.035, 0.04, 0.07], horizon: [0.46, 0.2, 0.1], halo: [0.6, 0.24, 0.08], fog: [0.2, 0.1, 0.07], thick: 0.0011, cover: 0.72, cloud: [0.4, 0.17, 0.09], shade: [0.06, 0.045, 0.05], ember: 0 };
export function makeLava(ctx: FilmCtx, at: { from: number }): FilmSet {
  const low = ctx.quality.name === 'low';
  const scene = new THREE.Scene();
  const heaven = makeHeaven();
  const way = toSun(DUSK, new THREE.Vector3());
  const lie = (x: number, z: number): number => (noise(x * 0.008 + 3, z * 0.008, 4) - 0.5) * 34 + smooth(200, 900, Math.hypot(x, z)) * 60 * noise(x * 0.003, z * 0.003 + 6, 3) - 14 * Math.exp(-((x * 0.35 + z * 0.12 + 40) ** 2) / 900);
  const g = new THREE.PlaneGeometry(2600, 2200, low ? 110 : 210, low ? 100 : 190).rotateX(-Math.PI / 2).translate(0, 0, -600);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, lie(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  const u = { time: { value: 0 }, sun: { value: way }, light: { value: new THREE.Color(...DUSK.sun) }, up: { value: new THREE.Color(...DUSK.up) }, fogC: { value: new THREE.Color(...DUSK.fog) } };
  const field = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: 'varying vec3 vW; varying vec3 vN; void main(){ vW = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // black crust that drifts and cracks, and rivers of melt in the low ground
      fragmentShader: `uniform float time; uniform vec3 sun, light, up, fogC; varying vec3 vW; varying vec3 vN; ${NOISE}
        void main(){ vec2 q = vW.xz; float d = length(cameraPosition - vW); float w = fbm(vec3(q * 0.012, 2.0)); vec2 f = q + vec2(time * 1.4, time * 2.2) * smoothstep(3.0, -10.0, vW.y);
          float a = abs(n3(vec3(f * 0.045 + w * 2.0, time * 0.03)) - 0.5), b = abs(n3(vec3(f * 0.16 + w * 3.0, time * 0.05 + 5.0)) - 0.5);
          float river = smoothstep(2.0, -9.0, vW.y + (w - 0.5) * 14.0);
          float crack = smoothstep(0.075 + 0.12 * river, 0.0, a) + 0.6 * smoothstep(0.05 + 0.1 * river, 0.0, b) * (0.3 + river);
          float heat = clamp(crack * (0.2 + 1.1 * river) + river * 0.42 * fbm(vec3(f * 0.3, time * 0.2)), 0.0, 1.5);
          vec3 n = normalize(vN + 0.9 * vec3(n3(vec3(q * 0.4, 1.0)) - 0.5, 0.0, n3(vec3(q * 0.4, 7.0)) - 0.5));
          vec3 c = vec3(0.03, 0.026, 0.027) * (0.5 + 1.1 * fbm(vec3(q * 0.35, 3.0))) * (up * 3.0 + light * 1.6 * max(0.0, dot(n, sun)));
          c += heat * mix(vec3(0.95, 0.09, 0.008), vec3(2.3, 0.72, 0.12), clamp(heat - 0.35, 0.0, 1.0));
          gl_FragColor = vec4(mix(fogC, c, exp(-d * d * 1.2e-6)), 1.0); }`,
    }),
  );
  field.frustumCulled = false;
  // fountains of melt in a line along the crack in the ground
  const vents = [[-150, -330, 1], [-62, -300, 1.35], [28, -285, 0.9], [120, -265, 1.2], [230, -245, 0.75]].map(([x, z, k]) => [x, lie(x, z), z, k]);
  const jets = dust({
    count: low ? 3000 : 9000,
    seed: 44,
    least: 1.6,
    most: 26,
    head: `vec4 vent(float i){ ${vents.map((v, i) => `if (i < ${i}.5) return vec4(${v.map((x) => x.toFixed(2)).join(', ')});`).join(' ')} return vec4(0.0); }`,
    move: 'vec4 v = vent(floor(r.x * 5.0)); float life = 3.0 + 3.4 * r.y; float age = fract(time / life + r.w) * life; float a = r2.x * 6.2832; float o = 1.0 + 6.5 * r2.y * r2.y; float vz = (17.0 + 21.0 * r.z) * v.w; float h = vz * age - 4.9 * age * age; p = vec3(v.x + cos(a) * o * age, v.y + max(h, 0.0), v.z + sin(a) * o * age); s = h > -1.0 ? 1.3 + 2.2 * r2.z : 0.0; c = mix(vec3(3.4, 1.35, 0.25), vec3(0.75, 0.08, 0.01), smoothstep(0.0, 5.0, age)) * 0.8;',
  });
  const smoke = ((): THREE.Mesh => {
    const h = new THREE.InstancedBufferGeometry();
    h.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3));
    h.setIndex([0, 1, 2, 1, 3, 2]);
    h.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(vents.flat()), 4));
    h.instanceCount = vents.length;
    const m = new THREE.Mesh(
      h,
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: 'attribute vec4 at; varying vec2 vQ; varying float vK; void main(){ vQ = position.xy; vK = at.x; vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), at.xyz - cameraPosition)); vec3 p = at.xyz + r * (position.x * 105.0 + position.y * position.y * 90.0) * at.w + vec3(0.0, position.y * 420.0 * at.w, -8.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
        fragmentShader: `uniform float time; varying vec2 vQ; varying float vK; ${NOISE} void main(){ float n = fbm(vec3(vQ.x * 1.5 + vK, vQ.y * 3.2 - time * 0.12, time * 0.05)); float e = 1.0 - abs(vQ.x) / (0.16 + 0.84 * vQ.y); float a = smoothstep(0.26, 0.74, n + e * 0.5 - 0.22) * smoothstep(0.0, 0.25, e) * smoothstep(0.02, 0.1, vQ.y) * (1.0 - smoothstep(0.5, 1.0, vQ.y)); vec3 c = mix(vec3(1.1, 0.32, 0.08), vec3(0.085, 0.066, 0.07), smoothstep(0.0, 0.3, vQ.y)) * (0.6 + 0.8 * n); gl_FragColor = vec4(c, a * 0.8); }`,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    m.frustumCulled = false;
    return m;
  })();
  const name = words([{ text: 'India, 66 million years ago', size: 92 }], 100, { px: 1240, glow: 1.3, plate: true, depthTest: false });
  name.mesh.position.set(0, 98, -230);
  name.mesh.scale.setScalar(1.7);
  scene.add(heaven.mesh, field, smoke, jets, name.mesh);
  return {
    scene,
    near: 1,
    far: 12000,
    glow: new THREE.Color(0.3, 0.1, 0.04),
    act(t) {
      heaven.set(DUSK, way, t);
      u.time.value = (jets.material as THREE.ShaderMaterial).uniforms.time.value = t;
      name.show(swell(at.from + 0.8, at.from + 1.5, at.from + 4.6, at.from + 5.4, t));
    },
  };
}
