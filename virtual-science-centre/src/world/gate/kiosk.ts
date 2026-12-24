// The welcome kiosk beside the avenue, and the board with the plan of the museum.
import * as THREE from 'three';
import { boxCollider, place } from '../../core/geo';
import { BODY, FONT } from '../campus/base/signs';
import type { Batches } from '../hall';
import { drawKey, drawPlan } from '../main/plan';
import { KIOSK, PLAN } from './layout';

const TEAL = 0x146b5a;
const CREAM = 0xf1ecdf;
const DARK = 0x262a30;
const TEAK = 0xb07d49;

export function buildKiosk(b: Batches, colliders: THREE.BufferGeometry[]): void {
  const K = KIOSK;
  const m = new THREE.Matrix4().makeRotationY(K.yaw).setPosition(K.x, 0, K.z);
  const all = [b.stone, b.paint, b.steel, b.timber, b.glass, b.lamp, b.plates];
  for (const x of all) x.xf = m;
  const W = 4.4;
  const D = 2.5;
  const H = 2.75;
  /* ---- a small house with a wide window over a counter; it faces +z ---- */
  b.stone.box(W + 0.3, 0.12, D + 0.3, 0, 0.06, 0, 0xb7b3aa);
  b.paint.box(W, H, 0.14, 0, H / 2, -D / 2 + 0.07, CREAM);
  for (const s of [-1, 1]) b.paint.box(0.14, H, D, s * (W / 2 - 0.07), H / 2, 0, CREAM);
  b.paint.box(W, 1.0, 0.14, 0, 0.5, D / 2 - 0.07, TEAL);
  b.paint.box(W, 0.4, 0.14, 0, H - 0.2, D / 2 - 0.07, TEAL);
  for (const s of [-1, 1]) b.paint.box(0.5, H, 0.14, s * (W / 2 - 0.25), H / 2, D / 2 - 0.07, TEAL);
  for (let i = 0; i < 9; i++) b.timber.box(0.36, 0.86, 0.03, -1.6 + i * 0.4, 0.5, D / 2 + 0.015, TEAK, 0, 'turn');
  // the counter, inside and out
  b.timber.box(W - 0.6, 0.07, 0.75, 0, 1.04, D / 2 + 0.05, 0xc49762);
  // inside: a pale back wall with shelves, lit from above
  b.lamp.box(W - 1, 0.05, 0.3, 0, H - 0.05, 0.1, 0xfff3d8);
  b.paint.box(W - 0.3, 0.05, D - 0.2, 0, H - 0.01, 0, 0xf7f3e9);
  for (const y of [1.35, 1.85]) b.timber.box(2.6, 0.04, 0.26, 0.5, y, -D / 2 + 0.28, TEAK);
  [0xd8402f, 0x1c7f9c, 0xf2c230, 0x5b49b5, 0x2f7d3b, 0xff7a5c, 0x1d4f86, 0xe2a91a].forEach((col, i) => b.paint.box(0.2, 0.28, 0.05, -0.55 + i * 0.29, (i % 2 ? 1.85 : 1.35) + 0.16, -D / 2 + 0.3, col));
  // sun hats and maps on the counter
  for (const [x, col] of [[-1.25, 0xf2c230], [-1.0, 0x1c7f9c]] as const) b.paint.box(0.2, 0.05, 0.28, x, 1.1, D / 2 + 0.12, col, 0.2);
  b.steel.cyl(0.07, 0.09, 0.04, 1.2, 1.075, D / 2 + 0.12, 0xb98a35, 14);
  b.steel.add(place(new THREE.SphereGeometry(0.075, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 1.2, 1.11, D / 2 + 0.12), 0xb98a35);

  /* ---- a wide thin roof that leans forward over the counter ---- */
  b.paint.add(place(new THREE.BoxGeometry(W + 1.3, 0.14, D + 2.1), 0, H + 0.22, 0.35, -0.07), 0xf4f1e8);
  b.timber.add(place(new THREE.BoxGeometry(W + 1.1, 0.03, D + 1.9), 0, H + 0.135, 0.35, -0.07), 0xc49762);
  b.paint.add(place(new THREE.BoxGeometry(W + 1.32, 0.2, 0.06), 0, H + 0.31, D / 2 + 1.41, -0.07), TEAL);
  for (const s of [-1, 1]) b.steel.cyl(0.045, 0.045, H + 0.2, s * (W / 2 + 0.35), 0, D / 2 + 1.1, DARK, 10);
  // the sign stands on the edge of the roof
  b.paint.box(2.9, 0.62, 0.08, 0, H + 0.76, D / 2 + 1.2, TEAL);
  for (const s of [-1, 1]) b.steel.box(0.05, 0.3, 0.05, s * 1.1, H + 0.4, D / 2 + 1.18, DARK);
  b.plates.add(
    2.8, 0.54, [0, H + 0.76, D / 2 + 1.245],
    (c, w, h) => {
      c.fillStyle = '#146b5a';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffffff';
      c.font = `800 ${h * 0.7}px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('Welcome', w / 2, h * 0.54);
    },
    { px: 220 },
  );
  for (const x of all) x.xf = null;
  const put = (x: number, y: number, z: number, w: number, h: number, d: number) => {
    const p = new THREE.Vector3(x, y, z).applyMatrix4(m);
    colliders.push(boxCollider(p.x, p.y, p.z, w, h, d, K.yaw));
  };
  put(0, 1.5, 0, W, 3, D);
  put(0, 0.55, D / 2 + 0.2, W - 0.6, 1.1, 0.5);
  for (const s of [-1, 1]) put(s * (W / 2 + 0.35), 1.4, D / 2 + 1.1, 0.12, 2.8, 0.12);
}

export function buildPlanBoard(b: Batches, colliders: THREE.BufferGeometry[]): void {
  const P = PLAN;
  const m = new THREE.Matrix4().makeRotationY(P.yaw).setPosition(P.x, 0, P.z);
  const all = [b.stone, b.paint, b.steel, b.lamp, b.plates];
  for (const x of all) x.xf = m;
  b.stone.box(3.0, 0.14, 0.7, 0, 0.07, -0.05, 0xb7b3aa);
  b.paint.box(2.7, 1.95, 0.14, 0, 1.45, -0.09, 0x17384a);
  for (const s of [-1, 1]) b.steel.box(0.1, 2.6, 0.12, s * 1.4, 1.3, -0.09, DARK);
  b.steel.beam([-1.4, 2.6, -0.09], [1.4, 2.6, -0.09], 0.1, DARK);
  b.lamp.box(2.4, 0.04, 0.12, 0, 2.53, 0.02, 0xfff3d8);
  // the same plan on both sides: people read it on the way in and on the way out
  for (const s of [1, -1]) b.plates.add(
    2.56, 1.8, [0, 1.45, s > 0 ? -0.015 : -0.165],
    (c, w, h) => {
      c.fillStyle = '#f6f1e4';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#17384a';
      c.fillRect(0, 0, w, h * 0.13);
      c.fillStyle = '#ffffff';
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.font = `800 ${h * 0.08}px ${FONT}`;
      c.fillText('Plan of the science centre', w * 0.03, h * 0.07);
      drawPlan(c, w * 0.01, h * 0.15, w * 0.43, h * 0.83, { x: P.x, z: P.z });
      drawKey(c, w * 0.45, h * 0.17, w * 0.54, h * 0.7, 2, '#14213a');
      c.fillStyle = '#d6332a';
      c.beginPath();
      c.arc(w * 0.47, h * 0.935, h * 0.02, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#14213a';
      c.textAlign = 'left';
      c.font = `700 ${h * 0.045}px ${BODY}`;
      c.fillText('You are here', w * 0.5, h * 0.938);
    },
    { px: 300, ry: s > 0 ? 0 : Math.PI },
  );
  for (const x of all) x.xf = null;
  colliders.push(boxCollider(P.x, 1.3, P.z, 2.95, 2.6, 0.5, P.yaw));
}
