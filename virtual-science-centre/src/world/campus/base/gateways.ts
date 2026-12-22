// The three hall gateways (closed, "Opening soon") and a glimpse of what waits behind each one:
// an aircraft tail outside its hangar, a rocket on its pad, and a submersible on a dock crane.
import * as THREE from 'three';
import { boxCollider, place } from '../../../core/geo';
import { LAYOUT } from '../layout';
import { HANGAR, QUAY_X } from './ground';
import type { Kit } from './kit';
import { HALL_COLOURS, signQuad, type Patch } from './signs';

const CHARCOAL = 0x30353c;
const WHITE = 0xece9e0;

export function buildGateways(k: Kit, posters: Record<string, Patch>, bands: Record<string, Patch>): void {
  for (const g of LAYOUT.gateways) {
    const cos = Math.cos(g.yaw);
    const sin = Math.sin(g.yaw);
    // local (across, up, out towards the campus) to world
    const at = (lx: number, lz: number): [number, number] => [g.x + lx * cos + lz * sin, g.z - lx * sin + lz * cos];
    const col = HALL_COLOURS[g.id];

    for (const s of [-1, 1]) {
      const [px, pz] = at(s * 2.8, 0);
      k.stone.box(0.84, 0.9, 0.84, px, 0.45, pz, 0x8f8b85, g.yaw);
      k.paint.box(0.64, 3.7, 0.64, px, 2.75, pz, CHARCOAL, g.yaw);
      const [sx, sz] = at(s * 2.8, 0.33);
      k.paint.box(0.2, 3.3, 0.02, sx, 2.75, sz, col.main, g.yaw);
      const [tx, tz] = at(s * 2.38, -0.08);
      k.timber.box(0.1, 2.95, 0.1, tx, 1.475, tz, 0x9a7a55, g.yaw);
    }
    k.paint.box(6.4, 0.82, 0.74, g.x, 5.0, g.z, col.main, g.yaw);
    const [bx, bz] = at(0, 0.372);
    signQuad(k.signs, bands[g.id], 5.2, 0.65, bx, 5.0, bz, g.yaw);

    // hoarding with its poster
    k.paint.box(4.96, 2.84, 0.07, g.x, 1.42, g.z, 0xe3ded1, g.yaw);
    const [qx, qz] = at(0, 0.04);
    signQuad(k.signs, posters[g.id], 4.5, 2.78, qx, 1.42, qz, g.yaw);
    k.timber.box(4.96, 0.08, 0.14, g.x, 2.88, g.z, 0x9a7a55, g.yaw);
    k.colliders.push(boxCollider(g.x, 2, g.z, 6.5, 4, 0.9, g.yaw));

    // a small model on top, so each gateway reads from a distance
    if (g.id === 'plane') {
      const fin = new THREE.Shape();
      fin.moveTo(-0.9, 0);
      fin.lineTo(0.55, 0);
      fin.lineTo(1.0, 1.55);
      fin.lineTo(0.5, 1.55);
      fin.closePath();
      const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.14, bevelEnabled: false });
      fg.translate(0, 0, -0.07);
      k.paint.add(place(fg, g.x, 5.41, g.z, 0, g.yaw, 0), WHITE);
      const [wx, wz] = at(0.1, 0);
      k.paint.box(2.6, 0.08, 0.5, wx, 5.47, wz, col.light, g.yaw);
    } else if (g.id === 'rocket') {
      k.paint.cyl(0.2, 0.2, 1.3, g.x, 5.5, g.z, WHITE, 14);
      k.paint.add(place(new THREE.ConeGeometry(0.2, 0.5, 14), g.x, 7.05, g.z), col.main);
      k.paint.cyl(0.22, 0.26, 0.12, g.x, 5.41, g.z, CHARCOAL, 14);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + g.yaw;
        k.paint.box(0.03, 0.42, 0.3, g.x + Math.sin(a) * 0.3, 5.66, g.z + Math.cos(a) * 0.3, col.main, a);
      }
    } else {
      const hull = new THREE.CapsuleGeometry(0.3, 0.9, 6, 14);
      k.paint.add(place(hull, g.x, 5.83, g.z, 0, g.yaw, Math.PI / 2), 0xe3b021);
      const [dx, dz] = at(0.72, 0);
      k.glass.add(place(new THREE.SphereGeometry(0.24, 14, 10), dx, 5.86, dz), 0xbfd6e0, 'keep');
      const [cx, cz] = at(-0.1, 0);
      k.paint.box(0.4, 0.26, 0.3, cx, 6.22, cz, 0xe3b021, g.yaw);
      for (const s of [-1, 1]) {
        const [fx, fz] = at(s * 0.4, 0);
        k.paint.box(0.08, 0.14, 0.5, fx, 5.48, fz, CHARCOAL, g.yaw);
      }
    }
  }

  aircraft(k);
  rocket(k);
  dock(k);
}

/** East: the tail of an airliner standing out of its hangar. A plain fictional scheme, no airline's livery. */
function aircraft(k: Kit): void {
  const cz = 1;
  // built along +x with the fin at x = 45.5, then swung round so the fin shows its side to the campus
  const xf = new THREE.Matrix4().makeTranslation(HANGAR.x, 0, HANGAR.z).multiply(new THREE.Matrix4().makeRotationY(HANGAR.yaw)).multiply(new THREE.Matrix4().makeTranslation(-45.5, 0, -cz));
  k.paint.xf = k.stone.xf = k.steel.xf = xf;
  const TEAL = 0x1c7f9c;
  const GOLD = 0xe2a91a;
  // hangar: barrel roof, gable wall and the dark doorway
  const roof = new THREE.CylinderGeometry(17, 17, 44, 28, 1, true, 0, Math.PI);
  roof.rotateZ(Math.PI / 2);
  roof.scale(1, 0.86, 1);
  k.paint.add(place(roof, 84, 0, cz), 0xc4c8cb);
  const gable = new THREE.CircleGeometry(17, 28, 0, Math.PI);
  gable.rotateY(-Math.PI / 2);
  gable.scale(1, 0.86, 1);
  k.paint.add(place(gable, 62, 0, cz), 0xb4b9bd);
  k.paint.box(0.2, 9.5, 27, 61.85, 4.75, cz, 0x15181d);
  k.stone.box(23, 1.6, 16, 54, -0.76, cz, 0xb6b1a6);

  // fuselage and tail cone
  const fus = new THREE.CylinderGeometry(1.9, 1.9, 17, 18, 1);
  fus.rotateZ(Math.PI / 2);
  k.paint.add(place(fus, 55.5, 4.9, cz), WHITE);
  const cone = new THREE.CylinderGeometry(0.4, 1.9, 7, 18, 1);
  cone.rotateZ(Math.PI / 2);
  k.paint.add(place(cone, 43.5, 5.25, cz, 0, 0, -0.1), WHITE);
  for (const s of [-1, 1]) k.paint.box(15, 0.34, 0.03, 54.6, 5.25, cz + s * 1.88, 0x27323c);
  // fin in three bands
  const edge = (y: number): [number, number] => {
    const t = (y - 6.4) / 7.4;
    return [43.4 - t * 2.4, 49.8 - t * 5.8];
  };
  const slice = (y0: number, y1: number, colour: number) => {
    const [a0, b0] = edge(y0);
    const [a1, b1] = edge(y1);
    const s = new THREE.Shape();
    s.moveTo(a0, y0);
    s.lineTo(b0, y0);
    s.lineTo(b1, y1);
    s.lineTo(a1, y1);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: false });
    k.paint.add(place(g, 0, 0, cz - 0.17), colour);
  };
  slice(6.4, 10.6, WHITE);
  slice(10.6, 11.2, GOLD);
  slice(11.2, 13.8, TEAL);
  // tailplanes
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape();
    sh.moveTo(43.4, 0.6);
    sh.lineTo(47.4, 0.6);
    sh.lineTo(43.6, 6.6);
    sh.lineTo(42.0, 6.6);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false });
    g.rotateX(s * (Math.PI / 2));
    k.paint.add(place(g, 0, 5.9 + (s > 0 ? 0 : 0.2), cz), WHITE);
  }
  // main gear, just visible under the body
  for (const s of [-1, 1]) {
    k.steel.cyl(0.14, 0.14, 2.6, 57, 0.6, cz + s * 2.6, 0x8d949b, 8);
    const wheel = new THREE.CylinderGeometry(0.6, 0.6, 0.9, 14);
    wheel.rotateX(Math.PI / 2);
    k.paint.add(place(wheel, 57, 0.64, cz + s * 2.6), 0x1b1d21);
  }
  k.paint.xf = k.stone.xf = k.steel.xf = null;
}

/** South: a rocket on its pad in the distance, with a service tower. */
function rocket(k: Kit): void {
  const rx = 15;
  const rz = 132;
  const base = k.heightAt(rx, rz) + 1.5;
  const TOWER = 0xb04a2e;
  k.stone.cyl(15, 19, base + 6, rx, -6, rz, 0xa9a59b, 24);
  k.stone.box(8, 2.2, 8, rx, base + 1.1, rz, 0x8e8a82);
  const y0 = base + 2.2;
  // core, bands, nose
  k.paint.cyl(1.85, 1.85, 30, rx, y0, rz, WHITE, 20);
  for (const y of [9, 20.5, 28.6]) k.paint.cyl(1.88, 1.88, 1.1, rx, y0 + y, rz, 0x23272d, 20);
  const nose = new THREE.LatheGeometry(
    [0, 0.12, 0.3, 0.5, 0.7, 0.86, 1].map((t) => new THREE.Vector2(1.85 * Math.cos((t * Math.PI) / 2) ** 0.75 + 0.001, t * 8)),
    20,
  );
  k.paint.add(place(nose, rx, y0 + 30, rz), WHITE);
  k.paint.cyl(2.0, 2.35, 1.6, rx, y0 - 0.4, rz, 0x23272d, 20);
  for (const s of [-1, 1]) {
    k.paint.cyl(1.05, 1.05, 14, rx + s * 2.95, y0, rz, WHITE, 16);
    k.paint.add(place(new THREE.ConeGeometry(1.05, 3.2, 16), rx + s * 2.95, y0 + 15.6, rz), TOWER);
    k.paint.cyl(1.1, 1.3, 1.2, rx + s * 2.95, y0 - 0.4, rz, 0x23272d, 16);
  }
  // service tower: four posts, rings and braces
  const tx = rx - 8.5;
  const tz = rz + 1.5;
  const w = 2.3;
  const top = 44;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.paint.beam([tx + sx * w, base, tz + sz * w], [tx + sx * w, base + top, tz + sz * w], 0.42, TOWER);
  for (let y = 4; y <= top; y += 5) {
    const yy = base + y;
    k.paint.beam([tx - w, yy, tz - w], [tx + w, yy, tz - w], 0.24, TOWER);
    k.paint.beam([tx - w, yy, tz + w], [tx + w, yy, tz + w], 0.24, TOWER);
    k.paint.beam([tx - w, yy, tz - w], [tx - w, yy, tz + w], 0.24, TOWER);
    k.paint.beam([tx + w, yy, tz - w], [tx + w, yy, tz + w], 0.24, TOWER);
    const d = (y / 5) % 2 ? 1 : -1;
    k.paint.beam([tx - w * d, yy - 5, tz - w], [tx + w * d, yy, tz - w], 0.18, TOWER);
    k.paint.beam([tx - w, yy - 5, tz - w * d], [tx - w, yy, tz + w * d], 0.18, TOWER);
  }
  for (const y of [22, 33]) k.paint.box(6.2, 0.7, 1.4, (tx + w + rx - 1.85) / 2, base + y, tz - 1.5, 0x8d949b);
  k.paint.beam([tx, base + top, tz], [tx, base + top + 9, tz], 0.16, 0x8d949b);
  for (const [mx, mz] of [[rx + 17, rz + 9], [rx - 22, rz - 12]] as const) k.steel.beam([mx, base - 4, mz], [mx, base + 56, mz], 0.3, 0x9aa1a8);
}

/** West: a dock crane on the quay with a small submersible hanging ready, and a few containers. */
function dock(k: Kit): void {
  const cz = 2;
  const YELLOW = 0xdca51f;
  const foot = QUAY_X + 3.2;
  const head = QUAY_X - 1.6;
  for (const s of [-1, 1]) {
    k.paint.beam([foot, 0, cz + s * 3.0], [head, 10, cz + s * 1.7], 0.42, YELLOW);
    k.steel.beam([foot + 4.2, 0, cz + s * 2.4], [(foot + head) / 2 + 0.3, 5.2, cz + s * 2.3], 0.16, 0x7c838a);
    k.stone.box(1.3, 0.5, 1.3, foot, 0.25, cz + s * 3.0, 0x8e8a82);
  }
  k.paint.beam([head, 10, cz - 1.9], [head, 10, cz + 1.9], 0.46, YELLOW);
  k.paint.beam([(foot + head) / 2, 5, cz - 2.35], [(foot + head) / 2, 5, cz + 2.35], 0.3, YELLOW);
  // the submersible, nose towards the campus
  const sy = 5.6;
  const sx = head - 0.1;
  const hull = new THREE.CapsuleGeometry(1.0, 1.9, 8, 18);
  k.paint.add(place(hull, sx, sy, cz, 0, 0, Math.PI / 2), 0xe9e5da);
  k.paint.box(2.3, 0.5, 2.06, sx - 0.2, sy + 0.86, cz, YELLOW);
  k.glass.add(place(new THREE.SphereGeometry(0.82, 18, 12), sx + 1.35, sy - 0.05, cz), 0xbdd5e0, 'keep');
  for (const s of [-1, 1]) {
    const pod = new THREE.CylinderGeometry(0.26, 0.26, 0.9, 12);
    pod.rotateZ(Math.PI / 2);
    k.paint.add(place(pod, sx - 1.5, sy + 0.1, cz + s * 1.15), 0x23272d);
    k.steel.beam([sx - 1.3, sy - 1.25, cz + s * 0.75], [sx + 1.3, sy - 1.25, cz + s * 0.75], 0.12, 0x8d949b);
    k.steel.beam([sx - 0.5, sy + 1.1, cz + s * 0.5], [head, 9.8, cz + s * 0.9], 0.05, 0x3a3f46);
  }
  // containers and bollards on the apron
  k.paint.box(6.1, 2.6, 2.44, -47.5, 1.34, -6.5, 0x2f6f8e, 0.12);
  k.paint.box(6.1, 2.6, 2.44, -47.2, 3.94, -6.3, 0xc2612f, 0.05);
  k.paint.box(6.1, 2.6, 2.44, -46.5, 1.34, 11.5, 0x8a8f94, -0.2);
  for (let z = -10; z <= 14; z += 6) k.steel.cyl(0.16, 0.22, 0.55, QUAY_X + 0.9, 0.04, z, 0x23272d, 10);
}
