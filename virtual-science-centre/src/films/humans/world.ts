// The way out of Africa on the globe, and South-East Asia when the sea was lower: a model of the map, on which the sea draws back
// from the wide shallow shelf between the Malay Peninsula, Sumatra, Java and Borneo.
import * as THREE from 'three';
import { smooth } from '../../core/math';
import { makeNoise } from '../../world/campus/base/kit';
import type { FilmSet } from '../kit/cutting';
import { makeGlobe, onGlobe } from '../kit/globe';
import { NOISE } from '../kit/glsl';
import { stars } from '../kit/points';
import { Wires } from '../kit/wires';
import { words } from '../kit/words';
import type { FilmCtx } from '../types';
import { ISLES } from './isles.data';

/** stations of the way from East Africa to Java, in degrees north and east. The true way is not known: this one follows the land. */
export const WAY: [number, number][] = [[2, 36.5], [12, 38], [22, 34.5], [30.5, 33.5], [34, 39], [32, 48], [28, 57], [26, 67], [25, 78], [24, 89], [20.5, 96], [14, 99.5], [6, 101.2], [1, 102.6], [-3.5, 104.6], [-7.4, 110.8]];

export function makeRoutes(ctx: FilmCtx, at: { from: number; java: number; to: number }): FilmSet {
  const scene = new THREE.Scene();
  // the Sun stands over the Indian Ocean, so that the whole way is in daylight
  const earth = makeGlobe(ctx, { sun: onGlobe(12, 62, 1).clone() });
  earth.u.clouds.value = 0.45;
  scene.add(earth.object, stars({ radius: 60, faint: ctx.quality.name === 'low' ? 900 : 2600 }));
  const path = new THREE.CatmullRomCurve3(WAY.map(([lat, lon]) => onGlobe(lat, lon, 1.004, new THREE.Vector3())), false, 'centripetal');
  const line = new Wires(1, 160, 7);
  scene.add(line.mesh);
  const c = new THREE.Color(1, 0.62, 0.16);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.009, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.1, 0.9) }));
  scene.add(head);
  const name = (text: string, lat: number, lon: number, width: number): ReturnType<typeof words> => {
    const w = words([{ text, size: 90 }], width, { px: 620, glow: 1.5, turn: true, steady: 1.35, depthTest: false });
    w.mesh.position.copy(onGlobe(lat, lon, 1.03));
    scene.add(w.mesh);
    return w;
  };
  const names = [name('Africa', 7, 20, 0.3), name('Asia', 41, 88, 0.26), name('Java', -12.5, 111, 0.2)];
  const glow = new THREE.Color(0.05, 0.09, 0.14);
  const p = new THREE.Vector3();
  return {
    scene,
    glow,
    near: 0.02,
    far: 200,
    warm: at.java,
    act(t) {
      const g = smooth(at.from + 0.9, at.java, t);
      line.set(0, (u, out) => void path.getPointAt(Math.min(1, u * Math.max(0.002, g)), out).multiplyScalar(1 + 0.012 * Math.sin(u * g * Math.PI * 7) ** 2), c, (u) => 0.75 + 0.9 * smooth(0.9, 1, u));
      path.getPointAt(Math.max(0.002, g), p);
      head.position.copy(p);
      names[0].show(smooth(at.from + 0.4, at.from + 1.2, t) * (1 - smooth(at.from + 2.6, at.from + 3.3, t)));
      names[1].show(smooth(at.from + 2.2, at.from + 3, t));
      names[2].show(smooth(at.java - 0.4, at.java + 0.4, t));
    },
    dispose: () => earth.dispose(),
  };
}

/* ---- the map of the low sea ---- */
/** west, south, east, north */
export const BOX = [90, -13, 127, 18] as const;
/** the edge of the shelf that is less than about 120 m deep today, drawn after published maps of Sundaland */
export const SHELF: [number, number][] = [[94, 15.6], [95.2, 14], [96.8, 13], [97.1, 11.4], [97.3, 9.5], [97.6, 8.2], [97.9, 7.1], [97.9, 6.2], [97.1, 5.7], [95.6, 5.6], [95.9, 4.9], [98.2, 2.9], [101, 0], [103.9, -4.4], [105.4, -6.3], [107, -7.2], [110, -7.7], [114, -8.3], [115.4, -8.5], [116, -7.9], [116.5, -6.9], [117.2, -5.8], [117.2, -4.6], [116.9, -3.6], [116.8, -2.6], [117.2, -1.3], [117.9, -0.2], [118.2, 1], [118.2, 2.2], [118.1, 3.2], [118.8, 4.3], [119.3, 5.3], [118.4, 6.5], [117.4, 7.4], [116.4, 7.2], [115.2, 6.2], [114.1, 5.3], [112.9, 4.9], [111.8, 5.3], [110.6, 5.9], [109.6, 6.6], [109.2, 7.7], [109.3, 8.8], [109.4, 10], [109.6, 11.5], [109.4, 12.8], [108, 14], [105, 15], [100, 16.5], [96, 17]];
export const SINGAPORE: [number, number] = [103.82, 1.35];

export function isles(): [number, number][][] {
  return ISLES.split('|').map((l) => {
    const n = l.split(' ').map(Number);
    const out: [number, number][] = [];
    let [x, y] = [0, 0];
    for (let i = 0; i < n.length; i += 2) out.push([(x += n[i]) / 100, (y += n[i + 1]) / 100]);
    return out;
  });
}

/** For every place on the map: how deep the sea is there, roughly, in metres (0 on land). The depth on the shelf is a guess
 *  from how far the coast and the edge of the shelf are. */
export function seaDepth(w: number, h: number): Float32Array {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  const fill = (rings: [number, number][][]): Uint8ClampedArray => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff';
    c.beginPath();
    for (const r of rings) {
      r.forEach(([x, y], i) => {
        const [px, py] = [((x - BOX[0]) / (BOX[2] - BOX[0])) * w, ((BOX[3] - y) / (BOX[3] - BOX[1])) * h];
        if (i) c.lineTo(px, py);
        else c.moveTo(px, py);
      });
      c.closePath();
    }
    c.fill();
    return c.getImageData(0, 0, w, h).data;
  };
  /** how far each point is from the nearest one that is set, in points */
  const far = (inside: (i: number) => boolean): Float32Array => {
    const d = new Float32Array(w * h);
    for (let i = 0; i < d.length; i++) d[i] = inside(i) ? 0 : 1e4;
    const relax = (i: number, x: number, y: number, dx: number, dy: number, s: number): void => {
      const [X, Y] = [x + dx, y + dy];
      if (X >= 0 && Y >= 0 && X < w && Y < h) d[i] = Math.min(d[i], d[Y * w + X] + s);
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (const [a, b, s] of [[-1, 0, 1], [0, -1, 1], [-1, -1, 1.414], [1, -1, 1.414]]) relax(y * w + x, x, y, a, b, s);
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) for (const [a, b, s] of [[1, 0, 1], [0, 1, 1], [1, 1, 1.414], [-1, 1, 1.414]]) relax(y * w + x, x, y, a, b, s);
    return d;
  };
  const land = fill(isles());
  const coast = far((i) => land[i * 4] > 127);
  const shelf = fill([SHELF]);
  const edge = far((i) => shelf[i * 4] <= 127);
  const noise = makeNoise(9);
  const degree = w / (BOX[2] - BOX[0]);
  const out = new Float32Array(w * h);
  for (let i = 0; i < out.length; i++) {
    if (land[i * 4] > 127) continue;
    const [x, y] = [i % w, Math.floor(i / w)];
    const n = 0.72 + 0.56 * noise(x / degree / 0.9 + 9, y / degree / 0.9, 3);
    // a narrow rim of shallow water round every island, and the wide shelf
    const rim = (coast[i] / degree / 0.16) * 120;
    const wide = edge[i] > 0 ? 10 + 72 * (coast[i] / (coast[i] + edge[i] * 1.4 + 1e-3)) * n * Math.min(1, coast[i] / degree / 0.7) ** 0.35 : 1e4;
    out[i] = Math.min(rim, wide, 400);
  }
  return out;
}

export interface SeaTimes {
  from: number;
  /** the sea goes down: from, to */
  fall: [number, number];
  singapore: number;
  names: number;
  to: number;
  /** earlier in the film, the same map shows how far the line of mothers would reach: from, to */
  line: [number, number];
}
/** Singapore to Kuala Lumpur is about 309 km in a straight line, and the line of mothers is 280 km long */
export const KL: [number, number] = [101.69, 3.14];
export const LINE_KM = 280;
/** kilometres between two places on the Earth */
export function between([lon1, lat1]: [number, number], [lon2, lat2]: [number, number]): number {
  const k = Math.PI / 180;
  const c = Math.sin(lat1 * k) * Math.sin(lat2 * k) + Math.cos(lat1 * k) * Math.cos(lat2 * k) * Math.cos((lon2 - lon1) * k);
  return 6371 * Math.acos(Math.min(1, c));
}
/** one degree of the map is 1 m wide in the scene; its middle is at 0, 0 */
export const onMap = (lon: number, lat: number, out = new THREE.Vector3(), y = 0): THREE.Vector3 => out.set(lon - (BOX[0] + BOX[2]) / 2, y, (BOX[1] + BOX[3]) / 2 - lat);

export function makeLowSea(ctx: FilmCtx, at: SeaTimes): FilmSet {
  const low = ctx.quality.name === 'low';
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050c16);
  const k = low ? 22 : 40;
  const [W, H] = [(BOX[2] - BOX[0]) * k, (BOX[3] - BOX[1]) * k];
  const depth = seaDepth(W, H);
  const px = new Uint8Array(W * H);
  for (let i = 0; i < px.length; i++) px[i] = Math.round(255 * Math.min(1, Math.sqrt(depth[i] / 400)));
  const map = new THREE.DataTexture(px, W, H, THREE.RedFormat);
  map.flipY = true;
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.unpackAlignment = 1;
  map.needsUpdate = true;
  const u = { map: { value: map }, sea: { value: 0 }, time: { value: 0 } };
  const table = new THREE.Mesh(
    new THREE.PlaneGeometry(BOX[2] - BOX[0], BOX[3] - BOX[1]).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform sampler2D map; uniform float sea, time; varying vec2 vUv; varying vec3 vW; ${NOISE}
        float deep(vec2 q){ float v = texture2D(map, q).r; return v * v * 400.0; }
        // hills: higher inland, and along the mountain chains of Sumatra and Java
        float hill(vec2 p){ return fbm(vec3(p * 1.7, 2.0)) * 0.6 + fbm(vec3(p * 5.0, 7.0)) * 0.3; }
        void main(){
          vec2 q = vW.xz; float d = deep(vUv + (vec2(fbm(vec3(q * 5.0, 1.0)), fbm(vec3(q * 5.0, 9.0))) - 0.5) * 0.0022);
          float dry = smoothstep(-0.9, 0.9, sea - d + 0.6);
          float old = 1.0 - smoothstep(0.2, 2.2, d);
          vec3 L = normalize(vec3(-0.6, 0.62, -0.45));
          float e = 0.03; float h0 = hill(q); vec3 n = normalize(vec3(-(hill(q + vec2(e, 0.0)) - h0), e * mix(3.2, 1.1, old), -(hill(q + vec2(0.0, e)) - h0)));
          float l = 0.35 + 0.95 * max(0.0, dot(n, L));
          vec3 forest = mix(vec3(0.045, 0.11, 0.03), vec3(0.12, 0.2, 0.05), fbm(vec3(q * 3.0, 4.0)));
          vec3 shelf = mix(vec3(0.17, 0.2, 0.065), vec3(0.33, 0.29, 0.13), fbm(vec3(q * 2.2, 6.0)));
          // rivers of the wide land wind towards its edges
          float r1 = abs(fbm(vec3(q * 0.55 + 3.0, 11.0)) - 0.5); float river = (1.0 - smoothstep(0.004, 0.013, r1)) * smoothstep(3.0, 9.0, d) * (1.0 - old);
          vec3 ground = mix(shelf, forest, max(old, 0.35 * smoothstep(0.5, 0.62, fbm(vec3(q * 1.1, 8.0))))) * l;
          ground = mix(ground, vec3(0.05, 0.16, 0.2), river * 0.85);
          float under = max(0.0, d - sea);
          float w0 = n3(vec3(q * 9.0, time * 0.35)) + n3(vec3(q * 17.0 + 4.0, time * 0.5)); 
          vec3 water = mix(vec3(0.05, 0.3, 0.34), vec3(0.008, 0.055, 0.12), 1.0 - exp(-under / 38.0)) * (0.92 + 0.08 * w0);
          vec3 v = normalize(cameraPosition - vW); vec3 wn = normalize(vec3((w0 - 1.0) * 0.05, 1.0, (n3(vec3(q * 11.0, time * 0.3)) - 0.5) * 0.08));
          water += vec3(1.0, 0.85, 0.6) * pow(max(0.0, dot(reflect(-L, wn), v)), 90.0) * 0.07 + vec3(0.07, 0.11, 0.16) * pow(abs(1.0 - max(0.0, v.y)), 3.0);
          float foam = (1.0 - smoothstep(0.0, 2.6, abs(under - 0.4))) * step(0.02, under) * 0.35;
          vec3 c = mix(water + foam * vec3(0.7, 0.8, 0.8), ground, dry);
          // the table sinks into the dark at its edges
          vec2 b = smoothstep(vec2(0.0), vec2(0.09), vUv) * smoothstep(vec2(0.0), vec2(0.09), 1.0 - vUv);
          gl_FragColor = vec4(mix(vec3(0.0015, 0.004, 0.009), c, b.x * b.y), 1.0);
        }`,
    }),
  );
  table.name = 'map';
  scene.add(table);
  const name = (text: string, lon: number, lat: number, width: number, colour = '#ffffff', y = 0.25, steady = 14): ReturnType<typeof words> => {
    const w = words([{ text, size: 84, colour }], width, { px: 640, glow: 1.4, turn: true, steady, depthTest: false, plate: false, shade: 0.55 });
    onMap(lon, lat, w.mesh.position, y);
    scene.add(w.mesh);
    return w;
  };
  const here = name('Singapore', SINGAPORE[0], SINGAPORE[1], 2.6, '#ffd98a', 1.05, 11);
  const others = [name('Sumatra', 101.2, -1.6, 3.4), name('Java', 110.2, -7.5, 3), name('Borneo', 114, 0.8, 3.4), name('Malay Peninsula', 101.6, 6.4, 4.2)];
  const town = name('Kuala Lumpur', KL[0], KL[1], 1.5, '#ffffff', 0.32, 4);
  const start = name('Singapore', SINGAPORE[0], SINGAPORE[1], 1.3, '#ffd98a', 0.32, 4);
  const ends = [SINGAPORE, KL].map(([lon, lat]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 18, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.7) }));
    onMap(lon, lat, m.position, 0.03);
    scene.add(m);
    return m;
  });
  const mothers = new Wires(1, 40, 9);
  scene.add(mothers.mesh);
  const [a, b] = [onMap(SINGAPORE[0], SINGAPORE[1], new THREE.Vector3(), 0.04), onMap(KL[0], KL[1], new THREE.Vector3(), 0.04)];
  const reach = LINE_KM / between(SINGAPORE, KL);
  const gold = new THREE.Color(1, 0.62, 0.16);
  const pin = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 10).translate(0, 0.35, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.7, 0.7) }));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14).translate(0, 0.72, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.1, 0.9) }));
  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.6), transparent: true, depthWrite: false }));
  pin.add(stick, ball, ripple);
  onMap(SINGAPORE[0], SINGAPORE[1], pin.position, 0.01);
  scene.add(pin);
  const glow = new THREE.Color(0.06, 0.1, 0.1);
  return {
    scene,
    glow,
    near: 0.05,
    far: 200,
    act(t) {
      u.time.value = t;
      const early = t < at.from - 1;
      const run = smooth(at.line[0] + 0.7, at.line[1] - 0.8, t);
      mothers.mesh.visible = early && run > 0;
      if (early) mothers.set(0, (q, out) => void out.lerpVectors(a, b, q * reach * run), gold, () => 1.2);
      ends.forEach((m) => (m.visible = early));
      start.show(early ? smooth(at.line[0] + 0.2, at.line[0] + 0.9, t) : 0);
      town.show(early ? smooth(at.line[0] + 0.9, at.line[0] + 1.7, t) : 0);
      // as low as when the shelf lay dry; the way it goes down is shown, not when
      u.sea.value = 88 * smooth(at.fall[0], at.fall[1], t);
      const s = early ? 0 : smooth(at.singapore, at.singapore + 0.7, t);
      pin.visible = s > 0.01;
      pin.scale.set(1, Math.max(0.01, s), 1);
      const w = (t * 0.7) % 1;
      ripple.scale.setScalar(0.08 + 0.42 * w);
      ripple.material.opacity = (1 - w) * 0.9;
      here.show(s);
      others.forEach((n, i) => n.show(early ? 0 : smooth(at.names + i * 0.25, at.names + i * 0.25 + 0.7, t)));
    },
    dispose: () => map.dispose(),
  };
}
