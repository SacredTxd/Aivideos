// Three small stages: the great wave at sea, the food chain whose lights go out, and the wall of forty species.
import * as THREE from 'three';
import { smooth, TAU } from '../../core/math';
import type { FilmCtx } from '../types';
import { mix, swell, type FilmSet } from '../kit/cutting';
import { NOISE } from '../kit/glsl';
import { dust } from '../kit/points';
import { words, type Words } from '../kit/words';
import { Wires } from '../kit/wires';
import { beast, type BeastModel } from './beast';
import { fanPalm, fern, flowerBush, makeEnv, planted, plantStuff } from './flora';
import { makeHeaven, MOODS, type Mood } from './sky';
import { pterosaur } from './species';

const RAD = Math.PI / 180;
export const toSun = (m: Mood, out: THREE.Vector3): THREE.Vector3 => out.set(Math.sin(m.az * RAD) * Math.cos(m.el * RAD), Math.sin(m.el * RAD), -Math.cos(m.az * RAD) * Math.cos(m.el * RAD));

/* ---------------------------------------------------------------- the wave ---------------------------------------------- */
const SEA: Mood = { ...MOODS.ember, az: 200, el: 24, sun: [1.5, 1.0, 0.65], up: [0.42, 0.4, 0.42], zenith: [0.1, 0.085, 0.09], horizon: [0.62, 0.42, 0.28], halo: [0.5, 0.3, 0.14], fog: [0.4, 0.29, 0.21], thick: 0.0003, cover: 0.7, cloud: [0.6, 0.46, 0.36], shade: [0.13, 0.11, 0.12], ember: 0.12 };

export function makeWave(ctx: FilmCtx, at: { from: number; to: number }): FilmSet {
  const low = ctx.quality.name === 'low';
  const scene = new THREE.Scene();
  const heaven = makeHeaven();
  const sun = toSun(SEA, new THREE.Vector3());
  const u = { time: { value: 0 }, crest: { value: 0 }, sun: { value: sun }, fogC: { value: new THREE.Color(...SEA.fog) }, sky: { value: new THREE.Color(...SEA.horizon) }, top: { value: new THREE.Color(...SEA.zenith) }, light: { value: new THREE.Color(...SEA.sun) } };
  // metres. The wave runs along +z, towards the audience; its crest is a long line, a little bent
  const shape = `uniform float time; uniform float crest;
    float swell_(vec2 q){ return 1.6 * sin(q.x * 0.021 + time * 0.7) + 1.3 * sin(q.y * 0.034 - q.x * 0.012 + time * 0.9) + 0.8 * sin(q.y * 0.075 + q.x * 0.05 + time * 1.3) + 0.4 * sin(q.x * 0.16 - q.y * 0.11 - time * 1.7); }
    float line_(float x){ return crest - 0.00016 * x * x + 24.0 * sin(x * 0.0052 + 1.0) + 9.0 * sin(x * 0.017); }
    float tall_(float x){ return 116.0 + 14.0 * sin(x * 0.0061 + 0.4) + 5.0 * sin(x * 0.021); }
    float high(vec2 q){ float d = q.y - line_(q.x); float w = d > 0.0 ? 105.0 : 330.0; float s = 1.0 / cosh(d / w); return swell_(q) * (1.0 + 0.6 * s) + tall_(q.x) * s * s; }`;
  const g = new THREE.PlaneGeometry(5200, 3600, low ? 130 : 260, low ? 100 : 230).rotateX(-Math.PI / 2).translate(0, 0, -900);
  const sea = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: `${shape} varying vec3 vW; varying float vD; void main(){ vec3 p = position; p.y = high(p.xz); vW = p; vD = p.z - line_(p.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `${NOISE} ${shape} uniform vec3 sun, fogC, sky, top, light; varying vec3 vW; varying float vD;
        void main(){
          vec2 q = vW.xz; float e = 1.5; float h0 = high(q);
          vec3 n = vec3(h0 - high(q + vec2(e, 0.0)), e, h0 - high(q + vec2(0.0, e)));
          vec3 v = cameraPosition - vW; float d = length(v); v /= d;
          float near_ = 1.0 - smoothstep(150.0, 1500.0, d);
          vec3 r = vec3(q * 0.09, time * 0.35), r2 = vec3(q * 0.5, time * 0.8);
          n.x += (n3(r) - n3(r + vec3(0.4, 0.0, 0.0))) * 1.6 * e * 0.35 + (n3(r2) - n3(r2 + vec3(0.4, 0.0, 0.0))) * near_ * 0.4; n.z += (n3(r) - n3(r + vec3(0.0, 0.4, 0.0))) * 1.6 * e * 0.35 + (n3(r2) - n3(r2 + vec3(0.0, 0.4, 0.0))) * near_ * 0.4;
          n = normalize(n);
          float f = 0.03 + 0.97 * pow(abs(1.0 - max(0.0, dot(n, v))), 5.0);
          vec3 m = reflect(-v, n); vec3 seen = mix(sky, top, smoothstep(0.0, 0.55, m.y));
          float up_ = smoothstep(25.0, 115.0, vW.y);
          // the thin top of the wave lets light through
          vec3 body = mix(vec3(0.006, 0.016, 0.022), vec3(0.03, 0.12, 0.115), up_ * up_ * (0.5 + 0.5 * n3(vec3(q * 0.02, 3.0))));
          vec3 c = mix(body, seen, f) + light * pow(max(0.0, dot(m, sun)), 90.0) * 1.2;
          // foam: a torn cap on the crest, streaks down its face, and patches on the open sea
          float cap = smoothstep(-55.0, 4.0, vD) * (1.0 - smoothstep(6.0, 34.0, vD));
          float t1 = fbm(vec3(q.x * 0.045, q.y * 0.045 - time * 0.4, time * 0.12)), t2 = fbm(vec3(q.x * 0.17, vD * 0.05, time * 0.3));
          float face = smoothstep(0.0, 10.0, vD) * (1.0 - smoothstep(40.0, 190.0, vD));
          float foam = smoothstep(0.42, 0.62, t1 + cap * 0.42 - 0.1) * cap + 0.75 * smoothstep(0.52, 0.72, t2 + face * 0.12) * face + 0.35 * smoothstep(0.62, 0.72, t1) * near_;
          c = mix(c, (vec3(0.55, 0.53, 0.52) + light * 0.12) * (0.55 + 0.6 * t2), clamp(foam, 0.0, 0.95));
          gl_FragColor = vec4(mix(c, fogC, 1.0 - exp(-d * d * 1.7e-7)), 1.0);
        }`,
    }),
  );
  sea.frustumCulled = false;
  // spray blown back from the crest
  const spray = dust({
    count: low ? 1500 : 5000,
    seed: 8,
    solid: true,
    least: 1.2,
    most: 30,
    uniforms: { crest: u.crest },
    head: shape.replace('uniform float time;', ''),
    move: 'float x = (r.x - 0.5) * 2400.0; float age = fract(time * (0.16 + 0.1 * r2.x) + r.w); float up_ = 26.0 * r.y * age * (1.6 - age); p = vec3(x + 10.0 * sin(r2.y * 30.0) * age, tall_(x) + up_ - 8.0, line_(x) - age * (30.0 + 50.0 * r.z)); s = (0.5 + 5.0 * r2.z * r2.z) * (0.4 + age); c = vec3(0.5, 0.47, 0.45) * (0.6 + 0.4 * r2.w) * (1.0 - 0.25 * age);',
  });
  const flock = Array.from({ length: 4 }, () => pterosaur());
  const light = new THREE.DirectionalLight(new THREE.Color(...SEA.sun), 1.6);
  light.position.copy(sun);
  scene.add(heaven.mesh, sea, spray, light, new THREE.HemisphereLight(new THREE.Color(...SEA.up), 0x1a1c20, 2.4), ...flock);
  // the measure stands in the wave's path and shows its height
  const bar = new Wires(3, 24, 6);
  bar.material.depthTest = false;
  const tall = words([{ text: 'more than 100 m', size: 92 }], 190, { px: 820, glow: 1.5, turn: true, plate: true, depthTest: false });
  scene.add(bar.mesh, tall.mesh);
  const white = new THREE.Color(1, 1, 1);
  return {
    scene,
    near: 1,
    far: 20000,
    glow: new THREE.Color(0.3, 0.2, 0.13),
    warm: at.from + 2,
    act(t) {
      const s = t - at.from;
      heaven.set(SEA, sun, t);
      u.time.value = (spray.material as THREE.ShaderMaterial).uniforms.time.value = t;
      u.crest.value = -640 + s * 52;
      flock.forEach((p, i) => {
        (p.userData.beat as { value: number }).value = s * 3.2 + i * 1.9;
        p.position.set(-70 + i * 46 + Math.sin(s * 0.4 + i) * 10, 128 + i * 11 + Math.sin(s * 0.9 + i * 2) * 4, -330 + s * 34 - ((i * 37) % 60));
        p.rotation.set(-0.06, 0.12 * Math.sin(i * 2.1), 0.1 * Math.sin(s * 0.5 + i));
        p.scale.setScalar(1.25);
      });
      const k = swell(at.from + 1.6, at.from + 2.3, at.to - 1.3, at.to - 0.6, t);
      bar.mesh.visible = k > 0.01;
      const [x, z] = [150, u.crest.value + 130];
      if (bar.mesh.visible) {
        const h = 100;
        bar.set(0, (w, o) => void o.set(x, w * h, z), white, () => k * 1.2);
        bar.set(1, (w, o) => void o.set(x - 9 + w * 18, h, z), white, () => k * 1.2);
        bar.set(2, (w, o) => void o.set(x - 9 + w * 18, 0.5, z), white, () => k * 1.2);
      }
      tall.mesh.position.set(x + 125, 58, z + 40);
      tall.show(k);
    },
  };
}

/* ------------------------------------------------------------- the food chain -------------------------------------------- */
export interface ChainTimes {
  from: number;
  /** when plants, plant-eater and meat-eater go out */
  out: [number, number, number];
  to: number;
}
/** Food chain: plants, Triceratops, Tyrannosaurus rex. The arrows point from the food to the animal that eats it. */
export function makeChain(ctx: FilmCtx, cast: { eater: BeastModel; hunter: BeastModel }, at: ChainTimes): FilmSet {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x04060a, 0.018);
  const env = makeEnv();
  const stuff = plantStuff(env);
  const X = [-10.4, 0, 11.2];
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 90).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: { on: { value: new THREE.Vector3() } },
      vertexShader: 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 on; varying vec3 vW; ${NOISE} float pool(float x, float w){ return 1.0 - smoothstep(0.35, 1.0, length((vW.xz - vec2(x, 0.0)) / vec2(w, w * 0.72))); }
        void main(){ float n = 0.65 + 0.7 * fbm(vec3(vW.xz * 1.3, 1.0)); vec3 c = vec3(0.16, 0.125, 0.085) * (pool(${X[0].toFixed(1)}, 5.6) * on.x + pool(${X[1].toFixed(1)}, 7.2) * on.y + pool(${X[2].toFixed(1)}, 8.4) * on.z) * n; gl_FragColor = vec4(c + vec3(0.0035, 0.005, 0.009), 1.0); }`,
    }),
  );
  const spots: { x: number; y: number; z: number; s: number; turn: number; tint: number }[] = [];
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4;
    const d = 0.62 * Math.sqrt(i) * 1.1;
    spots.push({ x: X[0] + Math.sin(a) * d * 1.15, y: 0, z: Math.cos(a) * d, s: 1.1 + ((i * 37) % 10) / 12, turn: a * 3, tint: ((i * 13) % 10) / 10 });
  }
  scene.add(floor, planted('ferns', fern(2, 11, 3), stuff, spots), planted('palm', fanPalm(5), stuff, [{ x: X[0] - 1.5, y: 0, z: -1.6, s: 0.92, turn: 0.4, tint: 0.5 }]), planted('flowers', flowerBush(4), stuff, [{ x: X[0] + 1.9, y: 0, z: 0.9, s: 1.5, turn: 1, tint: 0.5 }, { x: X[0] - 2.2, y: 0, z: 1.3, s: 1.2, turn: 2, tint: 0.4 }]));
  const eater = beast(cast.eater);
  const hunter = beast(cast.hunter);
  scene.add(eater.mesh, hunter.mesh, new THREE.HemisphereLight(0x5a6e90, 0x10131a, 0.16));
  const lamps = X.map((x, i) => {
    const l = new THREE.SpotLight(0xffe7c2, 0, 60, [0.42, 0.5, 0.56][i], 0.55, 1.2);
    l.position.set(x + 3, 17, 9);
    l.target.position.set(x, 1.5, 0);
    l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 0.04;
    scene.add(l, l.target);
    return l;
  });
  const arrow = (): THREE.Mesh => {
    const s = new THREE.Shape();
    [[-1.5, -0.13], [0.65, -0.13], [0.65, -0.42], [1.5, 0], [0.65, 0.42], [0.65, 0.13], [-1.5, 0.13]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, depthWrite: false, fog: false }));
    m.renderOrder = 15;
    return m;
  };
  const arrows = [arrow(), arrow()];
  arrows[0].position.set(-5.7, 2.6, 2);
  arrows[1].position.set(5.3, 3.3, 2);
  scene.add(...arrows);
  const names: Words[] = ['Plants', 'Triceratops', 'Tyrannosaurus rex'].map((text, i) => {
    const w = words([{ text, size: 100 }], [5, 6.4, 8.6][i], { px: [780, 1000, 1340][i], glow: 1.3, depthTest: false });
    w.mesh.position.set(X[i], -1.05, 4.2);
    scene.add(w.mesh);
    return w;
  });
  const glow = new THREE.Color();
  return {
    scene,
    glow,
    near: 0.3,
    far: 300,
    warm: at.from + 1.4,
    act(t) {
      const on = at.out.map((o, i) => smooth(at.from + i * 0.3, at.from + 0.8 + i * 0.3, t) * (1 - 0.965 * smooth(o + 0.2, o + 1.5, t)));
      (floor.material as THREE.ShaderMaterial).uniforms.on.value.set(on[0], on[1], on[2]).multiplyScalar(1.6);
      lamps.forEach((l, i) => (l.intensity = on[i] * [260, 560, 600][i]));
      env.time.value = t;
      env.wind.value = 0.5;
      env.dead.value = smooth(at.out[0] - 0.4, at.out[0] + 1.2, t);
      const weak = smooth(at.out[1] - 0.2, at.out[1] + 1.8, t);
      const last = smooth(at.out[2], at.out[2] + 1.8, t);
      eater.pose({ x: X[1] + 0.6, z: 0, yaw: -Math.PI / 2 + 0.42, gone: 0, t, neck: -0.32 - 0.25 * weak, crouch: weak * 0.5, tail: 1 - weak });
      hunter.pose({ x: X[2] + 1.4, z: -0.4, yaw: -Math.PI / 2 + 0.5, gone: 0, t, neck: -0.12 - 0.5 * last, jaw: 0.12 + 0.12 * Math.sin(t * 1.4) * (1 - last), crouch: last * 0.35, tail: 1 - last });
      arrows.forEach((a, i) => {
        const k = smooth(at.from + 0.9 + i * 0.4, at.from + 1.5 + i * 0.4, t) * (1 - smooth(at.out[i] + 0.4, at.out[i] + 1.3, t));
        (a.material as THREE.MeshBasicMaterial).opacity = k;
        a.visible = k > 0.01;
      });
      names.forEach((n, i) => n.show(smooth(at.from + 0.4 + i * 0.3, at.from + 1.1 + i * 0.3, t) * (1 - 0.7 * smooth(at.out[i] + 0.3, at.out[i] + 1.5, t))));
      glow.setRGB(0.2, 0.16, 0.1).multiplyScalar((on[0] + on[1] + on[2]) / 3);
    },
    dispose() {
      stuff.dispose();
      stuff.depth.dispose();
      lamps.forEach((l) => l.dispose());
    },
  };
}

/* ------------------------------------------------------------ three out of four ------------------------------------------ */
type Kind = 'rex' | 'tri' | 'edmo' | 'anky' | 'ptero' | 'mammal' | 'croc' | 'turtle' | 'ammonite' | 'fish' | 'mosasaur' | 'fern' | 'flower' | 'bird' | 'snail' | 'tree';
const KINDS: Kind[] = ['rex', 'tri', 'edmo', 'anky', 'ptero', 'mammal', 'croc', 'turtle', 'ammonite', 'fish', 'mosasaur', 'fern', 'flower', 'bird', 'snail', 'tree'];
/** forty species, ten of which live on (marked *) */
export const WALL: string[] = [
  'rex tri fern* ptero edmo tree bird* anky flower mammal*',
  'mammal bird edmo turtle* tree* rex croc* fern tri ptero',
  'anky fern ptero mammal tri flower* edmo turtle bird rex',
  'mosasaur ammonite fish* snail ammonite fish mosasaur snail* ammonite fish*',
].flatMap((r) => r.split(' '));

const T = 256;
function outlines(ctx: FilmCtx, cast: Partial<Record<Kind, THREE.Object3D>>): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = T * 4;
  canvas.height = T * 4;
  const c = canvas.getContext('2d')!;
  const r = ctx.renderer;
  const rt = new THREE.WebGLRenderTarget(T, T);
  const scene = new THREE.Scene();
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const bytes = new Uint8Array(T * T * 4);
  const old = r.getRenderTarget();
  const clear = r.getClearColor(new THREE.Color());
  const alpha = r.getClearAlpha();
  KINDS.forEach((k, i) => {
    const [x, y] = [(i % 4) * T, Math.floor(i / 4) * T];
    const o = cast[k];
    if (o) {
      // the shape of the animal itself, seen from its left side
      scene.add(o);
      o.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(o, true);
      const [mid, size] = [b.getCenter(new THREE.Vector3()), b.getSize(new THREE.Vector3())];
      const side = k === 'ptero';
      const half = (Math.max(side ? size.x : size.z, side ? size.z : size.y) / 2) * 1.06;
      [cam.left, cam.right, cam.top, cam.bottom] = [-half, half, half, -half];
      cam.up.set(0, side ? 0 : 1, side ? 1 : 0);
      cam.position.copy(mid).add(side ? new THREE.Vector3(0, 60, 0) : new THREE.Vector3(60, 0, 0));
      cam.lookAt(mid);
      cam.updateProjectionMatrix();
      scene.overrideMaterial = side ? null : white;
      if (side) (o as THREE.Mesh).material = white;
      r.setRenderTarget(rt);
      r.setClearColor(0x000000, 0);
      r.clear();
      r.render(scene, cam);
      r.readRenderTargetPixels(rt, 0, 0, T, T, bytes);
      scene.remove(o);
      const img = c.createImageData(T, T);
      for (let v = 0; v < T; v++)
        for (let h = 0; h < T; h++) {
          const s = ((T - 1 - v) * T + h) * 4;
          const d = (v * T + h) * 4;
          img.data[d] = img.data[d + 1] = img.data[d + 2] = 255;
          img.data[d + 3] = bytes[s + 3] > 100 || bytes[s] > 100 ? 255 : 0;
        }
      c.putImageData(img, x, y);
      return;
    }
    c.save();
    c.translate(x + T / 2, y + T / 2);
    c.fillStyle = c.strokeStyle = '#fff';
    c.lineCap = c.lineJoin = 'round';
    draw[k]?.(c);
    c.restore();
  });
  r.setRenderTarget(old);
  r.setClearColor(clear, alpha);
  rt.dispose();
  white.dispose();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
const draw: Partial<Record<Kind, (c: CanvasRenderingContext2D) => void>> = {
  ammonite(c) {
    // a coiled shell with ribs, and the arms of the animal
    c.beginPath();
    for (let i = 0; i <= 200; i++) {
      const a = (i / 200) * TAU * 2.6;
      const r = 5 * Math.exp(a * 0.174) * 1.02;
      const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
      c.lineWidth = Math.max(3, r * 0.42);
      c.beginPath();
      c.arc(x, y, Math.max(3, r * 0.235), 0, TAU);
      c.fill();
    }
    c.lineWidth = 7;
    for (const k of [-1, -0.4, 0.2, 0.8]) {
      c.beginPath();
      c.moveTo(-62, -52);
      c.quadraticCurveTo(-88 - k * 8, -72 - k * 12, -112, -62 - k * 24);
      c.stroke();
    }
  },
  fish(c) {
    c.beginPath();
    c.moveTo(-96, 4);
    c.bezierCurveTo(-60, -52, 24, -50, 62, -4);
    c.lineTo(104, -42);
    c.quadraticCurveTo(88, 2, 104, 44);
    c.lineTo(62, 10);
    c.bezierCurveTo(20, 48, -62, 46, -96, 4);
    c.moveTo(-20, -36);
    c.quadraticCurveTo(0, -74, 34, -66);
    c.lineTo(28, -26);
    c.moveTo(-14, 34);
    c.lineTo(8, 64);
    c.lineTo(20, 28);
    c.fill();
  },
  mosasaur(c) {
    // a sea lizard: long jaws, four paddles, a tail with a fin
    c.beginPath();
    c.moveTo(-122, 6);
    c.quadraticCurveTo(-96, -16, -70, -16);
    c.bezierCurveTo(-30, -34, 20, -26, 60, -8);
    c.quadraticCurveTo(84, 0, 98, -26);
    c.quadraticCurveTo(108, -2, 122, 30);
    c.quadraticCurveTo(92, 22, 62, 10);
    c.bezierCurveTo(20, 20, -34, 26, -72, 10);
    c.quadraticCurveTo(-98, 12, -122, 6);
    for (const [x, l] of [[-46, 34], [18, 26]]) {
      c.moveTo(x, 12);
      c.quadraticCurveTo(x + 6, 12 + l, x + 30, 16 + l);
      c.quadraticCurveTo(x + 26, 18, x + 18, 12);
    }
    c.fill();
  },
  fern(c) {
    c.lineWidth = 6;
    for (const [a, l] of [[-1.05, 88], [-0.45, 112], [0.1, 118], [0.62, 104], [1.12, 80]]) {
      c.save();
      c.translate(0, 92);
      c.rotate(a);
      for (let k = 0; k < 13; k++) {
        const u = k / 13;
        const w = 26 * Math.sin((0.25 + 0.75 * u) * Math.PI) + 4;
        c.beginPath();
        c.ellipse(-w / 2, -l * u * 1.5 - 14, w / 2, 4.6, 0.45, 0, TAU);
        c.ellipse(w / 2, -l * u * 1.5 - 14, w / 2, 4.6, -0.45, 0, TAU);
        c.fill();
      }
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, -l * 1.5);
      c.lineWidth = 4;
      c.stroke();
      c.restore();
    }
  },
  flower(c) {
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(0, 104);
    c.quadraticCurveTo(-8, 40, 0, -20);
    c.stroke();
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(s * 34, 58, 38, 14, s * -0.5, 0, TAU);
      c.fill();
    }
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU;
      c.beginPath();
      c.ellipse(Math.cos(a) * 36, -36 + Math.sin(a) * 36, 32, 14, a, 0, TAU);
      c.fill();
    }
  },
  bird(c) {
    // a small bird on its feet
    c.beginPath();
    c.moveTo(-104, -40);
    c.lineTo(-74, -52);
    c.bezierCurveTo(-60, -86, -18, -74, -20, -42);
    c.bezierCurveTo(20, -40, 60, -10, 112, 26);
    c.lineTo(64, 26);
    c.bezierCurveTo(30, 58, -40, 56, -62, 8);
    c.bezierCurveTo(-72, -10, -70, -24, -72, -36);
    c.fill();
    c.lineWidth = 6;
    for (const x of [-18, 6]) {
      c.beginPath();
      c.moveTo(x, 44);
      c.lineTo(x - 4, 92);
      c.lineTo(x - 26, 98);
      c.moveTo(x - 4, 92);
      c.lineTo(x + 14, 98);
      c.stroke();
    }
  },
  snail(c) {
    for (let i = 0; i <= 120; i++) {
      const u = i / 120;
      const a = u * TAU * 2.7;
      c.beginPath();
      c.arc(26 - 40 * (1 - u) * 0.9 + Math.cos(a) * 46 * u, -6 - 46 * (1 - u) + Math.sin(a) * 26 * u, 6 + 30 * u, 0, TAU);
      c.fill();
    }
    c.beginPath();
    c.moveTo(88, 62);
    c.quadraticCurveTo(0, 34, -74, 46);
    c.quadraticCurveTo(-104, 40, -108, 14);
    c.lineTo(-90, 16);
    c.quadraticCurveTo(-60, 40, -30, 30);
    c.lineTo(80, 40);
    c.fill();
  },
  tree(c) {
    c.fillRect(-7, 30, 14, 80);
    for (let k = 0; k < 5; k++) {
      const w = 28 + k * 15;
      const y = -112 + k * 32;
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(w, y + 52);
      c.lineTo(-w, y + 52);
      c.fill();
    }
  },
};

export function makeWall(ctx: FilmCtx, cast: Partial<Record<Kind, THREE.Object3D>>, at: { from: number; out: number; to: number }): FilmSet {
  const scene = new THREE.Scene();
  const map = outlines(ctx, cast);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0], 3));
  g.setIndex([0, 1, 2, 1, 3, 2]);
  const place: number[] = [];
  const kind: number[] = [];
  WALL.forEach((w, i) => {
    const lives = w.endsWith('*');
    const k = KINDS.indexOf(w.replace('*', '') as Kind);
    // four rows of ten, on a curved wall round the audience
    const a = ((i % 10) - 4.5) * 0.158;
    place.push(Math.sin(a) * 12, 3.1 - Math.floor(i / 10) * 1.95, -Math.cos(a) * 12, a);
    // which picture, whether it lives on, and when it goes out
    kind.push(k % 4, Math.floor(k / 4), lives ? 1 : 0, ((i * 0.618) % 1) * 2.6);
  });
  g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(place), 4));
  g.setAttribute('kind', new THREE.InstancedBufferAttribute(new Float32Array(kind), 4));
  g.instanceCount = WALL.length;
  const u = { map: { value: map }, t: { value: 0 }, show: { value: 0 } };
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: 'attribute vec4 at; attribute vec4 kind; varying vec2 vUv; varying vec4 vK; void main(){ vUv = vec2((kind.x + position.x + 0.5) / 4.0, 1.0 - (kind.y + 0.5 - position.y) / 4.0); vK = kind; vec3 p = at.xyz + vec3(cos(at.w), 0.0, sin(at.w)) * position.x * 1.55 + vec3(0.0, position.y * 1.55, 0.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
      fragmentShader: `uniform sampler2D map; uniform float t; uniform float show; varying vec2 vUv; varying vec4 vK;
        void main(){ float a = texture2D(map, vUv).a; float off = (1.0 - vK.z) * smoothstep(vK.w, vK.w + 0.5, t); float flare = (1.0 - vK.z) * exp(-pow(abs((t - vK.w) * 5.0), 2.0)); vec3 lit = mix(vec3(0.95, 0.68, 0.36), vec3(0.42, 0.95, 0.45), vK.z * smoothstep(2.8, 3.6, t)); vec3 c = mix(lit, vec3(0.045, 0.055, 0.075), off) + flare * vec3(1.4, 0.4, 0.1); if (a < 0.02) discard; gl_FragColor = vec4(c, a * show); }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    scene,
    near: 0.1,
    far: 60,
    glow: new THREE.Color(0.1, 0.09, 0.07),
    act(t) {
      u.t.value = t - at.out;
      u.show.value = smooth(at.from, at.from + 0.6, t);
    },
    dispose: () => map.dispose(),
  };
}
export { mix };
