// The Moon yard: a plinth of grey, cratered ground in front of a tall picture of the black sky over the Moon,
// with a model lander on it, for the game "Moon landing". It stands against the south bank of the bowl, facing
// north towards the foot of the deck's south ramp. The ground, the frame and the console go into the hall's
// batches; the picture, the lander and the thrust lever are one draw call each.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../core/geo';
import { rng } from '../../core/math';
import { BODY } from '../campus/base/signs';
import type { Batches } from '../hall';
import { MOON } from './layout';

export interface MoonRig {
  /** the yard's own space: its origin is the landing spot, x to the right of someone who looks at the picture, y up from the ground, z towards them */
  root: THREE.Object3D;
  lander: THREE.Object3D;
  /** the plume under the engine: 0 off to 1 full */
  setPlume(power: number): void;
  /** the lander's feet above the ground, in metres of the real thing */
  setHeight(metres: number): void;
  /** how a height in metres of the real thing is drawn, in metres of the yard */
  yOf(metres: number): number;
  /** what the hand takes hold of, and the lever's place: 0 at the bottom to 1 at the top */
  knob: THREE.Object3D;
  setLever(at: number): void;
  /** metres that the knob travels, straight up */
  travel: number;
  /** the middle of the lander above its feet, and its height, in metres of the yard */
  body: number;
}

/** metres of the yard for one metre of height, and the top of the plinth */
const SCALE = 1 / 22;
const TOP = 0.36;
const W = 6.8;
const DEPTH = 4.6;
const BACK = -2.35;
const SKY = 5.1;
const LAMP = { x: 2.55, y: 4.7, z: 1.9 };
const CONSOLE = { x: 1.95, z: 2.6, low: 0.72, high: 1.62 };
const GREY = 0xa3a099;

/** Bumps and craters of the ground, in metres, round the landing spot (which is level). */
function relief(x: number, z: number): number {
  let y = Math.sin(x * 2.1 + z * 1.3) * 0.018 + Math.sin(x * 4.7 - z * 3.9) * 0.012;
  for (const [cx, cz, r, d] of [[-2.1, 0.9, 0.62, 0.11], [1.9, -0.9, 0.8, 0.13], [-1.6, -1.35, 0.42, 0.08], [2.55, 1.0, 0.36, 0.07], [0.95, 1.6, 0.3, 0.05], [-2.9, -0.5, 0.34, 0.06], [-0.9, 1.75, 0.22, 0.04]]) {
    const q = Math.hypot(x - cx, z - cz) / r;
    // a bowl with a raised rim that dies away outside it
    if (q < 1) y += -d + d * 1.35 * q * q;
    else if (q < 1.8) y += d * 0.35 * (1 - (q - 1) / 0.8) ** 2;
  }
  return y * Math.min(1, Math.max(0, (Math.hypot(x, z) - 0.55) / 0.5));
}

export function buildMoonYard(b: Batches, colliders: THREE.BufferGeometry[]): { object: THREE.Object3D; rig: MoonRig; lamp: THREE.Vector3; dispose(): void } {
  const root = new THREE.Group();
  root.name = 'rocket-moon';
  root.position.set(MOON.x, 0, MOON.z);
  root.rotation.y = MOON.yaw;
  const xf = new THREE.Matrix4().makeRotationY(MOON.yaw).setPosition(MOON.x, 0, MOON.z);
  const all = [b.stone, b.paint, b.steel, b.plates, b.lamp];
  for (const x of all) x.xf = xf;

  /* ---- the plinth and its ground ---- */
  b.stone.box(W + 0.24, TOP - 0.06, DEPTH + 0.24, 0, (TOP - 0.06) / 2, 0, 0x9b978f);
  const ground = new THREE.PlaneGeometry(W, DEPTH, 40, 28).rotateX(-Math.PI / 2);
  const p = ground.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, relief(p.getX(i), p.getZ(i)) + TOP);
  ground.computeVertexNormals();
  b.paint.add(ground, GREY, 'box', (v, c) => {
    const x = v.x;
    const z = v.z;
    const k = 0.86 + relief(x, z) * 2.2 + (Math.sin(x * 23.7) * Math.sin(z * 19.3) + 1) * 0.035;
    c.multiplyScalar(k);
  });
  b.stone.box(W + 0.24, 0.12, 0.12, 0, TOP - 0.02, DEPTH / 2 + 0.06, 0x7b7871);
  for (const s of [-1, 1]) b.stone.box(0.12, 0.12, DEPTH, s * (W / 2 + 0.06), TOP - 0.02, 0, 0x7b7871);
  // a few stones, and a ring that marks where to land
  const random = rng(16);
  for (let i = 0; i < 26; i++) {
    const x = (random() - 0.5) * (W - 0.6);
    const z = (random() - 0.5) * (DEPTH - 0.6);
    if (Math.hypot(x, z) < 1) continue;
    const r = 0.03 + random() * 0.07;
    b.paint.add(place(new THREE.IcosahedronGeometry(r, 0), x, relief(x, z) + TOP + r * 0.3, z, random() * 3, random() * 3), 0x76736d);
  }
  b.paint.add(place(new THREE.RingGeometry(0.62, 0.67, 40).rotateX(-Math.PI / 2), 0, TOP + 0.012, 0), 0xe2a51f);
  // the frame of the picture
  b.steel.box(W + 0.2, 0.1, 0.12, 0, TOP + SKY + 0.05, BACK - 0.1, 0x3a4150);
  for (const s of [-1, 1]) {
    b.steel.box(0.12, TOP + SKY + 0.1, 0.12, s * (W / 2 + 0.05), (TOP + SKY + 0.1) / 2, BACK - 0.1, 0x3a4150);
    b.steel.beam([s * (W / 2 + 0.05), 3.4, BACK - 0.12], [s * (W / 2 + 0.05), 0.05, BACK - 0.62], 0.08, 0x3a4150);
  }
  b.paint.box(W, SKY, 0.06, 0, TOP + SKY / 2, BACK - 0.06, 0x20242b);
  colliders.push(boxCollider(0, TOP / 2, 0, W + 0.24, TOP, DEPTH + 0.24).applyMatrix4(xf));
  colliders.push(boxCollider(0, 2.8, BACK - 0.1, W + 0.3, 5.6, 0.3).applyMatrix4(xf));

  // a lamp on a pole at the side, for the evening
  const L = LAMP;
  b.steel.cyl(0.05, 0.07, L.y + 0.05, L.x + 1.2, 0, L.z, 0x5a616b, 10);
  b.steel.beam([L.x + 1.2, L.y, L.z], [L.x, L.y + 0.12, L.z], 0.05, 0x5a616b);
  b.paint.box(0.42, 0.09, 0.2, L.x, L.y + 0.1, L.z, 0x3a4150);
  b.lamp.box(0.36, 0.03, 0.15, L.x, L.y + 0.045, L.z, 0xfff3d2);
  colliders.push(boxCollider(L.x + 1.2, L.y / 2, L.z, 0.16, L.y, 0.16).applyMatrix4(xf));

  /* ---- the console with the thrust lever ---- */
  const C = CONSOLE;
  b.paint.box(0.56, C.high + 0.3, 0.3, C.x, (C.high + 0.3) / 2, C.z - 0.17, 0xeef0f1);
  b.paint.box(0.6, 0.1, 0.36, C.x, 0.05, C.z - 0.17, 0x3a4150);
  b.paint.box(0.07, C.high - C.low + 0.12, 0.012, C.x + 0.12, (C.high + C.low) / 2, C.z - 0.014, 0x14191e);
  b.plates.add(0.5, 0.2, [C.x, C.high + 0.18, C.z - 0.016], (g, w, h) => {
    g.fillStyle = '#c2512f';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `800 ${h * 0.56}px ${BODY}`;
    g.fillText('Thrust', w / 2, h * 0.54);
  }, { px: 260 });
  b.plates.add(0.27, C.high - C.low + 0.16, [C.x - 0.1, (C.high + C.low) / 2, C.z - 0.016], (g, w, h) => {
    g.fillStyle = '#f4f1e8';
    g.fillRect(0, 0, w, h);
    const y = (n: number) => h - (h * (0.08 + (n / 8000) * (C.high - C.low))) / (C.high - C.low + 0.16);
    g.textAlign = 'right';
    g.textBaseline = 'middle';
    for (let n = 0; n <= 8000; n += 1000) {
      g.fillStyle = '#1d2530';
      g.fillRect(w * 0.84, y(n) - 1.5, w * 0.16, 3);
      if (n % 2000 === 0) {
        g.font = `700 ${w * 0.26}px ${BODY}`;
        g.fillText(n ? `${n}` : '0 N', w * 0.8, y(n));
      }
    }
    // the lander's weight, for comparison: thrust above it slows the fall
    g.fillStyle = '#b07d00';
    g.beginPath();
    g.moveTo(w, y(3200));
    g.lineTo(w * 0.78, y(3200) - 9);
    g.lineTo(w * 0.78, y(3200) + 9);
    g.fill();
    g.font = `700 ${w * 0.23}px ${BODY}`;
    g.fillText('weight', w * 0.76, y(3200));
  }, { px: 260 });
  colliders.push(boxCollider(C.x, 0.95, C.z - 0.17, 0.6, 1.9, 0.36).applyMatrix4(xf));
  for (const x of all) x.xf = null;

  /* ---- the picture: black sky, the Earth, far hills and a scale of heights ---- */
  const canvas = document.createElement('canvas');
  const PX = 150;
  canvas.width = Math.round(W * PX);
  canvas.height = Math.round(SKY * PX);
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#04060b';
  c.fillRect(0, 0, canvas.width, canvas.height);
  const dots = rng(5);
  for (let i = 0; i < 170; i++) {
    c.globalAlpha = 0.25 + dots() * 0.55;
    c.fillStyle = '#ffffff';
    const s = dots() < 0.12 ? 3 : 2;
    c.fillRect(dots() * canvas.width, dots() * canvas.height * 0.86, s, s);
  }
  c.globalAlpha = 1;
  // the Earth, part lit
  const ex = canvas.width * 0.76;
  const ey = canvas.height * 0.23;
  const er = 66;
  c.save();
  c.beginPath();
  c.arc(ex, ey, er, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = '#2468ad';
  c.fillRect(ex - er, ey - er, er * 2, er * 2);
  c.fillStyle = '#5b8f4e';
  for (const [dx, dy, a, d] of [[-24, -22, 26, 18], [18, 6, 20, 30], [-30, 30, 22, 12]]) {
    c.beginPath();
    c.ellipse(ex + dx, ey + dy, a, d, 0.5, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = 'rgba(255,255,255,0.78)';
  for (const [dx, dy, a, d] of [[-6, -44, 44, 9], [10, -8, 40, 7], [-14, 14, 38, 8], [12, 42, 40, 10]]) {
    c.beginPath();
    c.ellipse(ex + dx, ey + dy, a, d, -0.25, 0, Math.PI * 2);
    c.fill();
  }
  const shade = c.createRadialGradient(ex - 40, ey - 26, 30, ex - 24, ey - 12, er * 1.75);
  shade.addColorStop(0, 'rgba(4,6,11,0)');
  shade.addColorStop(0.5, 'rgba(4,6,11,0.25)');
  shade.addColorStop(0.85, 'rgba(4,6,11,0.95)');
  c.fillStyle = shade;
  c.fillRect(ex - er, ey - er, er * 2, er * 2);
  c.restore();
  // far hills in the same grey as the ground
  for (const [base, high, tone, seed] of [[0.1, 0.09, '#5d5b57', 1.3], [0.045, 0.06, '#7f7d78', 4.1]] as const) {
    c.fillStyle = tone;
    c.beginPath();
    c.moveTo(0, canvas.height);
    for (let x = 0; x <= canvas.width; x += 12) {
      const k = Math.sin(x * 0.006 + seed) * 0.5 + Math.sin(x * 0.017 + seed * 3) * 0.3 + Math.sin(x * 0.041 + seed * 7) * 0.12;
      c.lineTo(x, canvas.height * (1 - base - high * (0.5 + 0.5 * k)));
    }
    c.lineTo(canvas.width, canvas.height);
    c.fill();
  }
  // heights: the lander's feet are level with these when seen from the front
  c.fillStyle = '#e8eefc';
  c.strokeStyle = 'rgba(232,238,252,0.4)';
  c.lineWidth = 2;
  c.font = `700 34px ${BODY}`;
  c.textBaseline = 'middle';
  c.textAlign = 'left';
  for (let m = 0; m <= 80; m += 10) {
    const y = canvas.height - m * SCALE * PX - 4;
    c.beginPath();
    c.moveTo(14, y);
    c.lineTo(m % 20 === 0 ? 60 : 38, y);
    c.stroke();
    if (m % 20 === 0 && m > 0) c.fillText(`${m} m`, 68, y);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  // it gives a little light of its own, so the sky over the Moon is there after dark too
  const skyMat = new THREE.MeshStandardMaterial({ map, roughness: 0.9, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.35 });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(W, SKY), skyMat);
  sky.position.set(0, TOP + SKY / 2, BACK);
  root.add(sky);

  /* ---- the lander: a wide lower stage on four legs, a cabin on top ---- */
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, colour: number) => parts.push(tint(g.index ? g.toNonIndexed() : g, colour));
  const rod = (from: [number, number, number], to: [number, number, number], r: number, colour: number) => {
    const d = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const g = new THREE.CylinderGeometry(r, r, d.length(), 6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    add(g.translate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2), colour);
  };
  const GOLD = 0xd99a2b;
  const SILVER = 0xc9ced6;
  const DARK = 0x3a4150;
  add(place(new THREE.CylinderGeometry(0.29, 0.29, 0.2, 8), 0, 0.36, 0, 0, Math.PI / 8), GOLD);
  add(place(new THREE.CylinderGeometry(0.3, 0.3, 0.025, 8), 0, 0.47, 0, 0, Math.PI / 8), DARK);
  add(place(new THREE.CylinderGeometry(0.17, 0.22, 0.2, 8), 0, 0.58, 0, 0, Math.PI / 8), SILVER);
  add(place(new THREE.CylinderGeometry(0.1, 0.17, 0.08, 8), 0, 0.72, 0, 0, Math.PI / 8), 0xb0b6be);
  add(place(new THREE.BoxGeometry(0.13, 0.09, 0.02), 0, 0.6, 0.19), 0x18222d);
  for (const s of [-1, 1]) add(place(new THREE.SphereGeometry(0.075, 10, 8), s * 0.2, 0.56, 0), SILVER);
  add(place(new THREE.CylinderGeometry(0.045, 0.1, 0.15, 12, 1, true), 0, 0.2, 0), DARK);
  add(place(new THREE.CylinderGeometry(0.1, 0.045, 0.15, 12, 1, true).scale(-1, 1, 1), 0, 0.2, 0, Math.PI), 0x1a1d22);
  rod([0.09, 0.76, -0.03], [0.09, 0.88, -0.03], 0.006, SILVER);
  add(place(new THREE.SphereGeometry(0.055, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0.09, 0.88, -0.03, Math.PI * 0.75), 0xeef0f1);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const s = Math.sin(a);
    const k = Math.cos(a);
    rod([s * 0.27, 0.42, k * 0.27], [s * 0.46, 0.02, k * 0.46], 0.016, SILVER);
    rod([s * 0.27, 0.28, k * 0.27], [s * 0.4, 0.14, k * 0.4], 0.01, SILVER);
    add(place(new THREE.CylinderGeometry(0.06, 0.07, 0.025, 10), s * 0.46, 0.0125, k * 0.46), GOLD);
  }
  const landerGeo = merge(parts);
  const landerMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.35 });
  const lander = new THREE.Mesh(landerGeo, landerMat);
  lander.castShadow = true;
  root.add(lander);
  // the exhaust can hardly be seen in empty space: this pale plume is drawn so that the thrust can be read
  const plumeGeo = new THREE.ConeGeometry(0.16, 1, 14, 1, true).rotateX(Math.PI).translate(0, -0.5, 0);
  const plumeMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  const plume = new THREE.Mesh(plumeGeo, plumeMat);
  plume.position.y = 0.16;
  plume.visible = false;
  lander.add(plume);

  /* ---- the lever ---- */
  const leverGeo = merge([
    tint(place(new THREE.BoxGeometry(0.035, 0.035, 0.12), 0, 0, 0.05).toNonIndexed(), 0x5a616b),
    tint(place(new THREE.CylinderGeometry(0.04, 0.04, 0.26, 14), 0, 0, 0.13, 0, 0, Math.PI / 2).toNonIndexed(), 0xd2342a),
  ]);
  const leverMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 });
  const lever = new THREE.Mesh(leverGeo, leverMat);
  root.add(lever);
  const setLever = (at: number) => lever.position.set(C.x + 0.12, C.low + (C.high - C.low) * at, C.z);
  setLever(0);
  const yOf = (metres: number) => TOP + 0.01 + metres * SCALE;
  lander.position.set(0, yOf(0), 0);

  return {
    object: root,
    lamp: new THREE.Vector3(LAMP.x, LAMP.y, LAMP.z).applyMatrix4(xf),
    rig: {
      root,
      lander,
      setPlume(power) {
        plume.visible = power > 0.01;
        plume.scale.set(0.8 + power * 0.5, 0.18 + power * 0.75, 0.8 + power * 0.5);
        plumeMat.opacity = 0.25 + power * 0.4;
      },
      setHeight(metres) {
        lander.position.y = yOf(metres);
      },
      yOf,
      knob: lever,
      setLever,
      travel: C.high - C.low,
      body: 0.45,
    },
    dispose() {
      map.dispose();
      for (const m of [skyMat, landerMat, plumeMat, leverMat]) m.dispose();
      for (const g of [sky.geometry, landerGeo, plumeGeo, leverGeo]) g.dispose();
    },
  };
}
