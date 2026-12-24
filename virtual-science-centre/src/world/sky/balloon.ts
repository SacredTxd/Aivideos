// The hot air balloon: a striped envelope of 2500 m³ (a round balloon of that size is about 17 m across), a frame with
// the burner, a wicker basket, the ropes that hold it on the ground, and the two things to pull: the burner's lever
// overhead and the red rope that opens the vent at the top. Its own space: the origin is on the ground under the basket.
import * as THREE from 'three';
import { merge, place, tint } from '../../core/geo';
import { damp, rng, TAU } from '../../core/math';
import { canvasTex } from '../../core/textures';
import type { Ctx } from '../../core/types';
import { Batch } from '../campus/base/kit';
import type { HallCtx } from '../hall';
import { NIGHT } from '../night';
import { BALLOON } from './layout';

/** the basket's floor, its rim, the frame the burner hangs in, and the mouth of the envelope, in metres above the ground */
export const BASKET = { floor: 0.14, rim: 1.12, half: 0.78, frame: 2.3, mouth: 4.7 };
/** the envelope's outline: radius and height, from the mouth to the top */
const OUTLINE: [number, number][] = [
  [1.75, 4.7], [2.35, 5.5], [3.35, 6.8], [4.6, 8.4], [5.95, 10.2], [7.1, 12.0], [7.95, 13.8], [8.35, 15.6], [8.2, 17.3], [7.5, 18.9], [6.25, 20.2], [4.6, 21.15], [3.0, 21.7],
];
/** the vent: a round panel in the top that the rope pulls down */
const VENT = { r: 3.0, y: 21.7 };
const GORES = 24;
const C = { red: 0xd9402f, orange: 0xf08a24, yellow: 0xf7c637, cream: 0xfbf3de, blue: 0x2b6fd1, navy: 0x1d3a73 };

/** The envelope: gores that bulge a little between their seams, in bands of colour that step round like stairs. */
function envelope(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(OUTLINE.map(([r, y]) => new THREE.Vector3(r, y, 0)));
  const rows = 26;
  const per = 4;
  const around = GORES * per;
  const profile = curve.getPoints(rows);
  const pos: number[] = [];
  const col: number[] = [];
  const at = (i: number, j: number): [number, number, number] => {
    const p = profile[i];
    const a = (j / around) * TAU;
    const bulge = 1 + 0.018 * Math.sin(((j % per) / per) * Math.PI) * Math.min(1, i / 4);
    return [Math.cos(a) * p.x * bulge, p.y, Math.sin(a) * p.x * bulge];
  };
  const bands = [C.navy, C.blue, C.cream, C.yellow, C.orange, C.red, C.red, C.orange, C.yellow, C.cream, C.blue, C.navy];
  const c = new THREE.Color();
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < around; j++) {
      const gore = Math.floor(j / per);
      // the bands climb one step from gore to gore and come down again: a zigzag round the balloon
      const step = gore % 6 < 3 ? gore % 6 : 6 - (gore % 6);
      const k = (i / rows) * bands.length + step * 0.55 - 0.8;
      c.setHex(bands[Math.max(0, Math.min(bands.length - 1, Math.floor(k)))]);
      const [a, b, d, e] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      // (looking at it from outside, the corners run anticlockwise)
      pos.push(...a, ...b, ...d, ...a, ...d, ...e);
      for (let n = 0; n < 6; n++) col.push(c.r, c.g, c.b);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

export interface Balloon {
  /** moved by whoever flies it; the basket's floor is BASKET.floor above its origin */
  readonly object: THREE.Group;
  /** the burner's lever and the end of the vent's rope: what the student takes hold of */
  readonly lever: THREE.Object3D;
  readonly cord: THREE.Object3D;
  /** where the forces are drawn from: the middle of the envelope and the basket */
  readonly middle: THREE.Object3D;
  readonly basket: THREE.Object3D;
  /** 0..1: how far each is pulled down */
  pull: { lever: number; cord: number };
  /** the burner is on */
  flame: boolean;
  flying: boolean;
  /** metres of rope to the ground, or null for none */
  rope: number | null;
  home(): void;
  update(dt: number, t: number, reducedMotion: boolean): void;
  dispose(): void;
}

export function buildBalloon(h: HallCtx): Balloon {
  const ctx: Ctx = h.ctx;
  const object = new THREE.Group();
  object.name = 'balloon';

  /* ---- the envelope ---- */
  const fabric = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0 });
  // lit from inside, the fabric glows in its own colours, most near the mouth
  const glow = { value: 0 };
  fabric.onBeforeCompile = (shader) => {
    shader.uniforms.uGlow = glow;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = position.y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow;\nvarying float vUp;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb * vec3(1.0, 0.62, 0.3) * uGlow * mix(1.0, 0.16, smoothstep(4.7, 19.0, vUp));');
  };
  fabric.customProgramCacheKey = () => 'balloon-fabric';
  const skin = new THREE.Mesh(envelope(), fabric);
  skin.name = 'envelope';
  skin.castShadow = true;
  const vent = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 5, 0, TAU, 0, Math.PI / 2).scale(VENT.r * 1.015, 0.5, VENT.r * 1.015), new THREE.MeshStandardMaterial({ color: C.navy, roughness: 0.62, side: THREE.DoubleSide }));
  vent.position.y = VENT.y - 0.02;
  // the dark skirt round the mouth, which the flame cannot burn
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(1.76, 1.58, 0.62, 48, 1, true).translate(0, BASKET.mouth - 0.28, 0), new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.8, side: THREE.DoubleSide }));
  const bag = new THREE.Group();
  // it leans about the frame, not about the ground
  const lean = new THREE.Group();
  lean.position.y = BASKET.frame;
  bag.position.y = -BASKET.frame;
  bag.add(skin, vent, skirt);
  lean.add(bag);
  object.add(lean);

  /* ---- basket, frame and burner ---- */
  const wicker = canvasTex(256, 256, (c, w) => {
    c.fillStyle = '#8a5a2c';
    c.fillRect(0, 0, w, w);
    const n = 16;
    const s = w / n;
    const R = rng(5);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const over = (x + y) % 2 === 0;
        const k = 150 + R() * 50;
        c.fillStyle = over ? `rgb(${k + 38},${k * 0.78},${k * 0.42})` : `rgb(${k * 0.72},${k * 0.5},${k * 0.27})`;
        if (over) c.fillRect(x * s + 0.5, y * s + s * 0.16, s - 1, s * 0.68);
        else c.fillRect(x * s + s * 0.3, y * s + 0.5, s * 0.4, s - 1);
      }
  }, { repeat: [1, 1] });
  const weave = new THREE.MeshStandardMaterial({ map: wicker, roughness: 0.85 });
  const H = BASKET.half;
  const wall = BASKET.rim - BASKET.floor;
  const walls: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.BoxGeometry(H * 2, wall, 0.06);
    const uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 4, uv.getY(k) * 2.6);
    walls.push(place(g, 0, BASKET.floor + wall / 2, H - 0.03).rotateY((i * Math.PI) / 2));
  }
  const paint = new Batch('balloon-paint', h.mats.paint, { uvScale: 2.6 });
  const steel = new Batch('balloon-steel', h.mats.steel, { uvScale: 2 });
  const basketBatch = new Batch('balloon-basket', weave);
  for (const g of walls) basketBatch.add(g, 0xffffff, 'keep');
  paint.box(H * 2, 0.08, H * 2, 0, BASKET.floor - 0.04, 0, 0x6b4a2b);
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) paint.box(0.09, 0.1, 0.09, x * (H - 0.05), 0.05, z * (H - 0.05), 0x3a2a1a);
  // the padded leather rim
  for (let i = 0; i < 4; i++) paint.add(place(new THREE.CapsuleGeometry(0.065, H * 2 - 0.06, 4, 10), 0, 0, 0, 0, 0, Math.PI / 2).translate(0, BASKET.rim + 0.02, H - 0.03).rotateY((i * Math.PI) / 2), 0x7a3b22);
  // the uprights, the burner's frame and the cables up to the mouth
  const F = 0.46;
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    paint.beam([x * (H - 0.06), BASKET.rim, z * (H - 0.06)], [x * F, BASKET.frame, z * F], 0.055, 0x8a5a2c);
    steel.beam([x * F, BASKET.frame, z * F], [x * 1.16, BASKET.mouth - 0.5, z * 1.16], 0.016, 0x4b525a);
    for (const y of [0.35, 0.8]) steel.box(0.03, 0.03, 0.02, x * (H - 0.25), y, z * (H + 0.012), 0x4b525a);
  }
  for (const s of [-1, 1]) {
    steel.beam([-F, BASKET.frame, s * F], [F, BASKET.frame, s * F], 0.045, 0x6a727c);
    steel.beam([s * F, BASKET.frame, -F], [s * F, BASKET.frame, F], 0.045, 0x6a727c);
  }
  steel.beam([-F, BASKET.frame, 0], [F, BASKET.frame, 0], 0.04, 0x6a727c);
  // the burner: two coils of pipe on a block, and the hoses down to the gas bottles in the corners
  for (const z of [-0.13, 0.13]) {
    steel.cyl(0.1, 0.12, 0.12, 0, BASKET.frame - 0.02, z, 0x8a929c, 14);
    for (let i = 0; i < 4; i++) steel.add(place(new THREE.TorusGeometry(0.118 - i * 0.006, 0.013, 6, 16), 0, BASKET.frame + 0.13 + i * 0.05, z, Math.PI / 2), 0xb08a52);
  }
  for (const [x, z] of [[1, 1], [-1, -1]]) {
    steel.cyl(0.14, 0.14, 0.62, x * (H - 0.24), BASKET.floor, z * (H - 0.24), 0xa7afb8, 16);
    steel.add(place(new THREE.SphereGeometry(0.14, 14, 6, 0, TAU, 0, Math.PI / 2), x * (H - 0.24), BASKET.floor + 0.62, z * (H - 0.24), 0, 0, 0, [1, 0.5, 1]), 0xa7afb8);
    paint.beam([x * (H - 0.24), BASKET.floor + 0.7, z * (H - 0.24)], [x * F, BASKET.frame - 0.04, z * F], 0.022, 0x20242a);
  }
  const basket = new THREE.Group();
  for (const b of [basketBatch, paint, steel]) {
    const mesh = b.build();
    if (mesh) basket.add(mesh);
  }
  object.add(basket);

  /* ---- the lever and the rope ---- */
  const red = new THREE.MeshStandardMaterial({ color: 0xe23a2a, roughness: 0.55, emissive: 0x5a0f08, emissiveIntensity: 0.5 });
  const lever = new THREE.Group();
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 8).translate(0, -0.17, 0), new THREE.MeshStandardMaterial({ color: 0x3a4048, roughness: 0.5, metalness: 0.5 }));
  const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.2, 4, 10).rotateZ(Math.PI / 2).translate(0, -0.36, 0), new THREE.MeshStandardMaterial({ color: 0xf2b21b, roughness: 0.45, emissive: 0x4a3000, emissiveIntensity: 0.5 }));
  lever.add(arm, bar);
  object.add(lever);
  const cord = new THREE.Group();
  const reach = VENT.y - 1.8;
  cord.add(new THREE.Mesh(merge([new THREE.CylinderGeometry(0.014, 0.014, reach, 6).translate(0, reach / 2, 0), new THREE.CapsuleGeometry(0.036, 0.16, 4, 10)]), red));
  object.add(cord);
  const LEVER_Y = BASKET.frame - 0.02;
  const CORD_Y = 1.72;

  /* ---- the flame ---- */
  const flameMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { time: ctx.time, on: { value: 0 } },
    vertexShader: `
      uniform float time; uniform float on; varying vec2 vAt; varying float vEdge;
      void main(){
        vAt = uv;
        vec3 p = position;
        float w = uv.y * uv.y;
        p.x += (sin(time * 21.0 + uv.y * 7.0) * 0.05 + sin(time * 37.0 + uv.y * 13.0) * 0.03) * w;
        p.z += (cos(time * 24.0 + uv.y * 8.0) * 0.05) * w;
        p.y *= on * (0.93 + 0.07 * sin(time * 30.0));
        p.xz *= 0.55 + 0.45 * on;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vec3 n = normalize(normalMatrix * vec3(normal.x, 0.0, normal.z));
        vEdge = abs(dot(n, normalize(-mv.xyz)));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float on; varying vec2 vAt; varying float vEdge;
      void main(){
        float y = vAt.y;
        vec3 c = mix(vec3(0.25, 0.5, 1.9), vec3(2.6, 1.25, 0.32), smoothstep(0.0, 0.22, y));
        c = mix(c, vec3(1.8, 0.42, 0.06), smoothstep(0.45, 1.0, y));
        float a = pow(abs(vEdge), 1.4) * smoothstep(1.0, 0.55, y) * smoothstep(0.0, 0.05, y);
        gl_FragColor = vec4(c * a * on, a * on);
      }`,
  });
  const flameShape = new THREE.LatheGeometry([[0.08, 0], [0.16, 0.22], [0.24, 0.7], [0.23, 1.3], [0.15, 1.9], [0.02, 2.5]].map(([r, y]) => new THREE.Vector2(r, y)), 16);
  const flames = new THREE.Group();
  for (const z of [-0.13, 0.13]) {
    const m = new THREE.Mesh(flameShape, flameMat);
    m.position.set(0, BASKET.frame + 0.3, z);
    m.renderOrder = 5;
    flames.add(m);
  }
  object.add(flames);

  /* ---- ropes: three to the pegs while it stands on its circle, one long one for the easy first go ---- */
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xd8c9a4, roughness: 0.9 });
  const stakes: THREE.BufferGeometry[] = [];
  const solid = (g: THREE.BufferGeometry, colour: number): THREE.BufferGeometry => {
    g.deleteAttribute('uv');
    return tint(g.toNonIndexed(), colour);
  };
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    const from = new THREE.Vector3(Math.sign(Math.cos(a)) * F, BASKET.frame, Math.sign(Math.sin(a)) * F);
    const to = new THREE.Vector3(Math.cos(a) * 4.6, 0.12, Math.sin(a) * 4.6);
    const d = to.clone().sub(from);
    const mid = from.clone().addScaledVector(d, 0.5);
    const rope = new THREE.CylinderGeometry(0.016, 0.016, d.length(), 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(mid.x, mid.y, mid.z);
    stakes.push(solid(rope, 0xd8c9a4), solid(place(new THREE.CylinderGeometry(0.03, 0.02, 0.36, 6), to.x, to.y, to.z, 0, 0, -Math.cos(a) * 0.4), 0xe23a2a));
  }
  const pegs = new THREE.Mesh(merge(stakes), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
  object.add(pegs);
  const long = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 6).translate(0, -0.5, 0), ropeMat);
  long.visible = false;
  object.add(long);

  const middle = new THREE.Object3D();
  middle.position.y = 14.6;
  const base = new THREE.Object3D();
  base.position.y = 0.6;
  object.add(middle, base);

  let on = 0;
  const pulled = { lever: 0, cord: 0 };
  const balloon: Balloon = {
    object,
    lever,
    cord,
    middle,
    basket: base,
    pull: { lever: 0, cord: 0 },
    flame: false,
    flying: false,
    rope: null,
    home() {
      balloon.flying = false;
      balloon.flame = false;
      balloon.rope = null;
      balloon.pull = { lever: 0, cord: 0 };
      object.position.set(BALLOON.x, 0, BALLOON.z);
      object.rotation.set(0, 0, 0);
    },
    update(dt, t, reducedMotion) {
      on += ((balloon.flame ? 1 : 0) - on) * damp(balloon.flame ? 14 : 9, dt);
      if (!balloon.flame && on < 0.01) on = 0;
      flameMat.uniforms.on.value = on;
      flames.visible = on > 0;
      glow.value = on * (0.32 + 1.0 * NIGHT.value) * (reducedMotion ? 1 : 0.92 + 0.08 * Math.sin(t * 27));
      pulled.lever += (balloon.pull.lever - pulled.lever) * damp(16, dt);
      pulled.cord += (balloon.pull.cord - pulled.cord) * damp(12, dt);
      lever.position.set(0.0, LEVER_Y - pulled.lever * 0.14, 0.3);
      cord.position.set(-0.38, CORD_Y - pulled.cord * 0.4, 0.3);
      vent.position.y = VENT.y - 0.02 - pulled.cord * 0.9;
      vent.scale.setScalar(1 - pulled.cord * 0.12);
      pegs.visible = !balloon.flying;
      // it stirs a little in the wind on the ground, less in the air, where it drifts with the wind
      const k = (balloon.flying ? 0.35 : 1) * (reducedMotion ? 0.3 : 1);
      lean.rotation.z = (-0.028 + Math.sin(t * 0.5) * 0.016 + Math.sin(t * 0.83 + 1) * 0.008) * k;
      lean.rotation.x = Math.sin(t * 0.41 + 2) * 0.014 * k;
      long.visible = balloon.rope !== null && object.position.y > 0.05;
      if (long.visible) long.scale.y = object.position.y;
    },
    dispose() {
      wicker.dispose();
    },
  };
  balloon.home();
  return balloon;
}
