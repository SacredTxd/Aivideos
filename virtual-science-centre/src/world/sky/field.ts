// The flying field's ground: mown stripes, the paved way from the gateway, the concrete pad with its white H, the
// balloon's launch circle, the big rings painted on the grass, the briefing hut, the windsock and what lies about on a
// small airfield. Everything here stands still and goes into the part's shared batches; only the windsock moves.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import { rng, TAU } from '../../core/math';
import { shownOn } from '../../core/painted';
import { canvasTex, fbm } from '../../core/textures';
import { RINGS } from '../../minigames/games/skydive.model';
import { flowerTree, hedge } from '../campus/base/plants';
import { BODY, FONT } from '../campus/base/signs';
import { hallChallengePost } from '../campus/playground/challenge';
import { makeGreen, mast, shrub, tufts, type Green } from '../gate/green';
import { lampPost, type Batches, type HallCtx } from '../hall';
import { AREA, BALLOON, HUT, PAD, POSTS, TARGET, WAY, WINDSOCK } from './layout';

const KERB = 0xcfc9bc;
const SLAB = 0xf4efe6;

/** The lawn, mown up and down: strips that lean one way look lighter than those that lean the other. */
function stripes(h: HallCtx): THREE.Mesh {
  const W = 4;
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const noise = fbm(64, 401, { oct: 3, fx: 4, fy: 4 });
  const at = (x: number, z: number): number => noise[(((Math.floor(z) % 64) + 64) % 64) * 64 + (((Math.floor(x) % 64) + 64) % 64)];
  const n = Math.round((AREA.maxX - AREA.minX - 0.4) / W);
  const step = 6;
  for (let i = 0; i < n; i++) {
    const x0 = AREA.minX + 0.2 + ((AREA.maxX - AREA.minX - 0.4) * i) / n;
    const x1 = AREA.minX + 0.2 + ((AREA.maxX - AREA.minX - 0.4) * (i + 1)) / n;
    const tone = i % 2 ? 1.62 : 0.86;
    for (let z = AREA.minZ + 0.2; z < AREA.maxZ - 0.3; z += step) {
      const z1 = Math.min(AREA.maxZ - 0.2, z + step);
      for (const [x, zz] of [[x0, z], [x0, z1], [x1, z1], [x0, z], [x1, z1], [x1, z]]) {
        pos.push(x, 0.008, zz);
        uv.push(x / 5, zz / 5);
        const v = tone * (0.92 + at(x, zz) * 0.16);
        col.push(v * (i % 2 ? 1.02 : 0.96), v, v * 0.84);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, h.mats.terrain);
  mesh.name = 'mown-grass';
  mesh.receiveShadow = true;
  return mesh;
}

/** Paint on grass: the blades show through it, so its edge is broken and it thins out in places. */
function painted(size: number, px: number, draw: (c: CanvasRenderingContext2D, s: number) => void, seed: number): THREE.Mesh {
  const grain = fbm(256, seed, { oct: 4, fx: 40, fy: 40, gain: 0.7 });
  const wear = fbm(256, seed + 1, { oct: 3, fx: 5, fy: 5 });
  const map = canvasTex(px, px, (c) => {
    draw(c, px / size);
    const im = c.getImageData(0, 0, px, px);
    for (let y = 0; y < px; y++)
      for (let x = 0; x < px; x++) {
        const i = y * px + x;
        const k = grain[(y & 255) * 256 + (x & 255)];
        const w = wear[((y >> 2) & 255) * 256 + ((x >> 2) & 255)];
        im.data[i * 4 + 3] *= Math.min(1, Math.max(0, (k - 0.25 + (0.5 - w) * 0.2) * 5.5));
      }
    c.putImageData(im, 0, 0);
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, transparent: true, opacity: 0.94, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  shownOn(map, mesh);
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  return mesh;
}

/** The colours of the rings, from the middle outwards. The radii are those the points go by. */
export const RING_COLOURS = ['#f5c12e', '#d8392b', '#f7f4ea', '#2b6fd1'];

function rings(): THREE.Mesh {
  const R = RINGS[RINGS.length - 1].r;
  const mesh = painted(R * 2 + 0.6, 1024, (c, s) => {
    const m = c.canvas.width / 2;
    for (let i = RINGS.length - 1; i >= 0; i--) {
      c.fillStyle = RING_COLOURS[i];
      c.beginPath();
      c.arc(m, m, RINGS[i].r * s, 0, TAU);
      c.fill();
    }
    // a line of bare grass between the rings, and a cross in the very middle
    c.globalCompositeOperation = 'destination-out';
    c.lineWidth = 0.16 * s;
    for (const r of RINGS.slice(0, -1)) {
      c.beginPath();
      c.arc(m, m, r.r * s, 0, TAU);
      c.stroke();
    }
    c.globalCompositeOperation = 'source-over';
    c.strokeStyle = '#2a2f36';
    c.lineWidth = 0.34 * s;
    c.beginPath();
    for (const [x, y] of [[1, 1], [1, -1]]) {
      c.moveTo(m - x * 1.1 * s, m - y * 1.1 * s);
      c.lineTo(m + x * 1.1 * s, m + y * 1.1 * s);
    }
    c.stroke();
  }, 431);
  mesh.name = 'landing-rings';
  mesh.position.set(TARGET.x, 0.014, TARGET.z);
  return mesh;
}

function launchCircle(): THREE.Mesh {
  const size = (BALLOON.r + 0.4) * 2;
  const mesh = painted(size, 512, (c, s) => {
    const m = c.canvas.width / 2;
    c.strokeStyle = '#f7f4ea';
    c.lineWidth = 0.36 * s;
    c.beginPath();
    c.arc(m, m, BALLOON.r * s, 0, TAU);
    c.stroke();
    c.lineWidth = 0.24 * s;
    c.strokeRect(m - 1.15 * s, m - 1.15 * s, 2.3 * s, 2.3 * s);
  }, 441);
  mesh.name = 'launch-circle';
  mesh.position.set(BALLOON.x, 0.013, BALLOON.z);
  return mesh;
}

/** The concrete pad: a slab with a yellow edge and a white H in a circle, as on any helipad. */
function pad(b: Batches, colliders: THREE.BufferGeometry[]): void {
  const { x, z, r } = PAD;
  b.slabs.add(place(new THREE.CylinderGeometry(r, r + 0.05, 0.05, 48), x, 0.012, z), 0xc9cbca);
  const flat = (g: THREE.BufferGeometry, colour: number, y = 0.04): void => void b.paint.add(g.rotateX(-Math.PI / 2).translate(x, y, z), colour);
  flat(new THREE.RingGeometry(r - 0.5, r - 0.22, 64), 0xf2b21b);
  flat(new THREE.RingGeometry(4.5, 4.8, 56), 0xf6f4ec);
  // the H, to be read by a pilot who comes in from the south
  for (const s of [-1, 1]) b.paint.box(0.72, 0.006, 4.4, x + s * 1.35, 0.041, z, 0xf6f4ec);
  b.paint.box(2.0, 0.006, 0.72, x, 0.041, z, 0xf6f4ec);
  // lamps set into the edge
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * TAU;
    const [px, pz] = [x + Math.cos(a) * (r + 0.28), z + Math.sin(a) * (r + 0.28)];
    b.steel.cyl(0.09, 0.11, 0.1, px, 0, pz, 0x3b4148, 8);
    b.lamp.cyl(0.06, 0.075, 0.06, px, 0.1, pz, 0xeaf6ff, 8);
  }
  void colliders;
}

/** The briefing hut: boards, a tin roof, a hatch with a counter to the south, and what the pilots need on its shelf. */
function hut(b: Batches, n: Batches, colliders: THREE.BufferGeometry[]): void {
  const { x, z, w, d } = HUT;
  const H = 2.5;
  const front = z + d / 2;
  const back = z - d / 2;
  b.stone.box(w + 0.5, 0.16, d + 0.5, x, 0.08, z, 0xbfb9ad);
  const board = (cx: number, cz: number, len: number, along: 'x' | 'z', y0: number, y1: number): void => {
    // upright boards with a shadow line between them
    const m = Math.max(1, Math.round(len / 0.24));
    for (let i = 0; i < m; i++) {
      const t = -len / 2 + ((i + 0.5) * len) / m;
      const tone = [0xc99b62, 0xbf9058, 0xd1a46b][i % 3];
      if (along === 'x') b.timber.box(len / m - 0.012, y1 - y0, 0.06, cx + t, (y0 + y1) / 2, cz, tone, 0, 'turn');
      else b.timber.box(0.06, y1 - y0, len / m - 0.012, cx, (y0 + y1) / 2, cz + t, tone, 0, 'turn');
    }
  };
  const y0 = 0.16;
  board(x, back, w, 'x', y0, H);
  for (const s of [-1, 1]) board(x + (s * w) / 2, z, d, 'z', y0, H);
  // the front: a door at the left, a hatch with a counter at the right
  board(x, front, w, 'x', y0, 1.0);
  board(x, front, w, 'x', 2.12, H);
  board(x - w / 2 + 0.42, front, 0.84, 'x', 1.0, 2.12);
  board(x + w / 2 - 0.16, front, 0.32, 'x', 1.0, 2.12);
  for (const cx of [x - w / 2 + 0.88, x + w / 2 - 0.34]) b.timber.box(0.09, 1.2, 0.1, cx, 1.56, front, 0x8a5f36, 0, 'box');
  b.timber.box(w - 1.1, 0.07, 0.62, x + 0.28, 1.04, front + 0.12, 0xe0b87f, 0, 'turn');
  for (const cx of [x - 0.9, x + 1.6]) b.timber.beam([cx, 0.66, front + 0.04], [cx, 1.0, front + 0.36], 0.06, 0x8a5f36);
  // the hatch's flap, propped open like an awning
  b.paint.add(place(new THREE.BoxGeometry(w - 1.2, 0.05, 1.05), x + 0.28, 2.36, front + 0.5, -0.24), 0x2b6fd1);
  for (const cx of [x - 0.95, x + 1.5]) b.steel.beam([cx, 1.5, front + 0.05], [cx, 2.3, front + 0.82], 0.022, 0x6b737c);
  // the roof: two tin sheets with ribs, and a ridge
  for (const s of [-1, 1]) {
    const g = new THREE.BoxGeometry(w + 0.8, 0.05, d / 2 + 0.55);
    b.paint.add(place(g, x, H + 0.34, z + (s * (d + 0.6)) / 4, s * 0.36), 0xe9ecef);
    for (let i = 0; i <= 10; i++) b.paint.add(place(new THREE.BoxGeometry(0.035, 0.05, d / 2 + 0.55), x - (w + 0.7) / 2 + (i * (w + 0.7)) / 10, H + 0.375, z + (s * (d + 0.6)) / 4, s * 0.36), 0xc4ccd4);
  }
  b.paint.box(w + 0.84, 0.08, 0.22, x, H + 0.72, z, 0x2b6fd1);
  for (const s of [-1, 1]) {
    const g = new THREE.BufferGeometry();
    const gx = x + (s * w) / 2;
    const tri = [[gx, H, back], [gx, H, front], [gx, H + 0.64, z]];
    if (s < 0) tri.reverse();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...tri[0], ...tri[2], ...tri[1]], 3));
    b.timber.add(g, 0xbf9058);
  }
  // inside: a dark back, shelves with helmets, and a lamp over the counter
  n.paint.box(w - 0.14, 2.2, 0.03, x, 1.3, back + 0.06, 0x5b4632);
  n.timber.box(w - 1.4, 0.04, 0.34, x + 0.3, 1.36, back + 0.24, 0xd0a56c, 0, 'turn');
  n.timber.box(w - 1.4, 0.04, 0.34, x + 0.3, 1.86, back + 0.24, 0xd0a56c, 0, 'turn');
  const caps = [0xf4f4f0, 0xd8392b, 0x2b6fd1, 0xf2b21b, 0xf4f4f0];
  caps.forEach((c, i) => {
    n.paint.add(place(new THREE.SphereGeometry(0.135, 14, 8, 0, TAU, 0, 1.75), x - 0.85 + i * 0.52, 1.5, back + 0.24), c);
    n.paint.add(place(new THREE.CapsuleGeometry(0.1, 0.16, 3, 8), x - 0.75 + i * 0.52, 2.0, back + 0.24, 0, 0, Math.PI / 2), caps[(i + 2) % 5]);
  });
  b.lamp.box(0.5, 0.05, 0.09, x + 0.28, 2.2, front - 0.1, 0xfff3d6);
  // on the counter: a map, a pair of field glasses and a mug
  n.plates.add(0.86, 0.44, [x + 0.1, 1.079, front + 0.14], (c, pw, ph) => {
    c.fillStyle = '#f6f1e2';
    c.fillRect(0, 0, pw, ph);
    c.fillStyle = '#bcd9a8';
    c.fillRect(pw * 0.3, ph * 0.08, pw * 0.66, ph * 0.84);
    c.fillStyle = '#8fc1de';
    c.fillRect(pw * 0.04, ph * 0.08, pw * 0.26, ph * 0.84);
    c.strokeStyle = '#8a7a5c';
    c.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.ellipse(pw * 0.62, ph * 0.5, pw * (0.06 + i * 0.05), ph * (0.08 + i * 0.07), 0.3, 0, TAU);
      c.stroke();
    }
    c.strokeStyle = '#d8392b';
    c.lineWidth = 3;
    c.setLineDash([8, 5]);
    c.beginPath();
    c.moveTo(pw * 0.42, ph * 0.76);
    c.quadraticCurveTo(pw * 0.6, ph * 0.1, pw * 0.86, ph * 0.4);
    c.stroke();
  }, { rx: -Math.PI / 2 });
  n.paint.cyl(0.042, 0.038, 0.1, x + 1.2, 1.075, front + 0.2, 0xd8392b, 12);
  // the name over the hatch
  b.plates.add(2.5, 0.36, [x + 0.28, 2.66, front + 0.36], (c, pw, ph) => {
    c.fillStyle = '#143f80';
    c.beginPath();
    c.roundRect(0, 0, pw, ph, ph * 0.18);
    c.fill();
    c.fillStyle = '#ffffff';
    c.font = `800 ${ph * 0.56}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('Briefing hut', pw / 2, ph * 0.54, pw * 0.9);
  }, { px: 320 });
  colliders.push(boxCollider(x, 1.4, z, w + 0.1, 2.8, d + 0.1), boxCollider(x + 0.28, 0.6, front + 0.2, w - 1.1, 1.2, 0.56));
}

/** A board by the path with the dive in four lines. The figures are those of the model. */
function board(b: Batches, n: Batches, colliders: THREE.BufferGeometry[]): void {
  const [x, z, yaw] = [128.6, -41.4, 0.1];
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  for (const k of [b.timber, b.paint, n.plates]) k.xf = m;
  for (const s of [-1, 1]) b.timber.box(0.1, 2.1, 0.1, s * 1.02, 1.05, 0, 0x8a5f36, 0, 'box');
  b.timber.box(2.3, 0.08, 0.2, 0, 2.14, 0.02, 0x8a5f36, 0, 'turn');
  b.paint.box(1.98, 1.28, 0.05, 0, 1.4, 0, 0x143f80);
  n.plates.add(1.9, 1.2, [0, 1.4, 0.03], (c, w, h) => {
    c.fillStyle = '#fbf8ef';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#143f80';
    c.fillRect(0, 0, w, h * 0.21);
    c.fillStyle = '#ffffff';
    c.font = `800 ${h * 0.12}px ${FONT}`;
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillText('Your first jump', w * 0.05, h * 0.112, w * 0.9);
    const lines = ['Sit at the open door and pull up the red lever.', 'Jump at 1500 m and lie flat on the air.', 'Pull the red handle at 500 m.', 'Steer to the rings with the two yellow handles.'];
    lines.forEach((t, i) => {
      const y = h * (0.32 + i * 0.185);
      c.fillStyle = '#2b6fd1';
      c.beginPath();
      c.arc(w * 0.075, y, h * 0.058, 0, TAU);
      c.fill();
      c.fillStyle = '#ffffff';
      c.font = `800 ${h * 0.076}px ${FONT}`;
      c.textAlign = 'center';
      c.fillText(String(i + 1), w * 0.075, y + 1);
      c.fillStyle = '#14213a';
      c.textAlign = 'left';
      c.font = `700 ${h * 0.072}px ${BODY}`;
      c.fillText(t, w * 0.135, y, w * 0.84);
    });
  }, { px: 440 });
  for (const k of [b.timber, b.paint, n.plates]) k.xf = null;
  colliders.push(boxCollider(x, 1.1, z, 2.3, 2.2, 0.24, yaw));
}

/** Gas bottles, a fan, a drum of fuel and a trolley: what a small airfield has standing about. */
function clutter(b: Batches, colliders: THREE.BufferGeometry[]): void {
  // by the balloon: spare gas bottles on a rack, and the fan that blows the envelope up
  const [gx, gz] = [163.9, -40.6];
  b.timber.box(1.7, 0.1, 0.6, gx, 0.12, gz, 0x9a7146, 0, 'turn');
  for (let i = 0; i < 4; i++) {
    const cx = gx - 0.6 + i * 0.4;
    b.steel.cyl(0.15, 0.15, 0.78, cx, 0.17, gz, 0xaab2ba, 14);
    b.steel.add(place(new THREE.SphereGeometry(0.15, 12, 6, 0, TAU, 0, Math.PI / 2), cx, 0.95, gz, 0, 0, 0, [1, 0.55, 1]), 0xaab2ba);
    b.paint.cyl(0.152, 0.152, 0.12, cx, 0.6, gz, 0xd8392b, 14);
    b.steel.cyl(0.05, 0.06, 0.1, cx, 1.0, gz, 0x555d66, 8);
  }
  colliders.push(boxCollider(gx, 0.6, gz, 1.7, 1.2, 0.6));
  const [fx, fz] = [150.2, -52.8];
  b.steel.add(place(new THREE.TorusGeometry(0.52, 0.045, 8, 28), fx, 0.72, fz, 0, Math.PI / 2 - 0.2, 0), 0x3b4148);
  b.steel.add(place(new THREE.TorusGeometry(0.28, 0.02, 6, 22), fx, 0.72, fz, 0, Math.PI / 2 - 0.2, 0), 0x3b4148);
  for (let i = 0; i < 4; i++) b.paint.add(place(new THREE.BoxGeometry(0.48, 0.13, 0.02).translate(0.24, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ((i / 4) * TAU + 0.4)), fx, 0.72, fz, 0, Math.PI / 2 - 0.2, 0), 0xf2b21b);
  for (const s of [-1, 1]) b.steel.beam([fx - 0.1, 0.06, fz + s * 0.46], [fx, 0.4, fz + s * 0.36], 0.05, 0x3b4148);
  b.steel.box(0.3, 0.26, 0.34, fx - 0.16, 0.42, fz, 0xd8392b);
  colliders.push(boxCollider(fx, 0.7, fz, 0.5, 1.4, 1.2));
  // by the pad: drums on a pallet, a red bucket and an extinguisher on its stand
  const [dx, dz] = [128.4, -58.4];
  b.timber.box(1.5, 0.12, 1.1, dx, 0.08, dz, 0x9a7146, 0, 'turn');
  for (const [ox, oz, c] of [[-0.36, -0.1, 0x2b6fd1], [0.34, 0.08, 0x2b6fd1]] as const) {
    b.paint.cyl(0.29, 0.29, 0.86, dx + ox, 0.14, dz + oz, c, 18);
    for (const y of [0.42, 0.72]) b.paint.cyl(0.3, 0.3, 0.03, dx + ox, y, dz + oz, 0x245aa8, 18);
  }
  colliders.push(boxCollider(dx, 0.5, dz, 1.4, 1, 1));
  const [ex, ez] = [143.9, -44.4];
  b.steel.box(0.05, 1.2, 0.05, ex, 0.6, ez, 0x6b737c);
  b.paint.box(0.34, 0.24, 0.03, ex, 1.2, ez + 0.03, 0xd8392b);
  b.paint.cyl(0.085, 0.085, 0.46, ex, 0.28, ez + 0.13, 0xd8392b, 12);
  b.steel.cyl(0.03, 0.04, 0.09, ex, 0.74, ez + 0.13, 0x23272e, 8);
  colliders.push(cylinderCollider(ex, ez + 0.06, 0.2, 1.3));
}

/** Two benches at the edge of the rings, to watch the others come down. */
function benches(b: Batches, colliders: THREE.BufferGeometry[]): void {
  for (const [x, z, yaw] of [[124.8, -18.6, Math.PI / 2], [124.8, -9.4, Math.PI / 2]] as const) {
    const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
    b.timber.xf = b.steel.xf = m;
    for (let i = 0; i < 3; i++) b.timber.box(2.0, 0.05, 0.13, 0, 0.44, -0.16 + i * 0.15, 0xc99b62, 0, 'turn');
    for (let i = 0; i < 2; i++) b.timber.box(2.0, 0.12, 0.04, 0, 0.66 + i * 0.17, -0.27 - i * 0.03, 0xc99b62, 0, 'turn');
    for (const s of [-1, 1]) {
      b.steel.box(0.06, 0.44, 0.4, s * 0.82, 0.21, 0, 0x3b4148);
      b.steel.beam([s * 0.82, 0.4, -0.22], [s * 0.82, 0.92, -0.33], 0.05, 0x3b4148);
    }
    b.timber.xf = b.steel.xf = null;
    colliders.push(boxCollider(x, 0.4, z, 2.0, 0.8, 0.55, yaw));
  }
}

export interface Windsock {
  object: THREE.Object3D;
  update(t: number, reducedMotion: boolean): void;
}

/** The windsock: a striped sleeve that the wind near the ground fills. It points the way the wind blows, to the east. */
function windsock(b: Batches, colliders: THREE.BufferGeometry[], toward: number): Windsock {
  const { x, z, h } = WINDSOCK;
  b.steel.cyl(0.05, 0.08, h, x, 0, z, 0xe9ecef, 10);
  b.stone.cyl(0.32, 0.36, 0.14, x, 0, z, KERB, 12);
  b.paint.add(place(new THREE.SphereGeometry(0.09, 10, 8), x, h + 0.06, z), 0xd8392b);
  colliders.push(cylinderCollider(x, z, 0.16, 3));
  // the sleeve, five bands, stiff near the ring and softer towards its end
  const pos: number[] = [];
  const col: number[] = [];
  const L = 2.5;
  const n = 15;
  const around = 14;
  const radius = (u: number): number => 0.34 - 0.17 * u;
  const c = new THREE.Color();
  for (let i = 0; i < n; i++)
    for (let j = 0; j < around; j++) {
      const p = (k: number, a: number): [number, number, number] => [(k / n) * L, Math.sin((a / around) * TAU) * radius(k / n), Math.cos((a / around) * TAU) * radius(k / n)];
      const [q, r, s, t] = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)];
      pos.push(...q, ...r, ...s, ...q, ...s, ...t);
      c.setHex(Math.floor((i / n) * 5) % 2 ? 0xfbf8ef : 0xe5532f);
      for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const rest = g.attributes.position.array.slice();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }));
  mesh.castShadow = true;
  // it is moved by hand each frame, so it is not baked into the field's far view
  mesh.userData.live = true;
  const object = new THREE.Group();
  object.name = 'windsock';
  object.position.set(x, h - 0.2, z);
  object.rotation.y = toward;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.02, 6, 20).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6b737c, roughness: 0.5 }));
  ring.userData.live = true;
  object.add(mesh, ring);
  const p = g.attributes.position as THREE.BufferAttribute;
  return {
    object,
    update(t, reducedMotion) {
      const k = reducedMotion ? 0.25 : 1;
      object.rotation.y = toward + Math.sin(t * 0.34) * 0.16 * k;
      // a light wind: the sleeve half fills and hangs down towards its end
      for (let i = 0; i < p.count; i++) {
        const u = rest[i * 3] / L;
        const sag = -0.85 * u * u + Math.sin(t * 5.2 - u * 7) * 0.05 * u * k;
        p.setXYZ(i, rest[i * 3] * (1 - 0.13 * u), rest[i * 3 + 1] + sag, rest[i * 3 + 2] + Math.sin(t * 3.9 - u * 5) * 0.06 * u * k);
      }
      p.needsUpdate = true;
    },
  };
}

export interface Field {
  /** what is seen from outside, and what is too small to be */
  outer: THREE.Object3D[];
  green: Green;
  windsock: Windsock;
}

/** @param wind which way the wind near the ground blows, as a turn about y that brings +x to it */
export function buildField(h: HallCtx, b: Batches, n: Batches, colliders: THREE.BufferGeometry[], posts: THREE.Vector3[], wind: number): Field {
  // the paved way from the gateway, with a branch to the pad and one to the balloon
  const flat = (minX: number, maxX: number, minZ: number, maxZ: number, y = 0.016): void => {
    const g = new THREE.PlaneGeometry(maxX - minX, maxZ - minZ).rotateX(-Math.PI / 2);
    b.pavers.add(place(g, (minX + maxX) / 2, y, (minZ + maxZ) / 2), SLAB);
  };
  flat(WAY.minX - 0.6, WAY.maxX, WAY.minZ, WAY.maxZ);
  flat(131.2, 136.4, PAD.z + 7.6, WAY.minZ);
  flat(119.2, 123.4, HUT.z + HUT.d / 2 + 0.2, WAY.minZ);
  for (const [x0, x1, z] of [[WAY.minX, WAY.maxX, WAY.maxZ], [WAY.minX, 119.2, WAY.minZ], [123.4, 131.2, WAY.minZ], [136.4, WAY.maxX, WAY.minZ]] as const) b.stone.box(x1 - x0, 0.07, 0.14, (x0 + x1) / 2, 0.02, z, KERB);
  b.stone.box(0.14, 0.07, WAY.maxZ - WAY.minZ, WAY.maxX, 0.02, (WAY.minZ + WAY.maxZ) / 2, KERB);

  pad(b, colliders);
  hut(b, n, colliders);
  board(b, n, colliders);
  clutter(b, colliders);
  benches(b, colliders);
  for (const p of Object.values(POSTS)) hallChallengePost(b.paint, colliders, p);
  const sock = windsock(b, colliders, wind);

  // lamps along the way and round the field
  for (const [x, z, yaw] of [[118, -32.2, Math.PI], [129.6, -32.2, Math.PI], [141.8, -38.8, 0], [150.6, -32.2, Math.PI], [124.2, -53.6, Math.PI / 2], [145.4, -57.4, -Math.PI / 2], [166.6, -38.4, -Math.PI / 2], [126, -24, 0.9], [156, -24, -0.9], [126, -1.6, 2.2], [156, -1.6, -2.2]]) lampPost(b, colliders, posts, x, z, yaw);

  // planting: trees only at the edges, where nothing flies low
  const green = makeGreen(h, b, 'sky', colliders, posts, 1818);
  const k = green.kit;
  const R = rng(97);
  for (const [x, z, s] of [[117.4, -62.6, 1.0], [117.0, -55.6, 0.9], [166.4, -29.6, 1.0], [167.0, -17.6, 0.9], [166.6, -5.8, 1.05], [117.4, -26.4, 1.0], [116.8, -14.8, 0.9], [117.4, -3.0, 1.05]]) flowerTree(k, x, z, 0, s, R() < 0.5 ? 0xf3b8c8 : 0xf7e2a0);
  for (const [x, z] of [[125.6, -63.2], [148.4, -63.4], [167.2, -62.8]]) mast(k, x, z, 0.9);
  hedge(k, AREA.minX + 0.8, -39.6, AREA.minX + 0.8, -64.8, 1.1, 0.9, true);
  hedge(k, AREA.minX + 0.8, -31.4, AREA.minX + 0.8, 7.6, 1.1, 0.9, true);
  for (const [x, z, r] of [[118.4, -45.4, 0.5], [124.6, -46.2, 0.42], [124.7, -47.8, 0.5], [118.3, -49.4, 0.46], [152.6, -32.4, 0.4], [153.2, -38.6, 0.4]]) shrub(k, x, 0, z, r);
  // the mower does not reach the edges: longer grass there
  const free = (x: number, z: number): boolean => {
    const edge = Math.min(x - AREA.minX, AREA.maxX - x, z - AREA.minZ, AREA.maxZ - z);
    if (edge < 0.4 || (z > WAY.minZ - 0.5 && z < WAY.maxZ + 0.5 && x < WAY.maxX)) return false;
    return edge < 3.4 - 1.5 * Math.sin(x * 0.7) * Math.cos(z * 0.6);
  };
  tufts(k, { minX: AREA.minX + 0.3, maxX: AREA.maxX - 0.3, minZ: AREA.minZ + 0.3, maxZ: AREA.maxZ - 0.3 }, free, 0.62);

  return { outer: [stripes(h), rings(), launchCircle()], green, windsock: sock };
}
