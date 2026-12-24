// What stands on the camp's ground: the way in, the loungers round their red lantern, the tents, the lamps, and the
// rock face far off to the south that sends the singing station's echo back.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, merge, place, roundedBox, tint } from '../../core/geo';
import { rng, TAU } from '../../core/math';
import { canvasTex } from '../../core/textures';
import type { Lamp } from '../../core/types';
import { hallChallengePost } from '../campus/playground/challenge';
import { BODY, FONT } from '../campus/base/signs';
import { closed } from '../edges';
import { lampPost, type Batches } from '../hall';
import type { Pool } from '../lamplight';
import { glowAtNight, NIGHT } from '../night';
import { AREA, ECHO, GAP, HILL, LOOP, POSTS, REST } from './layout';
import { groundAt, noise } from './land';

const LOG = 0x9a7650;
const DARK_LOG = 0x6f5338;
const CUT = 0xc4a67c;
const IRON = 0x2c3035;
const ROPE = 0xc8b48c;

export interface Site {
  /** lamps that may light the ground near the student at night (the world lends three at a time) */
  lamps: Lamp[];
  pools: Pool[];
  /** lamp-posts like the campus's own */
  posts: THREE.Vector3[];
  tents: THREE.Mesh;
  red: THREE.Mesh;
  /** the lamplight on the rock face */
  rock: THREE.Mesh;
  dispose(): void;
}

/** A round log lying on the ground between two points, at height y, with pale sawn ends. */
function log(b: Batches, x0: number, z0: number, x1: number, z1: number, y: number, r: number, colour = LOG, sides = 9): void {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  const at = (g: THREE.BufferGeometry) => place(g, (x0 + x1) / 2, y, (z0 + z1) / 2, 0, yaw, 0);
  b.timber.add(at(new THREE.CylinderGeometry(r, r * 1.06, len, sides, 1, true).rotateX(Math.PI / 2)), colour);
  for (const s of [-1, 1]) b.timber.add(at(new THREE.CircleGeometry(r * (s < 0 ? 1.06 : 1), sides).rotateY(s < 0 ? Math.PI : 0).translate(0, 0, (s * len) / 2)), CUT);
}

/* ------------------------------------------------------------------ tents */

/** the part of the tent texture that is canvas, and the part that is the open door */
const CANVAS_U = 0.72;

function tentTexture(lit: boolean): THREE.CanvasTexture {
  return canvasTex(512, 256, (c, w, h) => {
    const R = rng(lit ? 5 : 6);
    const cu = w * CANVAS_U;
    if (lit) {
      // the light of a lantern inside: brightest a little above the ground, nearly nothing at the top
      const g = c.createLinearGradient(0, h, 0, 0);
      for (const [k, v] of [[0, 0.42], [0.16, 0.8], [0.34, 0.72], [0.62, 0.34], [1, 0.08]]) g.addColorStop(k, `rgb(${255 * v},${212 * v},${150 * v})`);
      c.fillStyle = g;
      c.fillRect(0, 0, cu, h);
      const d = c.createLinearGradient(0, h, 0, 0);
      d.addColorStop(0, '#ffcf86');
      d.addColorStop(0.5, '#ffe0ae');
      d.addColorStop(1, '#8a5a26');
      c.fillStyle = d;
      c.fillRect(cu, 0, w - cu, h);
    } else {
      c.fillStyle = '#efe9dc';
      c.fillRect(0, 0, cu, h);
      for (let i = 0; i < 900; i++) {
        c.fillStyle = `rgba(${R() < 0.5 ? '90,70,40' : '255,250,235'},${0.03 + R() * 0.05})`;
        c.fillRect(R() * cu, R() * h, 2 + R() * 26, 1 + R() * 3);
      }
      const d = c.createLinearGradient(cu, 0, w, 0);
      d.addColorStop(0, '#5a4630');
      d.addColorStop(0.5, '#2a2018');
      d.addColorStop(1, '#5a4630');
      c.fillStyle = d;
      c.fillRect(cu, 0, w - cu, h);
    }
    // seams, and the hem
    c.fillStyle = lit ? 'rgba(40,20,5,0.75)' : 'rgba(120,98,66,0.55)';
    for (let i = 0; i <= 4; i++) c.fillRect((cu * i) / 4 - 1.5, 0, 3, h);
    c.fillRect(0, h - 6, cu, 3);
  });
}

/** Triangles with texture places, for the tents: each corner is [x, y, z, u, v]. */
type Corner = [number, number, number, number, number];
function faces(list: Corner[][]): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const add = (p: Corner) => (pos.push(p[0], p[1], p[2]), uv.push(p[3], p[4]));
  for (const f of list) for (let i = 1; i < f.length - 1; i++) [f[0], f[i], f[i + 1]].forEach(add);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
const doorU = (k: number): number => CANVAS_U + 0.02 + k * (0.96 - CANVAS_U);

/** A bell tent: a low wall and a tall cone, its door towards +z. */
function bellTent(r: number, wall: number, top: number): THREE.BufferGeometry {
  const N = 14;
  const f: Corner[][] = [];
  const at = (a: number, rr: number, y: number, u: number): Corner => [Math.sin(a) * rr, y, Math.cos(a) * rr, u, y / top];
  for (let i = 0; i < N; i++) {
    const a0 = ((i + 0.5) / N) * TAU;
    const a1 = ((i + 1.5) / N) * TAU;
    const u0 = ((i % 4) / 4) * CANVAS_U + 0.004;
    const u1 = u0 + CANVAS_U / 4 - 0.008;
    const mid = 0.52;
    f.push([at(a0, r, 0, u0), at(a1, r, 0, u1), at(a1, r * 0.97, wall, u1), at(a0, r * 0.97, wall, u0)]);
    // the cone sags a little between its foot and its top
    const y = wall + (top - wall) * mid;
    f.push([at(a0, r * 0.97, wall, u0), at(a1, r * 0.97, wall, u1), at(a1, r * 0.4, y, u1), at(a0, r * 0.4, y, u0)]);
    f.push([at(a0, r * 0.4, y, u0), at(a1, r * 0.4, y, u1), at(a0, 0.03, top, u0)]);
  }
  // the open door: a tall slit in front of the wall, its flaps tied back
  const z = r + 0.02;
  f.push([[-0.42, 0.02, z, doorU(0), 0], [0.42, 0.02, z, doorU(1), 0], [0.3, wall, z - 0.05, doorU(0.9), 0.45], [0, wall + 1.0, r * 0.62 + 0.09, doorU(0.5), 0.95], [-0.3, wall, z - 0.05, doorU(0.1), 0.45]]);
  return faces(f);
}

/** A ridge tent: two sloping sides, its door towards +z. */
function ridgeTent(w: number, len: number, top: number): THREE.BufferGeometry {
  const h = len / 2;
  const f: Corner[][] = [];
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const z0 = -h + (len * i) / 3;
      const z1 = z0 + len / 3;
      const u0 = (i / 4) * CANVAS_U + 0.004;
      const u1 = u0 + CANVAS_U / 4 - 0.008;
      const sag = (z: number) => top - 0.06 * (1 - Math.abs(z / h));
      const side: Corner[] = [[s * w * 0.5, 0, z0, u0, 0], [s * w * 0.5, 0, z1, u1, 0], [0, sag(z1), z1, u1, 1], [0, sag(z0), z0, u0, 1]];
      f.push(s > 0 ? [side[1], side[0], side[3], side[2]] : side);
    }
  f.push([[w * 0.47, 0, -h + 0.05, 0.004, 0], [-w * 0.47, 0, -h + 0.05, 0.17, 0], [0, top - 0.05, -h + 0.05, 0.09, 1]]);
  f.push([[-w * 0.47, 0, h - 0.05, 0.19, 0], [w * 0.47, 0, h - 0.05, 0.35, 0], [0, top - 0.05, h - 0.05, 0.27, 1]]);
  f.push([[-w * 0.2, 0.01, h - 0.02, doorU(0), 0], [w * 0.2, 0.01, h - 0.02, doorU(1), 0], [0, top * 0.8, h - 0.02, doorU(0.5), 0.9]]);
  return faces(f);
}

const CREAM = 0xf0e4c8;
const SAGE = 0xb9c09a;
const CLAY = 0xd9a57e;
const TENTS: { x: number; z: number; yaw: number; bell: boolean; colour: number }[] = [
  { x: 45.6, z: 87.6, yaw: 0.9, bell: true, colour: CREAM },
  { x: 43.9, z: 94.6, yaw: 1.45, bell: false, colour: SAGE },
  { x: 44.4, z: 101.4, yaw: 1.5, bell: true, colour: CLAY },
  { x: 53.4, z: 86.0, yaw: 0.35, bell: false, colour: CLAY },
  { x: 46.6, z: 108.4, yaw: 2.05, bell: false, colour: CREAM },
];

function buildTents(b: Batches, colliders: THREE.BufferGeometry[], pools: Pool[]): THREE.Mesh {
  const list: THREE.BufferGeometry[] = [];
  for (const t of TENTS) {
    const g = t.bell ? bellTent(2.15, 0.75, 3.0) : ridgeTent(2.5, 3.1, 1.85);
    g.rotateY(t.yaw).translate(t.x, 0, t.z);
    list.push(tint(g, t.colour));
    const [sin, cos] = [Math.sin(t.yaw), Math.cos(t.yaw)];
    const at = (x: number, z: number): [number, number] => [t.x + x * cos + z * sin, t.z - x * sin + z * cos];
    if (t.bell) colliders.push(cylinderCollider(t.x, t.z, 2.15, 2.4));
    else colliders.push(boxCollider(t.x, 0.9, t.z, 2.3, 1.8, 3.1, t.yaw));
    // guy ropes and pegs
    const ropes: [number, number, number, number, number][] = t.bell
      ? Array.from({ length: 6 }, (_, i): [number, number, number, number, number] => {
          const a = (i / 6) * TAU + 0.52;
          return [Math.sin(a) * 2.1, 0.78, Math.cos(a) * 2.1, Math.sin(a) * 3.0, Math.cos(a) * 3.0];
        })
      : [[0, 1.8, 1.5, 0, 2.7], [0, 1.8, -1.5, 0, -2.7], [1.1, 0.35, 0, 1.75, 0], [-1.1, 0.35, 0, -1.75, 0]];
    for (const [x, y, z, px, pz] of ropes) {
      const [ax, az] = at(x, z);
      const [bx, bz] = at(px, pz);
      b.steel.beam([ax, y, az], [bx, 0.05, bz], 0.012, ROPE);
      b.timber.box(0.03, 0.16, 0.03, bx, 0.06, bz, DARK_LOG);
    }
    const front = t.bell ? 2.9 : 2.3;
    const [lx, lz] = at(0, front);
    pools.push({ x: lx, y: 0.05, z: lz, r: 2.4, colour: 0xffa54a, strength: 0.16 });
  }
  const map = tentTexture(false);
  const glow = tentTexture(true);
  const material = glowAtNight(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.92, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: glow }), 0, 0.85);
  const mesh = new THREE.Mesh(merge(list), material);
  for (const g of list) g.dispose();
  mesh.name = 'camp-tents';
  mesh.castShadow = mesh.receiveShadow = true;
  // lit from within at night, so never baked into the far-off stand-in
  mesh.userData.live = true;
  return mesh;
}

/* ------------------------------------------------------------------ the rock face */

/** An old quarry face, 46 m wide and about 13 m high, whose foot stands `distance` metres south of the clap boards; and the light of three lamps at its foot, which it wears at night. */
function rockFace(b: Batches): THREE.Mesh {
  const W = 46;
  const NX = 46;
  const NY = 11;
  const H = 12.5;
  const front = ECHO.z + ECHO.distance;
  const g = new THREE.PlaneGeometry(W, H, NX, NY).rotateY(Math.PI);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const v = p.getY(i) / H + 0.5;
    const e = Math.abs(x) / (W / 2);
    // the rim rises and falls, with a notch or two, and slopes to the ground at both ends
    const rim = 0.74 + (noise(x * 0.16 + 30, 7, 3) - 0.5) * 0.75 + (noise(x * 0.62 + 4, 2, 2) - 0.5) * 0.22 - Math.pow(e, 4) * 0.62;
    const rough = noise(x * 0.33 + 9, v * 5.2 + 3, 3) - 0.5;
    const ledge = Math.floor(v * 3.4 + noise(x * 0.12, 4, 1) * 1.4) * 0.75;
    // nothing stands in front of the line the echo is measured to
    p.setXYZ(i, ECHO.x + x + rough * 1.1, 2.6 + v * H * rim * 1.12, front + ledge + Math.max(0, rough + 0.34) * 3.4 + e * e * 5);
  }
  g.computeVertexNormals();
  const tone = (x: number, y: number): number => 0.5 + noise(x * 0.5, y * 0.12, 3) * 0.5 + (noise(x * 0.1, y * 1.3, 2) - 0.5) * 0.3;
  b.stone.add(g.clone().toNonIndexed(), 0x9c8a72, 'box', (v, c) => {
    c.multiplyScalar(tone(v.x, v.y));
    if (noise(v.x * 0.2 + 50, v.y * 0.4, 2) > 0.6) c.multiply(new THREE.Color(0.72, 0.92, 0.6));
  });

  // the light the lamps throw up the face, worked out at each corner of the rock
  const n = g.attributes.normal;
  const light = new Float32Array(p.count * 3);
  const d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    let sum = 0;
    for (const dx of ROCK_LAMPS) {
      d.set(ECHO.x + dx - p.getX(i), 3.4 - p.getY(i), front - 3.2 - p.getZ(i));
      const r = d.length();
      sum += Math.max(0, d.dot(new THREE.Vector3().fromBufferAttribute(n, i)) / r) * (26 / (10 + r * r));
    }
    const k = Math.min(1, sum) * tone(p.getX(i), p.getY(i));
    light.set([k * 0.42, k * 0.29, k * 0.165], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(light, 3));
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { night: NIGHT },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      vertexShader: 'attribute vec3 color; uniform float night; varying vec3 vC; void main(){ vC = color * night; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0); }',
    }),
  );
  mesh.name = 'camp-rock-light';
  return mesh;
}
const ROCK_LAMPS = [-13, 1, 14];

/* ------------------------------------------------------------------ the loungers */

/** A reclining wooden lounger, 1.9 m long: slats on two rails, a back that leans well over, a cushion and a folded blanket. Its foot end points at `yaw` + a half turn, its head at `yaw`. */
function lounger(b: Batches, near: Batches, colliders: THREE.BufferGeometry[], x: number, z: number, yaw: number, cloth: number): void {
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  // along: metres towards the head; across: metres to its right
  const at = (across: number, y: number, along: number): [number, number, number] => [x + across * cos + along * sin, y, z - across * sin + along * cos];
  const part = (w: number, h: number, d: number, across: number, y: number, along: number, tip: number, colour: number, round = 0) => {
    const g = (round ? roundedBox(w, h, d, round, 2) : new THREE.BoxGeometry(w, h, d)).rotateX(tip).rotateY(yaw);
    const [px, py, pz] = at(across, y, along);
    (round ? near.paint : b.timber).add(g.translate(px, py, pz), colour, round ? undefined : 'turn');
  };
  const TIP = -0.6;
  for (const s of [-1, 1]) {
    part(0.05, 0.09, 1.16, s * 0.31, 0.32, -0.36, 0, DARK_LOG);
    part(0.05, 0.08, 0.86, s * 0.31, 0.545, 0.53, TIP, DARK_LOG);
    for (const [along, h] of [[-0.82, 0.32], [0.16, 0.32]]) part(0.06, h, 0.07, s * 0.31, h / 2, along, 0, DARK_LOG);
    // the prop that holds the back
    part(0.045, 0.74, 0.045, s * 0.31, 0.34, 0.66, 0.35, DARK_LOG);
    // an arm rest
    part(0.09, 0.035, 0.56, s * 0.37, 0.56, 0.0, 0, LOG);
    part(0.045, 0.26, 0.045, s * 0.37, 0.43, -0.2, 0, DARK_LOG);
  }
  for (let i = 0; i < 8; i++) part(0.66, 0.026, 0.115, 0, 0.375, -0.87 + i * 0.142, 0, LOG);
  for (let i = 0; i < 6; i++) part(0.66, 0.026, 0.115, 0, 0.425 + (i + 0.5) * 0.079, 0.215 + (i + 0.5) * 0.118, TIP, LOG);
  part(0.42, 0.09, 0.24, 0, 0.88, 0.76, TIP, 0xe9dfc9, 0.035);
  part(0.5, 0.06, 0.34, 0, 0.42, -0.62, 0, cloth, 0.025);
  const [cx, , cz] = at(0, 0, -0.35);
  const [hx, , hz] = at(0, 0, 0.56);
  colliders.push(boxCollider(cx, 0.2, cz, 0.7, 0.4, 1.16, yaw), boxCollider(hx, 0.42, hz, 0.7, 0.84, 0.72, yaw));
}

/** the chart on the picnic table: a round map with some stars joined up, printed white on dark blue */
function starChart(c: CanvasRenderingContext2D, w: number): void {
  const R = rng(64);
  c.fillStyle = '#e9e2d0';
  c.fillRect(0, 0, w, w);
  c.fillStyle = '#16264a';
  c.beginPath();
  c.arc(w / 2, w / 2, w * 0.46, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(200,215,255,0.35)';
  c.lineWidth = w * 0.004;
  for (const r of [0.15, 0.31]) {
    c.beginPath();
    c.arc(w / 2, w / 2, w * r, 0, TAU);
    c.stroke();
  }
  const dot = (x: number, y: number, r: number) => {
    c.beginPath();
    c.arc(x * w, y * w, r * w, 0, TAU);
    c.fill();
  };
  c.fillStyle = '#dfe8ff';
  for (let i = 0; i < 90; i++) {
    const [a, r] = [R() * TAU, Math.sqrt(R()) * 0.44];
    dot(0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r, 0.002 + R() * 0.003);
  }
  // Orion, as it is on the sky: two shoulders, three stars in the belt, two feet
  const O = [[0.4, 0.3], [0.56, 0.33], [0.465, 0.485], [0.49, 0.475], [0.515, 0.463], [0.43, 0.64], [0.585, 0.61]];
  c.strokeStyle = '#ffd98a';
  c.lineWidth = w * 0.006;
  c.beginPath();
  for (const [i, j] of [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]]) {
    c.moveTo(O[i][0] * w, O[i][1] * w);
    c.lineTo(O[j][0] * w, O[j][1] * w);
  }
  c.stroke();
  c.fillStyle = '#ffffff';
  for (const [x, y] of O) dot(x, y, 0.011);
}

/* ------------------------------------------------------------------ everything */

export function buildSite(b: Batches, near: Batches, colliders: THREE.BufferGeometry[], games: string[]): Site {
  const R = rng(4471);
  const lamps: Lamp[] = [];
  const pools: Pool[] = [];
  const posts: THREE.Vector3[] = [];

  /* ---- a rail fence where the camp lies on the museum's outer edge (the unseen wall stands just outside it); open to the plaza and the hotel ---- */
  const E = { minZ: AREA.minZ + 0.35 };
  const fence = (x0: number, z0: number, x1: number, z1: number) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 3.1));
    for (let i = 0; i <= n; i++) {
      const [x, z] = [x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n];
      b.timber.box(0.12, 1.0 + R() * 0.1, 0.12, x, 0.5, z, DARK_LOG, R() * 0.4);
      if (i === n) break;
      const [nx, nz] = [x0 + ((x1 - x0) * (i + 1)) / n, z0 + ((z1 - z0) * (i + 1)) / n];
      for (const y of [0.46, 0.86]) b.timber.beam([x, y + (R() - 0.5) * 0.06, z], [nx, y + (R() - 0.5) * 0.06, nz], 0.075, LOG);
    }
  };
  for (const c of closed(AREA)) {
    const inset = 0.35;
    if (c.side === 'n' || c.side === 's') fence(Math.max(c.from, AREA.minX + inset), c.at + (c.side === 'n' ? inset : -inset), Math.min(c.to, AREA.maxX - inset), c.at + (c.side === 'n' ? inset : -inset));
    else fence(c.at + (c.side === 'w' ? inset : -inset), Math.max(c.from, AREA.minZ + inset), c.at + (c.side === 'w' ? inset : -inset), Math.min(c.to, AREA.maxZ - inset));
  }

  /* ---- the way in: two log posts with the camp's name across them ---- */
  const mid = (GAP.from + GAP.to) / 2;
  for (const x of [GAP.from + 0.25, GAP.to - 0.25]) {
    b.timber.cyl(0.13, 0.16, 3.9, x, 0, E.minZ, LOG, 10);
    b.steel.beam([x, 3.3, E.minZ], [x + (x < mid ? 0.7 : -0.7), 3.62, E.minZ], 0.05, IRON);
    colliders.push(cylinderCollider(x, E.minZ, 0.17, 3.9));
  }
  log(b, GAP.from - 0.2, E.minZ, GAP.to + 0.2, E.minZ, 3.98, 0.13);
  b.timber.box(3.7, 0.62, 0.07, mid, 3.5, E.minZ, DARK_LOG);
  for (const s of [-1, 1]) b.steel.box(0.02, 0.2, 0.02, mid + s * 1.6, 3.86, E.minZ, IRON);
  for (const ry of [0, Math.PI])
    near.plates.add(3.6, 0.54, [mid, 3.5, E.minZ + (ry ? -0.04 : 0.04)], (c, w, hh) => {
      c.fillStyle = '#5a4128';
      c.fillRect(0, 0, w, hh);
      c.fillStyle = '#ffe9bd';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${hh * 0.6}px ${FONT}`;
      c.fillText('Stargazers’ camp', w / 2, hh * 0.54);
    }, { ry, px: 220 });

  /* ---- lamp-posts: only by the way in and by the tents, so that the hill stays dark ---- */
  for (const [x, z, yaw] of [[65.2, 84.4, Math.PI / 2], [62.2, 91.6, Math.PI / 2 + 0.4], [55.6, 95.6, -2.2]] as const) lampPost(b, colliders, posts, x, z, yaw);
  for (const p of posts) {
    lamps.push({ position: [p.x, p.y, p.z], colour: 0xffd9a0, intensity: 24, distance: 16 });
    pools.push({ x: p.x, y: 0.05, z: p.z, r: 4.6, colour: 0xffc27a, strength: 0.1 });
  }

  /* ---- loungers round a low red lantern, feet to the middle; open to the way in and to the paths that lead on ---- */
  const CLOTHS = [0x3f6f7c, 0xb5523f, 0xd9a441, 0x54678c];
  [-0.62, 0.42, 1.94, 2.62, 3.36, 4.02].forEach((a, i) => lounger(b, near, colliders, REST.x + Math.cos(a) * REST.loungers, REST.z + Math.sin(a) * REST.loungers, Math.PI / 2 - a, CLOTHS[i % 4]));

  /* ---- a picnic table with log seats, for reading star maps ---- */
  const T = { x: 70.4, z: 109.8 };
  for (let i = -2; i <= 2; i++) b.timber.box(1.9, 0.05, 0.155, T.x, 0.735, T.z + i * 0.165, new THREE.Color(LOG).multiplyScalar(0.86 + R() * 0.28));
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) b.timber.beam([T.x + s * 0.68, 0, T.z + k * 0.46], [T.x + s * 0.68, 0.71, T.z + k * 0.2], 0.085, DARK_LOG);
    b.timber.box(0.08, 0.08, 0.8, T.x + s * 0.68, 0.67, T.z, DARK_LOG);
    log(b, T.x - 0.95, T.z + s * 0.95, T.x + 0.95, T.z + s * 0.95, 0.3, 0.2);
    for (const k of [-0.6, 0.6]) b.timber.box(0.34, 0.18, 0.26, T.x + k, 0.07, T.z + s * 0.95, DARK_LOG);
  }
  colliders.push(boxCollider(T.x, 0.38, T.z, 1.9, 0.76, 0.84), boxCollider(T.x, 0.26, T.z - 0.95, 1.9, 0.52, 0.4), boxCollider(T.x, 0.26, T.z + 0.95, 1.9, 0.52, 0.4));
  // the map lies on it: a chart of stars that glows a little after dark, and a mug to hold it down
  near.plates.add(0.62, 0.62, [T.x - 0.3, 0.764, T.z], (c, w) => starChart(c, w), { rx: -Math.PI / 2, ry: 0.2, px: 420 });
  near.paint.cyl(0.04, 0.036, 0.09, T.x + 0.12, 0.76, T.z - 0.22, 0xd9a441, 14);
  near.paint.add(place(new THREE.TorusGeometry(0.026, 0.007, 6, 12), T.x + 0.165, 0.805, T.z - 0.22), 0xd9a441);
  near.paint.add(place(roundedBox(0.23, 0.035, 0.31, 0.01, 2), T.x + 0.55, 0.778, T.z + 0.1, 0, -0.35, 0), 0x3f6f7c);

  /* ---- a lantern beside the singing place ---- */
  b.timber.cyl(0.05, 0.06, 2.1, 59.9, 0, 104.6, DARK_LOG, 7);
  b.steel.beam([59.9, 2.05, 104.6], [59.55, 2.05, 104.55], 0.03, IRON);
  b.steel.box(0.16, 0.03, 0.16, 59.55, 1.98, 104.55, IRON);
  b.steel.box(0.16, 0.03, 0.16, 59.55, 1.72, 104.55, IRON);
  b.lamp.box(0.12, 0.22, 0.12, 59.55, 1.85, 104.55, 0xffe2b0);
  colliders.push(cylinderCollider(59.9, 104.6, 0.08, 2.1));
  lamps.push({ position: [59.3, 1.9, 104.2], colour: 0xffcf90, intensity: 11, distance: 11 });
  pools.push({ x: 59.4, y: 0.05, z: 104.4, r: 2.8, colour: 0xffb868, strength: 0.13 });

  /* ---- low red lamps round the hill and up to the deck: red light leaves eyes that have got used to the dark alone ---- */
  const caps: THREE.BufferGeometry[] = [];
  const redLamp = (x: number, z: number, y = groundAt(x, z)) => {
    b.paint.cyl(0.05, 0.06, 0.36, x, y, z, 0x33302c, 8);
    b.paint.cyl(0.085, 0.085, 0.03, x, y + 0.45, z, 0x33302c, 10);
    caps.push(tint(place(new THREE.CylinderGeometry(0.055, 0.055, 0.09, 8, 1, true), x, y + 0.405, z), 0xffffff));
    pools.push({ x, y: y + 0.05, z, r: 1.7, colour: 0xff2410, strength: 0.16 });
    return y;
  };
  // the lantern in the middle of the loungers, larger than the others
  const L = REST;
  b.stone.cyl(0.42, 0.46, 0.12, L.x, 0, L.z, 0x8d8a84, 14);
  b.steel.cyl(0.19, 0.21, 0.05, L.x, 0.12, L.z, IRON, 10);
  b.steel.cyl(0.03, 0.2, 0.11, L.x, 0.5, L.z, IRON, 10);
  near.steel.add(place(new THREE.TorusGeometry(0.06, 0.01, 6, 14), L.x, 0.67, L.z), IRON);
  for (let i = 0; i < 6; i++) b.steel.box(0.014, 0.34, 0.014, L.x + Math.cos((i / 6) * TAU) * 0.165, 0.33, L.z + Math.sin((i / 6) * TAU) * 0.165, IRON, -(i / 6) * TAU);
  caps.push(tint(place(new THREE.CylinderGeometry(0.13, 0.13, 0.33, 12, 1, true), L.x, 0.335, L.z), 0xffffff));
  colliders.push(cylinderCollider(L.x, L.z, 0.44, 0.6));
  pools.push({ x: L.x, y: 0.05, z: L.z, r: 5.2, colour: 0xff2a12, strength: 0.17 });
  lamps.push({ position: [L.x, 1.0, L.z], colour: 0xff3a1e, intensity: 8, distance: 11 });
  const inner = LOOP.r - LOOP.width / 2 - 0.25;
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) / 9) * TAU + Math.PI;
    const [x, z] = [HILL.x + Math.cos(a) * inner, HILL.z + Math.sin(a) * inner];
    const y = redLamp(x, z);
    lamps.push({ position: [x, y + 0.7, z], colour: 0xff3018, intensity: 3.4, distance: 7 });
  }
  for (const [x, z] of [[80.6, 98.5], [83.2, 102.2], [87.6, 99.9], [90.4, 102.2]] as const) {
    const y = redLamp(x, z);
    lamps.push({ position: [x, y + 0.7, z], colour: 0xff3018, intensity: 3.4, distance: 7 });
  }
  for (const a of [0.55, 1.6, 2.5, -0.55, -1.6, -2.5]) redLamp(HILL.x + Math.cos(a) * (HILL.top - 0.32), HILL.z + Math.sin(a) * (HILL.top - 0.32), HILL.y);
  lamps.push({ position: [HILL.x - 2.6, HILL.y + 0.8, HILL.z + 2.4], colour: 0xff3018, intensity: 3.4, distance: 7 });
  const red = new THREE.Mesh(merge(caps), glowAtNight(new THREE.MeshStandardMaterial({ color: 0x7a1c14, roughness: 0.4, emissive: 0xff2410 }), 0.05, 2.6));
  for (const g of caps) g.dispose();
  red.name = 'camp-red-lamps';

  /* ---- boards: when the camp's stations open, and why the lamps on the hill are red ---- */
  const board = (x: number, z: number, yaw: number, title: string, lines: string[]) => {
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    for (const s of [-1, 1]) b.timber.box(0.08, 1.75, 0.08, x + s * 0.72 * cos, 0.87, z - s * 0.72 * sin, DARK_LOG, yaw);
    b.timber.box(1.5, 0.86, 0.05, x, 1.28, z, LOG, yaw);
    colliders.push(boxCollider(x, 0.9, z, 1.6, 1.8, 0.14, yaw));
    near.plates.add(1.4, 0.76, [x + sin * 0.031, 1.28, z + cos * 0.031], (c, w, hh) => {
      c.fillStyle = '#1d2a3f';
      c.fillRect(0, 0, w, hh);
      c.fillStyle = '#ffd98a';
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.font = `800 ${hh * 0.17}px ${FONT}`;
      c.fillText(title, w * 0.06, hh * 0.18);
      c.fillStyle = '#eef2f7';
      c.font = `600 ${hh * 0.105}px ${BODY}`;
      lines.forEach((l, i) => c.fillText(l, w * 0.06, hh * (0.4 + i * 0.165)));
    }, { ry: yaw, px: 360 });
  };
  board(72.9, 86.6, -0.75 + Math.PI, 'Open at night', ['The stations at the camp', 'open at 7 pm. The Sun sets', 'soon after, and then the', 'first stars come out.']);
  board(81.8, 102.9, -Math.PI / 2 - 0.35, 'Star hill: red light', ['Eyes need up to half an hour', 'to get used to the dark.', 'Dim red light keeps them so.', 'White light undoes it.']);

  /* ---- challenge posts ---- */
  for (const p of Object.values(POSTS)) if (games.includes(p.id)) hallChallengePost(near.paint, colliders, p);

  const rock = rockFace(b);

  const tents = buildTents(b, colliders, pools);
  lamps.push({ position: [48.4, 1.6, 89.6], colour: 0xffb060, intensity: 9, distance: 11 }, { position: [47.6, 1.6, 101.4], colour: 0xffb060, intensity: 9, distance: 11 });
  return {
    lamps,
    pools,
    posts,
    tents,
    red,
    rock,
    dispose() {
      rock.geometry.dispose();
      (rock.material as THREE.Material).dispose();
      const m = tents.material as THREE.MeshStandardMaterial;
      m.map?.dispose();
      m.emissiveMap?.dispose();
    },
  };
}
