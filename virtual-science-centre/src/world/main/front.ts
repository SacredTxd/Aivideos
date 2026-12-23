// The main building's outside: glass, stone wings, a dark band with the name, a timber canopy and a dome.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import { rng } from '../../core/math';
import { drawLettering } from '../campus/base/signs';
import { LAYOUT } from '../campus/layout';
import type { Batches } from '../hall';

const CHARCOAL = 0x30353c;
const DARK_STEEL = 0x262a30;
const GALV = 0xaab1b7;
const TEAK = 0xb07d49;

export function buildFront(k: Batches, colliders: THREE.BufferGeometry[]): void {
  const { x: bx, front: F, width, depth, height } = LAYOUT.building;
  const x0 = bx - width / 2;
  const x1 = bx + width / 2;
  const back = F - depth;
  const gx0 = bx - 8.5;
  const gx1 = bx + 8.5;
  const bandY = 7.4;
  const R = rng(20261222);

  /* ---- wings: stone panels over a darker core, so the joints read as shadow lines ---- */
  for (const s of [-1, 1]) {
    const wx0 = s < 0 ? x0 : gx1;
    const wx1 = s < 0 ? gx0 : x1;
    k.stone.box(wx1 - wx0, bandY, depth, (wx0 + wx1) / 2, bandY / 2, (back + F) / 2 - 0.04, 0x77736b);
    // two columns of panels on the outer side, a tall window with timber fins on the inner side
    const pw = 2.2;
    const outer = s < 0 ? wx0 : wx1 - pw * 2;
    for (let cx = 0; cx < 2; cx++)
      for (let ry = 0; ry < 4; ry++) {
        const tone = new THREE.Color(0xd8d2c5).multiplyScalar(0.93 + R() * 0.1);
        k.stone.box(pw - 0.025, bandY / 4 - 0.025, 0.07, outer + pw * (cx + 0.5), (bandY / 4) * (ry + 0.5), F - 0.035, tone);
      }
    const slot0 = s < 0 ? wx1 - 2.1 : wx0;
    const slotC = slot0 + 1.05;
    const g = new THREE.PlaneGeometry(2.1, bandY - 0.5);
    k.glass.add(place(g, slotC, bandY / 2 + 0.1, F - 0.07), 0x8fa9b6, 'keep');
    for (let i = 0; i < 6; i++) k.timber.box(0.07, bandY - 0.4, 0.3, slot0 + 0.2 + i * 0.34, bandY / 2 + 0.1, F + 0.06, TEAK, 0, 'turn');
    k.stone.box(wx1 - wx0 + 0.1, 0.4, 0.14, (wx0 + wx1) / 2, 0.2, F + 0.03, 0x8f8b85);
  }

  /* ---- centre: curtain wall, set back a little ---- */
  const gz = F - 0.25;
  k.glass.add(place(new THREE.PlaneGeometry(gx1 - gx0, bandY), bx, bandY / 2, gz), 0xa7bfcc, 'keep');
  for (let i = 0; i <= 10; i++) k.steel.box(0.07, bandY, 0.16, gx0 + i * 1.7, bandY / 2, gz + 0.06, DARK_STEEL);
  for (const y of [0.05, 2.72, 5.06, bandY - 0.04]) k.steel.box(gx1 - gx0, 0.08, 0.16, bx, y, gz + 0.06, DARK_STEEL);
  // doors: two leaves either side of the centre mullion
  for (const s of [-1, 1]) {
    k.steel.box(0.1, 2.72, 0.18, bx + s * 1.7, 1.36, gz + 0.08, DARK_STEEL);
    k.steel.box(1.52, 0.26, 0.05, bx + s * 0.85, 0.2, gz + 0.1, GALV);
    k.steel.box(0.04, 1.3, 0.04, bx + s * 0.16, 1.15, gz + 0.2, GALV);
    for (const y of [0.6, 1.7]) k.steel.box(0.03, 0.03, 0.12, bx + s * 0.16, y, gz + 0.15, GALV);
  }
  k.stone.box(3.7, 0.03, 0.5, bx, 0.03, F - 0.02, 0x5a5650);

  /* ---- dark band along the top, with the name ---- */
  k.paint.box(width + 0.7, height - bandY, depth + 0.7, bx, (bandY + height) / 2, (back + F) / 2, CHARCOAL);
  for (const y of [bandY + 0.03, height - 0.03]) k.steel.box(width + 0.74, 0.06, 0.04, bx, y, F + 0.36, GALV);
  k.plates.add(11.2, 0.875, [bx, (bandY + height) / 2, F + 0.365], drawLettering, { px: 180 });

  /* ---- canopy: timber slats in a steel frame on four slim columns ---- */
  const cy = 4.62;
  const cw = 12.4;
  const cd = 2.8;
  k.paint.box(cw, 0.05, cd, bx, cy + 0.2, F + cd / 2, CHARCOAL);
  k.steel.box(cw, 0.24, 0.1, bx, cy + 0.1, F + cd, DARK_STEEL);
  for (const s of [-1, 1]) k.steel.box(0.1, 0.24, cd, bx + (s * cw) / 2, cy + 0.1, F + cd / 2, DARK_STEEL);
  for (let x = -cw / 2 + 0.14; x < cw / 2 - 0.1; x += 0.15) k.timber.box(0.09, 0.05, cd - 0.14, bx + x, cy + 0.03, F + cd / 2 - 0.03, new THREE.Color(TEAK).multiplyScalar(0.9 + R() * 0.2), 0, 'turn');
  for (const x of [-5.8, -1.95, 1.95, 5.8]) {
    k.steel.cyl(0.065, 0.065, cy, bx + x, 0, F + cd - 0.2, DARK_STEEL, 10);
    k.steel.cyl(0.12, 0.14, 0.05, bx + x, 0, F + cd - 0.2, DARK_STEEL, 10);
    colliders.push(cylinderCollider(bx + x, F + cd - 0.2, 0.12, cy));
  }

  /* ---- roof: a small observatory dome and plant screens ---- */
  const dx = bx + 11.4;
  const dz = F - 6.2;
  k.paint.cyl(2.5, 2.5, 0.8, dx, height, dz, 0xd9d6cc, 24);
  const dome = new THREE.SphereGeometry(2.45, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  k.paint.add(place(dome, dx, height + 0.8, dz), 0xe8e5dc);
  k.paint.add(place(new THREE.BoxGeometry(0.75, 0.06, 2.6), dx, height + 0.8 + 2.2, dz + 1.05, 0.55, 0, 0), 0x3a4048);
  k.paint.box(5, 1.1, 3, bx - 9.5, height + 0.55, F - 7, 0x8c9096);

  colliders.push(boxCollider(bx, height / 2, (back + F) / 2, width, height, depth));
}
