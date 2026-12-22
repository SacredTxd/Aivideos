// Playground equipment other than the seesaw: the slide tower, spring rider, sandpit and stepping logs.
// Each function adds to the timber and solid lists and its collision shapes. The swing and the two benches
// in the sun are exhibits, built in src/world/exhibits/campus.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, roundedBox } from '../../../core/geo';
import { TAU } from '../../../core/math';
import { WOOD, type Parts } from '../garden/furniture';
import { bar, board, log, moved, post, solid } from '../garden/kit';

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0): THREE.BufferGeometry => {
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
};

/** Timber slide tower with a ladder on its west side and a steel chute running south. */
export function slideTower(parts: Parts, cx: number, cz: number, r: () => number): { end: number } {
  const t: THREE.BufferGeometry[] = [];
  const s: THREE.BufferGeometry[] = [];
  const P = 1.3;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) t.push(at(post(2.3, 0.1, 0.1, WOOD.dark, r), sx * 0.6, 0, sz * 0.6));
  for (let i = 0; i < 7; i++) t.push(at(board(1.3, 0.035, 0.178, WOOD.bench, r), 0, P - 0.0175, -0.555 + i * 0.185));
  for (const sz of [-1, 1]) t.push(at(board(1.3, 0.1, 0.04, WOOD.dark, r), 0, P - 0.085, sz * 0.6));
  for (const sx of [-1, 1]) t.push(at(board(1.1, 0.1, 0.04, WOOD.dark, r), sx * 0.6, P - 0.085, 0, Math.PI / 2));
  // rails on the north and east sides, with a plain coloured panel below each
  for (const y of [P + 0.5, P + 0.86]) {
    t.push(at(board(1.3, 0.09, 0.03, WOOD.rail, r), 0, y, -0.655));
    t.push(at(board(1.3, 0.09, 0.03, WOOD.rail, r), 0.655, y, 0, Math.PI / 2));
  }
  s.push(solid(at(new THREE.BoxGeometry(1.1, 0.36, 0.02), 0, P + 0.24, -0.62), 0xb9953f, 0.6));
  s.push(solid(at(new THREE.BoxGeometry(0.02, 0.36, 1.1), 0.62, P + 0.24, 0), 0x4c7f88, 0.6));
  // grab bars over the chute and beside the ladder
  s.push(solid(bar(v(-0.55, P + 0.92, 0.6), v(0.55, P + 0.92, 0.6), 0.02, 8), 0x8d9499, 0.38, true));
  for (const sz of [-1, 1]) s.push(solid(bar(v(-0.62, P + 0.1, sz * 0.36), v(-0.62, P + 0.9, sz * 0.36), 0.018, 8), 0x8d9499, 0.38, true));
  // ladder
  const run = 0.72;
  const L = Math.hypot(run, P);
  const pitch = Math.atan2(P, run);
  for (const sz of [-1, 1]) {
    const g = board(L + 0.1, 0.11, 0.035, WOOD.dark, r);
    g.rotateZ(pitch);
    t.push(at(g, -0.65 - run / 2, P / 2, sz * 0.3));
  }
  for (let i = 0; i < 5; i++) {
    const f = (i + 0.6) / 5.4;
    t.push(at(board(0.57, 0.035, 0.13, WOOD.bench, r), -0.65 - run + run * f, P * f, 0, Math.PI / 2));
  }
  // chute: a shallow steel trough that levels out at the bottom
  const steel = 0xc3c8cb;
  const len = 3.1;
  const height = (d: number) => 0.3 + (P - 0.3) * (0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, (d - 0.12) / 2.45))));
  const n = 12;
  for (let i = 0; i < n; i++) {
    const d0 = (len * i) / n;
    const d1 = (len * (i + 1)) / n;
    const y0 = height(d0);
    const y1 = height(d1);
    const seg = Math.hypot(d1 - d0, y1 - y0) + 0.012;
    const tilt = Math.atan2(y0 - y1, d1 - d0);
    const piece = (g: THREE.BufferGeometry, x: number, up: number) => {
      g.translate(x, up, 0);
      g.rotateX(tilt);
      s.push(solid(at(g, 0, (y0 + y1) / 2, 0.65 + (d0 + d1) / 2), steel, 0.26, true));
    };
    piece(new THREE.BoxGeometry(0.58, 0.02, seg), 0, 0);
    for (const sx of [-1, 1]) piece(new THREE.BoxGeometry(0.022, 0.14, seg), sx * 0.29, 0.06);
  }
  for (const sx of [-1, 1]) s.push(solid(bar(v(sx * 0.22, 0, 0.65 + len - 0.25), v(sx * 0.22, 0.3, 0.65 + len - 0.25), 0.022, 8), 0x8d9499, 0.4, true));
  s.push(solid(bar(v(0, 0, 0.65 + 1.55), v(0, height(1.55) - 0.01, 0.65 + 1.55), 0.028, 8), 0x8d9499, 0.4, true));
  parts.timber.push(...moved(t, cx, cz, 0));
  parts.solid.push(...moved(s, cx, cz, 0));
  parts.colliders.push(boxCollider(cx, 1.15, cz, 1.4, 2.3, 1.4), boxCollider(cx - 1.02, 0.65, cz, 0.76, 1.3, 0.7), boxCollider(cx, 0.6, cz + 0.65 + len / 2, 0.68, 1.2, len));
  return { end: cz + 0.65 + len };
}

/** Spring rider: a small seat with a handle and a footrest on a steel coil. */
export function springRider(parts: Parts, cx: number, cz: number, ry: number): void {
  const s: THREE.BufferGeometry[] = [];
  const steel = 0x8d9499;
  s.push(solid(at(new THREE.CylinderGeometry(0.2, 0.22, 0.025, 16), 0, 0.0125, 0), 0x2c3035, 0.6));
  const pts: THREE.Vector3[] = [];
  const turns = 5.5;
  for (let i = 0; i <= 66; i++) {
    const f = i / 66;
    pts.push(v(Math.cos(f * turns * TAU) * 0.085, 0.03 + f * 0.32, Math.sin(f * turns * TAU) * 0.085));
  }
  s.push(solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 88, 0.014, 5), 0x30343a, 0.45, true));
  s.push(solid(at(new THREE.BoxGeometry(0.24, 0.02, 0.18), 0, 0.36, 0), steel, 0.4, true));
  s.push(solid(at(roundedBox(0.82, 0.07, 0.25, 0.03, 3), 0, 0.405, 0), 0xb9953f, 0.55));
  s.push(solid(at(roundedBox(0.07, 0.26, 0.25, 0.03, 3), -0.375, 0.56, 0), 0xb9953f, 0.55));
  for (const sz of [-1, 1]) s.push(solid(at(roundedBox(0.44, 0.3, 0.026, 0.012, 2), 0.15, 0.5, sz * 0.135), 0x4c7f88, 0.55));
  s.push(solid(bar(v(0.24, 0.62, -0.21), v(0.24, 0.62, 0.21), 0.016, 8), steel, 0.4, true));
  s.push(solid(bar(v(0.13, 0.3, -0.23), v(0.13, 0.3, 0.23), 0.016, 8), steel, 0.4, true));
  parts.solid.push(...moved(s, cx, cz, ry));
  parts.colliders.push(cylinderCollider(cx, cz, 0.4, 0.8));
}

/** Sandpit kerb of timber sleepers and a few toys. The sand itself is part of the ground. */
export function sandpit(parts: Parts, cx: number, cz: number, radius: number, r: () => number): void {
  const t: THREE.BufferGeometry[] = [];
  const s: THREE.BufferGeometry[] = [];
  const n = 18;
  const R = radius + 0.07;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    t.push(at(board(((TAU * R) / n) * 1.04, 0.15, 0.14, WOOD.bed, r), Math.cos(a) * R, 0.075, Math.sin(a) * R, Math.atan2(-Math.cos(a), -Math.sin(a))));
  }
  const sand = 0xcbb88c;
  const heap = new THREE.SphereGeometry(0.42, 12, 5, 0, TAU, 0, Math.PI / 2);
  heap.scale(1, 0.4, 0.85);
  s.push(solid(at(heap, -0.45, 0.08, 0.35), sand, 1));
  for (const [x, z, h] of [[0.5, 0.45, 0.13], [0.68, 0.38, 0.1], [0.56, 0.62, 0.09]]) s.push(solid(at(new THREE.CylinderGeometry(0.06, 0.085, h, 10), x, 0.085 + h / 2, z), sand, 1));
  s.push(solid(at(new THREE.CylinderGeometry(0.09, 0.07, 0.15, 12), 0.2, 0.16, -0.55), 0xa8493a, 0.5));
  s.push(solid(bar(v(0.5, 0.1, -0.3), v(0.78, 0.13, -0.5), 0.012, 6), 0x3d6f8f, 0.5));
  const scoop = new THREE.BoxGeometry(0.11, 0.012, 0.09);
  scoop.rotateY(0.62);
  s.push(solid(at(scoop, 0.46, 0.095, -0.27), 0x3d6f8f, 0.5));
  parts.timber.push(...moved(t, cx, cz, 0));
  parts.solid.push(...moved(s, cx, cz, 0));
  parts.colliders.push(cylinderCollider(cx, cz, radius + 0.14, 0.09));
}

/** A row of upright log rounds of different heights to step along. */
export function steppingLogs(parts: Parts, x0: number, x1: number, z: number, count: number, r: () => number): void {
  for (let i = 0; i < count; i++) {
    const x = x0 + ((x1 - x0) * i) / (count - 1);
    const zz = z + Math.sin(i * 1.9) * 0.22;
    const radius = 0.16 + r() * 0.045;
    const h = 0.2 + 0.26 * Math.abs(Math.sin(i * 0.9 + 0.4)) + r() * 0.04;
    parts.timber.push(at(log(radius, h, WOOD.rail, r, 14), x, 0, zz));
    parts.colliders.push(cylinderCollider(x, zz, radius, h));
  }
}
