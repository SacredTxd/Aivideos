// The food stand beside the way to the camp: a small kitchen under a striped awning that sells burgers and cola, with
// a big burger and a big glass on its roof, and two tables. The five benches beside it are exhibits of their own.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import { BODY, FONT } from '../campus/base/signs';
import { lampPost, type Batches } from '../hall';
import { STAND } from './layout';

const RED = 0xc8372d;
const CREAM = 0xfbf3e2;
const DARK = 0x262a30;
const STEEL = 0xb9c0c6;
const TEAK = 0xb07d49;
export const BUN = 0xd99a4e;
export const COLA = 0x3a1a10;

/** One burger, its underside at the origin and r wide on each side: the parts from the bottom up. */
export function burger(r: number): { geo: THREE.BufferGeometry; colour: number }[] {
  const disc = (rad: number, h: number, y: number, n = 24) => new THREE.CylinderGeometry(rad, rad, h, n).translate(0, y + h / 2, 0);
  const top = new THREE.SphereGeometry(r, 24, 9, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1);
  const seeds = Array.from({ length: 22 }, (_, i) => {
    const a = i * 2.4;
    const s = 0.12 + 0.62 * Math.sqrt((i + 0.5) / 22);
    const y = Math.sqrt(1 - s * s) * 0.62;
    return new THREE.SphereGeometry(r * 0.045, 6, 4).translate(Math.cos(a) * s * r, (0.72 + y) * r, Math.sin(a) * s * r);
  });
  return [
    { geo: disc(r * 0.96, r * 0.26, 0), colour: BUN },
    { geo: disc(r * 1.08, r * 0.05, r * 0.26), colour: 0x5fa347 },
    { geo: disc(r * 1.02, r * 0.22, r * 0.31), colour: 0x5b3320 },
    { geo: new THREE.BoxGeometry(r * 1.62, r * 0.05, r * 1.62).translate(0, r * 0.555, 0), colour: 0xf4b52e },
    { geo: disc(r * 0.98, r * 0.12, r * 0.58), colour: 0xc9382c },
    { geo: disc(r, r * 0.03, r * 0.69), colour: BUN },
    { geo: top.translate(0, r * 0.72, 0), colour: BUN },
    ...seeds.map((geo) => ({ geo, colour: 0xfbeccb })),
  ];
}

export function buildStand(b: Batches, colliders: THREE.BufferGeometry[], posts: THREE.Vector3[]): void {
  const S = STAND;
  const m = new THREE.Matrix4().makeRotationY(S.yaw).setPosition(S.x, 0, S.z);
  const all = [b.stone, b.paint, b.steel, b.timber, b.glass, b.lamp, b.plates];
  for (const x of all) x.xf = m;
  const [W, D] = [S.width, S.depth];
  const H = 2.5;
  /* ---- the kitchen: open to the front over a counter ---- */
  b.stone.box(W + 0.1, 0.1, D + 0.1, 0, 0.05, 0, 0xb7b3aa);
  b.paint.box(W, H, 0.1, 0, H / 2, -D / 2 + 0.05, CREAM);
  for (const s of [-1, 1]) {
    b.paint.box(0.1, H, D, s * (W / 2 - 0.05), H / 2, 0, CREAM);
    b.paint.box(0.16, H, 0.16, s * (W / 2 - 0.05), H / 2, D / 2 - 0.05, RED);
  }
  b.paint.box(W, 0.98, 0.1, 0, 0.49, D / 2 - 0.05, RED);
  for (let i = 0; i < 6; i++) b.paint.box(0.26, 0.84, 0.012, -1.3 + i * 0.52, 0.5, D / 2 + 0.006, CREAM);
  b.steel.box(W - 0.1, 0.05, 0.6, 0, 1.0, D / 2 + 0.02, STEEL);
  b.paint.box(W + 0.12, 0.1, D + 0.12, 0, H + 0.05, 0, DARK);
  b.lamp.box(W - 0.7, 0.04, 0.22, 0, H - 0.03, 0, 0xfff3d8);
  // the griddle at the back with its hood, and two patties on it
  b.steel.box(1.15, 0.9, 0.55, -0.85, 0.45, -D / 2 + 0.4, 0x8f979e);
  b.steel.box(1.05, 0.03, 0.46, -0.85, 0.915, -D / 2 + 0.4, 0x3a3f45);
  b.steel.box(1.15, 0.3, 0.5, -0.85, 2.05, -D / 2 + 0.38, STEEL);
  for (const x of [-1.1, -0.85, -0.6]) b.paint.add(new THREE.CylinderGeometry(0.075, 0.075, 0.025, 16).translate(x, 0.945, -D / 2 + 0.42), 0x5b3320);
  // shelves with bottles of cola and buns
  for (const y of [1.25, 1.7]) b.timber.box(1.3, 0.035, 0.24, 0.8, y, -D / 2 + 0.24, TEAK);
  for (let i = 0; i < 7; i++) {
    const x = 0.26 + i * 0.18;
    b.paint.add(new THREE.CylinderGeometry(0.045, 0.05, 0.2, 10).translate(x, 1.37, -D / 2 + 0.24), COLA);
    b.paint.add(new THREE.CylinderGeometry(0.018, 0.04, 0.08, 10).translate(x, 1.51, -D / 2 + 0.24), COLA);
    b.paint.add(new THREE.CylinderGeometry(0.02, 0.02, 0.025, 8).translate(x, 1.56, -D / 2 + 0.24), RED);
    if (i < 6) b.paint.add(new THREE.SphereGeometry(0.075, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(x + 0.08, 1.72, -D / 2 + 0.24), BUN);
  }
  // on the counter: two burgers on a tray, two glasses, napkins
  b.paint.box(0.52, 0.02, 0.3, -0.95, 1.035, D / 2 + 0.06, 0x2f3944);
  for (const x of [-1.08, -0.82]) for (const p of burger(0.075)) b.paint.add(p.geo.translate(x, 1.045, D / 2 + 0.06), p.colour);
  for (const x of [0.95, 1.13]) {
    b.paint.add(new THREE.CylinderGeometry(0.036, 0.03, 0.12, 12).translate(x, 1.09, D / 2 + 0.08), COLA);
    b.glass.add(new THREE.CylinderGeometry(0.042, 0.034, 0.16, 12, 1, true).translate(x, 1.105, D / 2 + 0.08), 0xffffff);
  }
  b.paint.box(0.14, 0.08, 0.14, 0.6, 1.065, D / 2 + 0.02, 0xffffff);

  /* ---- the awning, striped, sloping down to the front, with a scalloped edge ---- */
  const n = 11;
  const w = (W + 0.3) / n;
  const [y0, y1, z0, z1] = [H - 0.02, H - 0.5, D / 2 - 0.02, D / 2 + 1.05];
  const slope = Math.atan2(y0 - y1, z1 - z0);
  for (let i = 0; i < n; i++) {
    const x = -(W + 0.3) / 2 + (i + 0.5) * w;
    const colour = i % 2 ? CREAM : RED;
    b.paint.add(place(new THREE.BoxGeometry(w, 0.025, Math.hypot(z1 - z0, y0 - y1)), x, (y0 + y1) / 2, (z0 + z1) / 2, slope), colour);
    b.paint.add(new THREE.CylinderGeometry(w / 2, w / 2, 0.02, 14, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(x, y1 - 0.0, z1), colour);
  }
  for (const s of [-1, 1]) b.steel.cyl(0.025, 0.025, y1, s * (W / 2 + 0.08), 0, z1 - 0.06, STEEL, 10);

  /* ---- on the roof: the name, a big burger and a big glass of cola ---- */
  b.paint.box(1.32, 0.46, 0.07, 0.02, H + 0.44, D / 2 - 0.1, RED);
  for (const s of [-1, 1]) b.steel.box(0.04, 0.14, 0.04, s * 0.5, H + 0.15, D / 2 - 0.11, DARK);
  for (const s of [1, -1])
    b.plates.add(1.26, 0.4, [0.02, H + 0.44, D / 2 - 0.1 + s * 0.04], (c, cw, ch) => {
      c.fillStyle = '#c8372d';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#fffaf0';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${ch * 0.36}px ${FONT}`;
      c.fillText('Burgers', cw / 2, ch * 0.3, cw * 0.94);
      c.fillText('and cola', cw / 2, ch * 0.72, cw * 0.94);
    }, { px: 260, ry: s > 0 ? 0 : Math.PI });
  for (const p of burger(0.48)) b.paint.add(p.geo.translate(-1.1, H + 0.12, -0.25), p.colour);
  b.paint.add(new THREE.CylinderGeometry(0.27, 0.21, 0.78, 24).translate(1.12, H + 0.5, -0.25), COLA);
  b.glass.add(new THREE.CylinderGeometry(0.31, 0.23, 0.98, 24, 1, true).translate(1.12, H + 0.59, -0.25), 0xffffff);
  for (const [x, y, z, r] of [[1.02, 0.92, -0.18, 0.4], [1.22, 0.94, -0.28, -0.3], [1.1, 0.95, -0.4, 0.9]] as const) b.paint.add(place(new THREE.BoxGeometry(0.17, 0.17, 0.17), x, H + y, z, 0.3, r, 0.2), 0xe6f6fb);
  b.paint.add(place(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 10), 1.26, H + 0.98, -0.2, 0, 0, -0.22), 0xffffff);

  /* ---- the menu on the front of the counter: what the benches are about ---- */
  b.plates.add(1.28, 0.66, [0.02, 0.52, D / 2 + 0.016], (c, cw, ch) => {
    c.fillStyle = '#1f2a33';
    c.fillRect(0, 0, cw, ch);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${ch * 0.17}px ${FONT}`;
    c.fillText('Science on the side', cw / 2, ch * 0.17, cw * 0.92);
    c.font = `600 ${ch * 0.125}px ${BODY}`;
    ['Ice, fizz and pressure', 'A recipe in moles', 'The energy in a burger'].forEach((t, i) => c.fillText(t, cw / 2, ch * (0.42 + i * 0.2), cw * 0.92));
  }, { px: 300 });
  for (const x of all) x.xf = null;

  const put = (x: number, y: number, z: number, cw: number, ch: number, d: number): void => {
    const p = new THREE.Vector3(x, y, z).applyMatrix4(m);
    colliders.push(boxCollider(p.x, p.y, p.z, cw, ch, d, S.yaw));
  };
  put(0, 1.8, 0, W, 3.6, D);
  put(0, 0.55, D / 2 + 0.12, W, 1.1, 0.44);
  for (const s of [-1, 1]) put(s * (W / 2 + 0.08), 1.1, z1 - 0.06, 0.1, 2.2, 0.1);
  lampPost(b, colliders, posts, 72.95, 74.95, Math.PI / 2);
}

/** a round table and two stools, for whoever has bought something */
export function table(b: Batches, colliders: THREE.BufferGeometry[], x: number, z: number): void {
  b.steel.cyl(0.03, 0.05, 0.72, x, 0, z, DARK, 10);
  b.steel.cyl(0.26, 0.28, 0.02, x, 0, z, DARK, 20);
  b.timber.cyl(0.4, 0.4, 0.035, x, 0.72, z, 0xc49762, 28);
  for (const a of [0.5, 0.5 + Math.PI]) {
    const [sx, sz] = [x + Math.cos(a) * 0.68, z + Math.sin(a) * 0.68];
    b.steel.cyl(0.025, 0.04, 0.45, sx, 0, sz, DARK, 8);
    b.paint.cyl(0.17, 0.17, 0.05, sx, 0.45, sz, RED, 18);
    colliders.push(cylinderCollider(sx, sz, 0.18, 0.5));
  }
  colliders.push(cylinderCollider(x, z, 0.4, 0.76));
}
