// The furniture of the main building: the information desk, the banners of the eighteen places, benches, plants in tubs,
// the signs over both ways out and the dial on the floor under the pendulum.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place, roundedBox } from '../../core/geo';
import { TAU } from '../../core/math';
import { bench } from '../campus/base/furniture';
import type { Kit } from '../campus/base/kit';
import { PLACES } from '../campus/order';
import { BODY, FONT } from '../campus/base/signs';
import { shrub, sprig } from '../gate/green';
import type { Batches, Plates } from '../hall';
import { BRASS, DARK_STEEL } from './front';
import { BENCHES, DESK, DOME, DOOR, GLASS, INNER, MID, OUTER } from './layout';

/** A sign board of one line, with an arrow if it points somewhere. */
function sign(lit: Plates, text: string, w: number, h: number, at: [number, number, number], ry: number, main = '#1b2768'): void {
  lit.add(
    w,
    h,
    at,
    (c, cw, ch) => {
      c.fillStyle = main;
      c.beginPath();
      c.roundRect(0, 0, cw, ch, ch * 0.22);
      c.fill();
      c.fillStyle = '#f6f1e4';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `800 ${ch * 0.54}px ${FONT}`;
      c.fillText(text, cw / 2, ch * 0.54);
    },
    { ry, px: 230 },
  );
}

/** A tub with a round-headed plant, or a tall one of three heads. */
function tub(k: Kit, x: number, z: number, tall: boolean): void {
  const r = 0.34;
  k.paint.cyl(r, r * 0.74, 0.62, x, 0, z, 0x39424f, 20);
  k.steel.add(place(new THREE.TorusGeometry(r, 0.016, 4, 18), x, 0.62, z, Math.PI / 2), BRASS);
  k.timber.cyl(r * 0.94, r * 0.94, 0.02, x, 0.58, z, 0x3a2a1e, 16);
  if (tall) {
    k.timber.cyl(0.03, 0.045, 1.5, x, 0.55, z, 0x7a5a40, 7);
    shrub(k, x, 0.78, z, 0.34);
    shrub(k, x + 0.05, 1.28, z - 0.03, 0.4);
    shrub(k, x - 0.02, 1.86, z + 0.02, 0.3);
  } else {
    shrub(k, x, 0.52, z, 0.42);
    for (let i = 0; i < 5; i++) sprig(k, x + Math.cos((i / 5) * TAU) * 0.3, 1.0, z + Math.sin((i / 5) * TAU) * 0.3, 0.5);
  }
  k.colliders.push(cylinderCollider(x, z, r + 0.02, 1.6));
}

export function buildInside(kit: Kit, k: Batches, lit: Plates, colliders: THREE.BufferGeometry[]): void {
  /* ---- the information desk: a curved counter round whoever stands behind it ---- */
  const D = DESK;
  const arc = 2.3;
  const N = 9;
  for (let i = 0; i < N; i++) {
    const a = D.yaw + ((i + 0.5) / N - 0.5) * arc;
    const w = (2 * D.radius * Math.sin(arc / N / 2)) * 1.02;
    const sin = Math.sin(a);
    const cos = Math.cos(a);
    const [x, z] = [D.x + sin * D.radius, D.z + cos * D.radius];
    k.timber.add(place(new THREE.BoxGeometry(w, 0.92, 0.1), x, 0.56, z, 0, a, 0), i % 2 ? 0xc79a68 : 0xb98a58, 'turn');
    k.paint.box(w, 0.12, 0.12, x - sin * 0.03, 0.08, z - cos * 0.03, 0x24346e, a);
    k.paint.add(place(new THREE.BoxGeometry(w * 1.2, 0.05, 0.5), D.x + sin * (D.radius - 0.08), 1.04, D.z + cos * (D.radius - 0.08), 0, a, 0), 0xf4f0e6);
    k.lamp.box(w, 0.02, 0.02, x + sin * 0.055, 0.985, z + cos * 0.055, 0xfff3d8, a);
    if (i % 2 === 0) colliders.push(boxCollider(x, 0.55, z, w * 2.1, 1.1, 0.5, a));
  }
  const face = (off: number, y: number, r = D.radius + 0.056): [number, number, number] => [D.x + Math.sin(D.yaw + off) * r, y, D.z + Math.cos(D.yaw + off) * r];
  lit.add(0.44, 0.44, face(0, 0.58, D.radius + 0.062), (c, w) => {
    c.fillStyle = '#f0c75e';
    c.beginPath();
    c.arc(w / 2, w / 2, w / 2, 0, TAU);
    c.fill();
    c.fillStyle = '#1b2768';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${w * 0.78}px ${FONT}`;
    c.fillText('i', w / 2, w * 0.54);
  }, { ry: D.yaw, px: 260 });
  // on the counter: a screen, a stack of leaflets and a bell
  const [sx, sy, sz] = face(0.55, 1.28, D.radius - 0.16);
  k.paint.add(place(roundedBox(0.52, 0.34, 0.035, 0.015, 2), sx, sy, sz, 0, D.yaw + 0.55 + Math.PI, 0), 0x1a1f2b);
  k.steel.box(0.05, 0.14, 0.05, sx, 1.13, sz, DARK_STEEL);
  for (let i = 0; i < 3; i++) {
    const [lx, , lz] = face(-0.62 + i * 0.17, 0, D.radius - 0.04);
    k.paint.box(0.15, 0.05 + i * 0.012, 0.21, lx, 1.09, lz, [0xe0563f, 0x1f8f8a, 0xe2b13c][i], D.yaw - 0.62 + i * 0.17);
  }
  const [bx, , bz] = face(0.12, 0, D.radius - 0.02);
  k.steel.add(place(new THREE.SphereGeometry(0.055, 14, 8, 0, TAU, 0, Math.PI / 2), bx, 1.066, bz), BRASS);
  // the sign over it, on two rods from the ceiling
  const at: [number, number, number] = [D.x - 0.35, 2.95, D.z + 0.1];
  k.paint.box(2.0, 0.46, 0.06, ...at, 0x1b2768, D.yaw);
  for (const s of [-1, 1]) {
    k.steel.box(0.018, INNER.ceiling - 3.15, 0.018, at[0] + Math.cos(D.yaw) * s * 0.8, (INNER.ceiling + 3.15) / 2, at[2] - Math.sin(D.yaw) * s * 0.8, DARK_STEEL);
    const f = s > 0 ? D.yaw : D.yaw + Math.PI;
    sign(lit, 'Information', 1.94, 0.4, [at[0] + Math.sin(f) * 0.034, at[1], at[2] + Math.cos(f) * 0.034], f);
  }

  /* ---- the banners of the eighteen places, in the order of their numbers, along the plaster over the north wall ---- */
  const gap = (INNER.maxX - INNER.minX - 0.6) / PLACES.length;
  PLACES.forEach((p, i) => {
    const x = INNER.minX + 0.3 + gap * (i + 0.5);
    const colour = p.colour;
    k.steel.box(1.3, 0.035, 0.035, x, 7.42, INNER.minZ + 0.34, BRASS);
    lit.add(
      1.2,
      2.3,
      [x, 6.24, INNER.minZ + 0.34],
      (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, colour.main);
        g.addColorStop(1, colour.dark);
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(w, 0);
        c.lineTo(w, h * 0.9);
        c.lineTo(w / 2, h);
        c.lineTo(0, h * 0.9);
        c.closePath();
        c.fill();
        c.fillStyle = '#ffffff';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = `800 ${w * 0.6}px ${FONT}`;
        c.fillText(String(p.number), w / 2, h * 0.27);
        c.fillStyle = colour.light;
        const words = p.short.split(' ');
        let size = w * 0.19;
        do {
          c.font = `700 ${size}px ${BODY}`;
          size -= 0.5;
        } while (words.some((word) => c.measureText(word).width > w * 0.9));
        words.forEach((word, j) => c.fillText(word, w / 2, h * 0.55 + (j - (words.length - 1) / 2 + 0.4) * w * 0.21));
      },
      { px: 118 },
    );
  });

  /* ---- over the ways out ---- */
  sign(lit, 'To the halls', 2.5, 0.44, [MID, DOOR.height + 0.62, INNER.minZ + 0.04], 0);
  sign(lit, 'Arrival plaza', 2.5, 0.44, [MID, DOOR.height + 0.5, GLASS.z - 0.12], Math.PI);

  /* ---- a round lamp in the ceiling of each wing, and one either side of the dome ---- */
  for (const [dx, dz] of [[-10.6, 3.1], [-10.6, 8.6], [10.6, 3.1], [10.6, 8.6], [-6.2, 1.6], [6.2, 1.6], [-6.2, 10.2], [6.2, 10.2]]) {
    const [x, z] = [MID + dx, OUTER.minZ + dz];
    k.steel.cyl(0.46, 0.46, 0.08, x, INNER.ceiling - 0.08, z, 0xdfe3e4, 18);
    k.lamp.cyl(0.4, 0.4, 0.02, x, INNER.ceiling - 0.1, z, 0xfff3d8, 18);
  }

  /* ---- the dial on the floor under the pendulum: a brass ring marked in degrees round the way it swings ---- */
  const ring = (r0: number, r1: number, colour: number, y: number): void => {
    const g = new THREE.RingGeometry(r0, r1, 56);
    k.steel.add(place(g, DOME.x, y, DOME.z, -Math.PI / 2), colour);
  };
  ring(1.62, 1.7, BRASS, 0.03);
  ring(1.2, 1.24, BRASS, 0.03);
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * TAU;
    const long = i % 6 === 0;
    k.steel.box(0.02, 0.008, long ? 0.34 : 0.16, DOME.x + Math.sin(a) * (long ? 1.42 : 1.53), 0.028, DOME.z + Math.cos(a) * (long ? 1.42 : 1.53), BRASS, a);
  }

  /* ---- benches and plants ---- */
  for (const b of BENCHES) bench(kit, b.x, b.z, b.yaw);
  for (const b of BENCHES) colliders.push(boxCollider(b.x, 0.4, b.z, 1.75, 0.8, 0.6, b.yaw));
  tub(kit, MID - 6.9, DOME.z, false);
  tub(kit, MID - 3.35, INNER.minZ + 0.5, true);
  tub(kit, MID + 3.35, INNER.minZ + 0.5, true);
  tub(kit, MID - 3.5, GLASS.z - 0.75, false);
  tub(kit, MID + 3.5, GLASS.z - 0.75, false);
  tub(kit, MID - 8.1, GLASS.z - 0.75, false);
  tub(kit, MID + 10.3, INNER.minZ + 0.55, true);
  tub(kit, MID + 14.2, INNER.maxZ - 0.55, true);
}
