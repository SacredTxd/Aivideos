// The two caves of the film. In the first, on the island of Muna beside Sulawesi, somebody presses a hand against the rock and
// blows paint round it. In the second, long before, early humans sit round a fire at the mouth of a cave in South Africa.
import * as THREE from 'three';
import { rng, smooth, TAU } from '../../core/math';
import { makeNoise } from '../../world/campus/base/kit';
import { chance, mix, swell, type FilmSet } from '../kit/cutting';
import { NOISE } from '../kit/glsl';
import { dust, stars } from '../kit/points';
import type { FilmCtx } from '../types';
import { stone } from './africa';
import { figure, type Figure } from './figure';
import type { Cast } from './people';

const noise = makeNoise(1961);

/* ---- the picture of a hand ---- */
/** the outline of a right hand with its fingers spread, seen from its back, in units of its own length: wrist at 0, 0, middle finger up */
const HAND: [number, number, number, number, number, number][] = [
  // x, y, x2, y2, radius at both ends
  [0, 0.27, 0, 0.36, 0.2, 0.19], [0, -0.35, 0, 0.12, 0.125, 0.14],
  [-0.12, 0.48, -0.2, 0.86, 0.052, 0.042], [-0.035, 0.52, -0.045, 0.98, 0.054, 0.043], [0.055, 0.5, 0.105, 0.92, 0.052, 0.041], [0.13, 0.44, 0.25, 0.76, 0.046, 0.036],
  [-0.13, 0.2, -0.34, 0.5, 0.068, 0.047],
];
/** paint one stencil: a cloud of sprayed colour with the shape of a hand left free */
function stencil(c: CanvasRenderingContext2D, x: number, y: number, size: number, turn: number, right: boolean, colour: [number, number, number], strength: number, seed: number): void {
  const r = rng(seed);
  const n = Math.ceil(size * 3.4);
  const off = document.createElement('canvas');
  off.width = off.height = n;
  const o = off.getContext('2d')!;
  o.translate(n / 2, n * 0.62);
  const S = size;
  // the breath of paint: thousands of fine drops, thickest near the hand
  const [cr, cg, cb] = colour;
  for (let i = 0; i < 26; i++) {
    const a = r() * TAU;
    const d = S * (0.15 + 0.42 * r());
    const [gx, gy, gr] = [Math.cos(a) * d * 0.8, -S * 0.42 + Math.sin(a) * d, S * (0.32 + 0.3 * r())];
    const g = o.createRadialGradient(gx, gy, 0, gx, gy, gr);
    g.addColorStop(0, `rgba(${cr},${cg},${cb},${0.2 * strength})`);
    g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
    o.fillStyle = g;
    o.fillRect(-n, -n, n * 2, n * 2);
  }
  for (let i = 0; i < 1500; i++) {
    const a = r() * TAU;
    const d = S * (0.2 + 0.95 * Math.pow(r(), 0.8));
    o.fillStyle = `rgba(${cr * (0.7 + 0.5 * r())},${cg * (0.7 + 0.5 * r())},${cb * (0.7 + 0.5 * r())},${0.5 * strength * (1 - d / (S * 1.25))})`;
    o.beginPath();
    o.arc(Math.cos(a) * d * 0.85, -S * 0.42 + Math.sin(a) * d, S * (0.004 + 0.011 * r()), 0, TAU);
    o.fill();
  }
  // where the hand was, the rock stays bare
  o.globalCompositeOperation = 'destination-out';
  o.filter = `blur(${Math.max(0.6, S * 0.012)}px)`;
  o.fillStyle = o.strokeStyle = '#000';
  o.lineCap = 'round';
  for (const [x1, y1, x2, y2, r1, r2] of HAND)
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      o.beginPath();
      o.arc(mix(x1, x2, u) * S * (right ? 1 : -1), -mix(y1, y2, u) * S, mix(r1, r2, u) * S, 0, TAU);
      o.fill();
    }
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.drawImage(off, -n / 2, -n * 0.62);
  c.restore();
}

export interface CaveTimes {
  /** the paint is blown: from, to; the hand goes away */
  spray: [number, number];
  away: number;
  /** the film comes back to the cave */
  again: number;
  /** the wall is full of hands */
  many: number;
  /** the face of the painter */
  face: number;
  /** a hand of today, and when it is taken down again */
  yours: number;
  lower: number;
  to: number;
}
/** where the first hand is on the wall: 1.45 m up. The wall faces -z, so that who stands before it looks along +z */
export const MARK = new THREE.Vector3(0, 1.45, 0);

/** the rock of the wall: how far it comes out towards the room */
const bulge = (x: number, y: number): number => {
  const d = Math.hypot(x, (y - 1.5) * 1.1);
  return 0.55 * (noise(x * 0.42 + 9, y * 0.5 + 3, 4) - 0.5) * smooth(0.5, 2.6, d) + 0.05 * (noise(x * 2.6 + 3, y * 2.6, 3) - 0.5) * smooth(0.12, 0.5, d) + 0.012 * (noise(x * 13, y * 13, 2) - 0.5) + 0.16 * smooth(1.2, 6, d) * d * 0.45;
};

export function makeCave(ctx: FilmCtx, cast: Cast, at: CaveTimes): FilmSet {
  const low = ctx.quality.name === 'low';
  const calm = ctx.reducedMotion;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030202);
  scene.fog = new THREE.FogExp2(0x050302, 0.05);

  /* ---- the painted wall: two pictures, the first hand and the many ---- */
  const N = low ? 1024 : 2048;
  const WIDE = 5.2;
  const board = (draw: (c: CanvasRenderingContext2D, px: number) => void, size: number, wide: number): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const c = canvas.getContext('2d')!;
    draw(c, size / wide);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const RED: [number, number, number] = [112, 34, 20];
  // seen from the room, +x of the wall is on the left: the picture is turned round for it
  const one = board((c, k) => stencil(c, c.canvas.width / 2, c.canvas.height / 2 + 0.09 * k, 0.18 * k, 0.05, false, RED, 1, 7), low ? 512 : 1024, 1);
  const crowd: [number, number, number, number][] = [];
  const many = board((c, k) => {
    const r = rng(29);
    const dyes: [number, number, number][] = [RED, [84, 26, 18], [150, 78, 30], [44, 30, 26], [128, 48, 30], [96, 60, 34]];
    for (let i = 0; i < 900 && crowd.length < 58; i++) {
      const [x, y] = [(r() - 0.5) * WIDE * 0.9, (r() - 0.5) * 2.6];
      const size = 0.105 + 0.1 * r();
      if (Math.hypot(x, y) < 0.36 || crowd.some(([a, b, s]) => Math.hypot(a - x, b - y) < (s + size) * 0.86)) continue;
      crowd.push([x, y, size, r()]);
      stencil(c, c.canvas.width / 2 - x * k, c.canvas.height / 2 - y * k, size * k, (r() - 0.5) * 1.1, r() < 0.35, dyes[Math.floor(r() * dyes.length)], 0.8 + 0.4 * r(), 100 + i);
    }
  }, N, WIDE);
  const u = { one: { value: one }, many: { value: many }, k: { value: 0 }, all: { value: 0 }, wide: { value: WIDE } };
  const wallMat = new THREE.MeshStandardMaterial({ roughness: 0.92, color: 0xffffff });
  wallMat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}\nuniform sampler2D one, many; uniform float k, all, wide; varying vec3 vWp;`)
      .replace(
        '#include <color_fragment>',
        `{ vec2 q = vWp.xy; float a = fbm(vec3(q * 1.3, 2.0)), b = fbm(vec3(q * 6.0, 5.0)), c = n3(vec3(q * 60.0, 1.0));
          vec3 rock = mix(vec3(0.3, 0.215, 0.135), vec3(0.56, 0.44, 0.31), a * 0.75 + b * 0.45); rock = mix(rock, vec3(0.62, 0.55, 0.45), smoothstep(0.56, 0.75, fbm(vec3(q * vec2(3.0, 0.7), 9.0))) * 0.7);
          rock *= 0.72 + 0.4 * b + 0.16 * c; float grain = 0.6 + 0.65 * c;
          vec2 m = (q - vec2(${MARK.x.toFixed(2)}, ${MARK.y.toFixed(2)}));
          // painted places are told in straight colour, as pigment on the rock
          vec2 w1 = vec2(0.5 - m.x, 0.5 + m.y); vec2 w2 = vec2(0.5 - m.x / wide, 0.5 + m.y / wide);
          vec4 p1 = texture2D(one, w1) * step(abs(m.x), 0.5) * step(abs(m.y), 0.5); vec4 p2 = texture2D(many, w2) * step(abs(m.x), wide * 0.5) * step(abs(m.y), wide * 0.5);
          float k1 = clamp(p1.a * 1.5 * grain, 0.0, 1.0) * smoothstep(0.0, 1.0, k * 1.5 - 0.5 * n3(vec3(q * 26.0, 3.0)));
          float far_ = length(m); float k2 = clamp(p2.a * 1.45 * grain, 0.0, 1.0) * smoothstep(far_ * 0.28 - 0.04, far_ * 0.28 + 0.12, all * 1.1);
          rock = mix(rock, p2.rgb / max(p2.a, 0.02) * (0.3 + 0.55 * b), k2 * 0.86); rock = mix(rock, p1.rgb / max(p1.a, 0.02) * (0.3 + 0.55 * b), k1 * 0.92);
          diffuseColor.rgb = rock; }`,
      )
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 q = vec3(vWp.xy * 9.0, 1.0); float o = fbm(q); vec3 g = vec3(fbm(q + vec3(0.1, 0.0, 0.0)) - o, fbm(q + vec3(0.0, 0.1, 0.0)) - o, 0.0); vec3 q2 = vec3(vWp.xy * 46.0, 4.0); float o2 = fbm(q2); g += 0.35 * vec3(fbm(q2 + vec3(0.2, 0.0, 0.0)) - o2, fbm(q2 + vec3(0.0, 0.2, 0.0)) - o2, 0.0); normal = normalize(normal - 1.6 * (viewMatrix * vec4(g, 0.0)).xyz); }`);
  };
  const [nx, ny] = low ? [110, 80] : [220, 150];
  const wall = new THREE.PlaneGeometry(13, 8.4, nx, ny);
  const wp = wall.attributes.position;
  for (let i = 0; i < wp.count; i++) {
    // turned to face -z: x changes sides
    const [x, y] = [-wp.getX(i), wp.getY(i) + 3.4];
    wp.setXYZ(i, x, y, -bulge(x, y) + bulge(0, MARK.y));
  }
  wall.computeVertexNormals();
  const rock = new THREE.Mesh(wall, wallMat);
  rock.receiveShadow = true;
  rock.name = 'painted wall';
  scene.add(rock);

  /* ---- the rest of the cave: a rough hollow behind the camera, and its floor ---- */
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x75604a, roughness: 0.96, side: THREE.DoubleSide });
  const hollow = new THREE.SphereGeometry(6.2, low ? 50 : 90, low ? 30 : 56);
  const hp = hollow.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const [x, y, z] = [hp.getX(i), hp.getY(i), hp.getZ(i)];
    const k = 1 + 0.34 * (noise(x * 0.5 + 11, y * 0.6 + z * 0.45 + 5, 4) - 0.5);
    hp.setXYZ(i, x * 1.15 * k, Math.max(-0.02, y * 0.62 * k + 1.2) + 0.09 * noise(x * 1.2 + 3, z * 1.2, 3), z * k - 5.2);
  }
  hollow.computeVertexNormals();
  const shell = new THREE.Mesh(hollow, shellMat);
  shell.receiveShadow = true;
  shell.name = 'cave';
  scene.add(shell);

  /* ---- who stands there ---- */
  const painter = figure(cast.sapiens);
  const guest = figure(cast.student);
  scene.add(painter.object, guest.object);
  // a torch wedged in the rocks, and a lamp from the other side
  const torch = new THREE.SpotLight(0xffc48c, 30, 14, 1.15, 0.7, 1.7);
  torch.position.set(1.25, 1.95, -0.95);
  torch.target.position.set(-0.25, 1.35, -0.25);
  torch.shadow.camera.near = 0.2;
  scene.add(torch.target);
  torch.castShadow = true;
  torch.shadow.mapSize.set(low ? 512 : 1024, low ? 512 : 1024);
  torch.shadow.bias = -0.002;
  torch.shadow.normalBias = 0.02;
  torch.shadow.radius = 4;
  const soft = new THREE.PointLight(0xffc590, 3, 16, 1.6);
  soft.position.set(0.5, 2.3, -2.5);
  scene.add(torch, soft, new THREE.HemisphereLight(0x9a8a7c, 0x453528, 1.3));
  const spray = dust({
    count: low ? 700 : 2200,
    seed: 3,
    solid: true,
    uniforms: { on: { value: 0 }, mouth: { value: new THREE.Vector3() }, goal: { value: MARK.clone() } },
    head: 'uniform float on; uniform vec3 mouth, goal;',
    move: `float a = fract(r.x + time * (1.5 + r.w)); vec3 to = goal + vec3((r.y - 0.5) * 0.46, (r.z - 0.42) * 0.5, 0.0); p = mix(mouth, to, a) + vec3(0.0, -0.05 * a * a, 0.0); s = mix(0.0016, 0.0042, a) * (0.5 + r2.x); if (r2.y > on || a > 0.97) s = 0.0; c = vec3(0.42, 0.1, 0.045) * (0.5 + 0.8 * r2.z);`,
    least: 1.1,
    most: 6,
  });
  scene.add(spray);
  const sprayU = (spray.material as THREE.ShaderMaterial).uniforms;
  const glow = new THREE.Color(0.2, 0.1, 0.04);
  const mouth = new THREE.Vector3();
  return {
    scene,
    glow,
    near: 0.03,
    far: 60,
    warm: at.spray[0] + 1,
    act(t) {
      const flick = calm ? 1 : 0.9 + 0.07 * Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1) + 0.05 * Math.sin(t * 13.7 + 2);
      const back = t >= at.again - 1;
      const day = smooth(at.many - 0.5, at.many + 2.5, t);
      torch.intensity = (back ? mix(10, 13, day) : 14) * flick;
      soft.intensity = back ? mix(2, 7, day) : 3.2;
      // some light for the face
      const face = back ? 0 : smooth(at.face - 1.6, at.face + 0.8, t);
      soft.position.set(mix(0.5, 0.75, face), mix(2.3, 1.75, face), mix(-2.5, -0.35, face));
      soft.intensity += 2.2 * face;
      u.k.value = back ? 1 : smooth(at.spray[0] + 0.2, at.spray[1], t);
      u.all.value = back ? smooth(at.many, at.many + 5.5, t) : 0;
      const blow = back ? 0 : swell(at.spray[0], at.spray[0] + 0.3, at.spray[1] - 0.4, at.spray[1], t) * (0.35 + 0.65 * smooth(-0.35, 0.2, Math.sin((t - at.spray[0]) * 3.4 + 1.2)));
      /* the painter */
      painter.object.visible = !back;
      if (!back) {
        const off = smooth(at.away, at.away + 1.3, t);
        // a step back, to look at it
        const step = smooth(at.away + 0.7, at.away + 3.2, t);
        painter.pose({
          x: mix(-0.315, -0.62, step), y: 0.02, z: mix(-0.58, -0.86, step), yaw: mix(0.12, 0.62, step), t, bend: 0.05 + 0.07 * blow - 0.04 * step, turn: mix(0.32, 0.14, step) + 0.42 * smooth(at.face + 2.6, at.face + 4.2, t), nod: mix(0.05, 0.0, step), tilt: 0.06 * (1 - step), jaw: 0.06 * blow + 0.03 * (1 - step),
          left: step < 0.98 ? { at: { x: 0.225 - 0.02 * off, y: mix(1.33, 0.92, smooth(0.1, 1, step)), z: mix(mix(0.515, 0.4, off), 0.2, step) }, elbow: { x: mix(0.15, 0.6, step), y: -1, z: -0.3 }, fingers: { x: 0.02, y: mix(1, -0.6, step), z: mix(0.02, 0.6, smooth(0, 0.6, step)) }, palm: { x: mix(0, -0.7, step), y: 0, z: 1 - 0.8 * step } } : { at: { x: 0.205, y: 0.92, z: 0.2 }, elbow: { x: 0.6, y: -1, z: -0.3 }, fingers: { x: 0.02, y: -0.6, z: 0.6 }, palm: { x: -0.7, y: 0, z: 0.2 } },
          right: [0.5 - 0.42 * step, 0.18, mix(1.5, 0.35, step)],
        });
        painter.place('head', { x: 0, y: -0.01, z: 0.115 }, mouth);
      }
      spray.visible = blow > 0.01;
      sprayU.on.value = blow;
      sprayU.time.value = t;
      (sprayU.mouth.value as THREE.Vector3).copy(mouth);
      /* a hand of today, held up before the old ones without touching them, as whoever is watching would see their own */
      const up = smooth(at.yours - 0.9, at.yours + 1.1, t) * (1 - smooth(at.lower, at.lower + 1.3, t));
      guest.object.visible = back && up > 0;
      if (guest.object.visible) {
        // the picture is taken from where the head is
        guest.head.scale.setScalar(0.001);
        guest.pose({ x: -0.09, y: 0, z: -0.95, yaw: 0.02, t, left: { at: { x: mix(0.26, 0.2, up), y: mix(0.8, 1.35, up) + 0.004 * Math.sin(t * 1.1), z: mix(0.2, 0.47, up) }, elbow: { x: 0.5, y: -1, z: -0.2 }, fingers: { x: -0.04, y: 1, z: mix(0.8, 0.05, up) }, palm: { x: 0.05, y: 0, z: 1 } }, right: [0.02, 0.12, 0.2] });
      }
      glow.setRGB(0.24, 0.12, 0.05).multiplyScalar(0.7 * flick);
    },
  };
}

/* ---- the fire ---- */
export function makeFire(ctx: FilmCtx, cast: Cast): FilmSet {
  const low = ctx.quality.name === 'low';
  const calm = ctx.reducedMotion;
  const scene = new THREE.Scene();
  // the night outside: a little light left low in the sky, and dark hills
  const night = new THREE.Mesh(
    new THREE.SphereGeometry(600, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vD; ${NOISE} void main(){ vec3 d = normalize(vD); float h = max(0.0, d.y); vec3 c = mix(vec3(0.1, 0.17, 0.3), vec3(0.012, 0.024, 0.07), smoothstep(0.0, 0.5, h)); c += vec3(0.1, 0.075, 0.06) * exp(-h * 14.0); float way = exp(-pow(abs((d.x * 0.62 + d.y * 0.7 - 0.36) / 0.16), 2.0)); c += vec3(0.07, 0.075, 0.1) * way * (0.3 + fbm(d * 7.0)); float hill = 0.035 + 0.05 * fbm(vec3(d.x * 3.0, 2.0, d.z * 3.0)); c = mix(vec3(0.006, 0.009, 0.014), c, smoothstep(hill - 0.002, hill + 0.002, d.y)); gl_FragColor = vec4(c, 1.0); }`,
    }),
  );
  night.renderOrder = -10;
  night.name = 'night';
  scene.add(night);
  const sky = stars({ radius: 300, from: { lat: -27.8, sidereal: 265 }, faint: low ? 900 : 2600, bright: 1.5 });
  scene.add(sky);
  // a wide vault of rock over the figures. The side the camera looks to is open: its edge is cut in the shader, so that it is ragged, not jagged
  const vault = new THREE.SphereGeometry(7, low ? 60 : 110, low ? 40 : 70);
  const p = vault.attributes.position;
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = 1 + 0.36 * (noise(x * 0.42 + 21, y * 0.6 + z * 0.4 + 9, 5) - 0.5);
    p.setXYZ(i, x * 1.1 * k, Math.max(0, y * 0.55 * k + 0.1) + 0.12 * noise(x * 0.9 + 9, z * 0.9 + 4, 3), z * k * 0.82);
    const b = 0.6 + 0.7 * noise(x * 1.6 + 4, y * 1.6 + z * 1.4, 4);
    c.set([0.42 * b, 0.32 * b, 0.23 * b], i * 3);
  }
  vault.setAttribute('color', new THREE.BufferAttribute(c, 3));
  vault.computeVertexNormals();
  const rock = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, side: THREE.DoubleSide });
  rock.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}\nvarying vec3 vWp;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float e = length(vec2(vWp.x / 3.9, max(0.0, vWp.y - 0.25) / 2.35)) + 0.34 * (fbm(vec3(vWp.xy * 0.9, 3.0)) - 0.5) + 0.12 * (fbm(vec3(vWp.xy * 4.0, 7.0)) - 0.5);
          if (vWp.z < -1.6 && vWp.y > 0.16 + 0.12 * fbm(vec3(vWp.xz * 1.5, 1.0)) && e < 1.0) discard;
          // the edge of the rock takes a little of the light of the night
          diffuseColor.rgb *= 0.7 + 0.6 * fbm(vWp * 3.0); if (vWp.z < -1.6) diffuseColor.rgb *= mix(0.45, 1.0, smoothstep(1.0, 1.16, e)); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 q = vWp * 3.4; float o = fbm(q); vec3 g = vec3(fbm(q + vec3(0.1, 0.0, 0.0)) - o, fbm(q + vec3(0.0, 0.1, 0.0)) - o, fbm(q + vec3(0.0, 0.0, 0.1)) - o); normal = normalize(normal - 1.8 * (viewMatrix * vec4(g, 0.0)).xyz); }`);
  };
  const cave = new THREE.Mesh(vault, rock);
  cave.receiveShadow = true;
  cave.name = 'cave';
  scene.add(cave);
  const outside = new THREE.Mesh(new THREE.CircleGeometry(260, 60).rotateX(-Math.PI / 2).translate(0, -0.15, 0), new THREE.MeshLambertMaterial({ color: 0x1b221f }));
  scene.add(outside, new THREE.HemisphereLight(0x52699a, 0x2a1c12, 1.5));

  /* ---- the fire itself: tongues of flame that always face the camera, sparks, and glowing wood ---- */
  const wood = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + chance(i) * 0.5;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.62, 9, 6).rotateZ(Math.PI / 2 - 0.32).rotateY(a), new THREE.MeshStandardMaterial({ color: 0x2c1d12, roughness: 1, emissive: 0xff3c08, emissiveIntensity: 0.35 }));
    log.position.set(Math.cos(a) * 0.17, 0.09, -Math.sin(a) * 0.17);
    log.castShadow = false;
    wood.add(log);
    const s = stone(0.075 + 0.03 * chance(i + 7), 50 + i, [1, 0.75, 1], 0x6f6355, 0.12);
    s.position.set(Math.cos(a + 0.3) * 0.47, 0.03, Math.sin(a + 0.3) * 0.47);
    wood.add(s);
  }
  wood.position.set(0, 0.03, 0);
  scene.add(wood);
  const fu = { time: { value: 0 } };
  const flames = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0),
    new THREE.ShaderMaterial({
      uniforms: fu,
      vertexShader: 'uniform float time; varying vec2 vQ; varying float vI; void main(){ vQ = uv; vec4 o = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); vI = o.x * 31.0 + o.z * 17.0; vec4 e = viewMatrix * o; float h = length(instanceMatrix[1].xyz) * (0.85 + 0.2 * sin(time * 6.0 + vI)); e.x += position.x * length(instanceMatrix[0].xyz); e.y += position.y * h; gl_Position = projectionMatrix * e; }',
      fragmentShader: `uniform float time; varying vec2 vQ; varying float vI; ${NOISE}
        void main(){ vec2 q = vec2(vQ.x * 2.0 - 1.0, vQ.y); float n = fbm(vec3(q.x * 1.6 + vI, q.y * 2.2 - time * 1.9, time * 0.5 + vI)); q.x += (n - 0.5) * 0.9 * q.y; float w = 0.62 * (1.0 - q.y) * smoothstep(-0.05, 0.22, q.y) + 0.05; float d = 1.0 - smoothstep(w * 0.35, w, abs(q.x)); d *= smoothstep(1.0, 0.55, q.y + (n - 0.5) * 0.7); vec3 c = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.72, 0.28), d * (1.1 - q.y * 0.8)); gl_FragColor = vec4(c * d * 1.25, 1.0); }`,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
    7,
  );
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 7; i++) flames.setMatrixAt(i, m4.makeScale(0.42 - 0.02 * i, 0.72 - 0.05 * i, 1).setPosition(i ? Math.cos(i * 2.4) * 0.13 : 0, 0.07, i ? Math.sin(i * 2.4) * 0.13 : 0));
  flames.frustumCulled = false;
  scene.add(flames);
  const sparks = dust({ count: low ? 60 : 130, seed: 9, move: `float a = fract(r.x + time * (0.12 + 0.12 * r.w)); p = vec3((r.y - 0.5) * 0.3, 0.2 + a * 2.6, (r.z - 0.5) * 0.3) + vec3(sin(a * 9.0 + r2.x * 30.0), 0.0, cos(a * 8.0 + r2.y * 30.0)) * 0.22 * a; s = 0.007 * (1.0 - a); c = vec3(3.0, 1.1, 0.25) * (1.0 - a);`, least: 1.1, most: 8 });
  scene.add(sparks);
  const lamp = new THREE.PointLight(0xffa662, 20, 20, 1.75);
  lamp.position.set(0, 0.62, 0);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(low ? 512 : 1024, low ? 512 : 1024);
  lamp.shadow.bias = -0.003;
  lamp.shadow.normalBias = 0.03;
  scene.add(lamp);

  /* ---- those who sit round it ---- */
  const folk: { f: Figure; a: number; d: number; kind: number }[] = [
    { f: figure(cast.sitter), a: 2.45, d: 1.02, kind: 0 },
    { f: figure(cast.cook), a: -2.35, d: 1.0, kind: 1 },
    { f: figure(cast.sitter), a: 3.25, d: 1.25, kind: 2 },
    { f: figure(cast.cook), a: -1.25, d: 1.12, kind: 3 },
  ];
  for (const { f } of folk) scene.add(f.object);
  // food on a stick
  const spit = new THREE.Group();
  spit.add(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.95, 8).translate(0, 0.475, 0), new THREE.MeshStandardMaterial({ color: 0x4a3420, roughness: 1 })));
  const root = stone(0.045, 71, [0.85, 1.5, 0.85], 0x8c5a34, 0.05);
  root.position.y = 0.9;
  spit.add(root);
  scene.add(spit);
  const glow = new THREE.Color();
  const v = new THREE.Vector3();
  const tip = new THREE.Vector3(0.1, 0.52, -0.1);
  return {
    scene,
    glow,
    near: 0.05,
    far: 700,
    act(t) {
      const flick = calm ? 1 : 0.86 + 0.1 * Math.sin(t * 8.3) * Math.sin(t * 5.1 + 1) + 0.07 * Math.sin(t * 12.9 + 2);
      lamp.intensity = 21 * flick;
      lamp.position.x = calm ? 0 : 0.03 * Math.sin(t * 7);
      fu.time.value = calm ? t * 0.5 : t;
      ((sky.material as THREE.ShaderMaterial).uniforms.time as THREE.IUniform<number>).value = t;
      ((sparks.material as THREE.ShaderMaterial).uniforms.time as THREE.IUniform<number>).value = t;
      folk.forEach(({ f, a, d, kind }, i) => {
        const warm = kind === 1;
        const roast = kind === 0;
        const lean = 0.03 * Math.sin(t * 0.6 + i * 2);
        f.pose({
          x: Math.sin(a) * d, y: 0.06, z: Math.cos(a) * d, yaw: a + Math.PI, t, sink: 0.89, bend: 0.36 + lean, tip: 0.08, open: 0.3, nod: 0.12, turn: 0.25 * Math.sin(t * 0.37 + i * 1.9),
          feet: { left: [0.17, 0, 0.42 + 0.04 * (i % 2), 0.02], right: [-0.16, 0, 0.47, 0.02] },
          left: warm ? { at: { x: 0.13, y: 0.56 + 0.012 * Math.sin(t), z: 0.52 }, fingers: { x: -0.1, y: 0.55, z: 0.8 }, palm: { x: -0.1, y: -0.75, z: 0.6 } } : { at: { x: 0.12, y: 0.49, z: 0.36 }, fingers: { x: -0.9, y: 0, z: 0.4 }, palm: { x: 0, y: -1, z: 0 } },
          right: warm ? { at: { x: -0.13, y: 0.55 + 0.012 * Math.sin(t + 1), z: 0.52 }, fingers: { x: 0.1, y: 0.55, z: 0.8 }, palm: { x: 0.1, y: -0.75, z: 0.6 } } : roast ? { at: { x: -0.2, y: 0.52, z: 0.4 }, fingers: { x: 0.3, y: -0.1, z: 0.9 }, palm: { x: 0.7, y: -0.5, z: 0 } } : { at: { x: -0.12, y: 0.47, z: 0.38 }, fingers: { x: 0.9, y: 0, z: 0.4 }, palm: { x: 0, y: -1, z: 0 } },
        });
      });
      folk[0].f.palm('R', v, 0.02, 0.07);
      spit.position.copy(v);
      spit.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tip.clone().sub(v).normalize());
      glow.setRGB(0.3, 0.14, 0.05).multiplyScalar(0.7 * flick);
    },
  };
}
