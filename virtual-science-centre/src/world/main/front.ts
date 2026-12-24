// The main building's shell: stone wings, the wall of glass in the middle, the dark band with the name, the timber
// canopy, the glass dome, and the plain rooms-to-be inside (floor, inner walls, ceiling). The student walks straight
// through it, in at the front doors from the arrival plaza and out at the back into the grounds.
//
// The big panes are one-way: from outside they are the museum's mirror glass, whose back is not drawn, so from inside
// the plaza is seen through a faint tint. What is inside can then be left out until the student is at a door.
import * as THREE from 'three';
import { boxCollider, cylinderCollider, place } from '../../core/geo';
import { rng, TAU } from '../../core/math';
import { Batch } from '../campus/base/kit';
import { drawLettering } from '../campus/base/signs';
import type { Batches, Plates } from '../hall';
import { DOME, DOOR, GLASS, INNER, MID, OUTER, WALL } from './layout';

export const CHARCOAL = 0x30353c;
export const DARK_STEEL = 0x262a30;
export const GALV = 0xaab1b7;
export const TEAK = 0xb07d49;
export const BRASS = 0xc79a45;
export const PLASTER = 0xf0ebe0;
export const NAVY = 0x1f2c5e;
const STONE = 0xd8d2c5;
const BAND = 7.4;

/** Turned inside out: for a wall seen from within a round room. */
export function inward<T extends THREE.BufferGeometry>(geo: T): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const name of Object.keys(g.attributes)) {
    const a = g.attributes[name] as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i += 3)
      for (let k = 0; k < a.itemSize; k++) {
        const t = a.getComponent(i + 1, k);
        a.setComponent(i + 1, k, a.getComponent(i + 2, k));
        a.setComponent(i + 2, k, t);
      }
  }
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}

/** A level sheet over the whole building with the dome's round hole in it, facing up or down. */
function sheet(y: number, up: boolean, grow = 0): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(OUTER.minX - grow, OUTER.minZ - grow).lineTo(OUTER.maxX + grow, OUTER.minZ - grow).lineTo(OUTER.maxX + grow, OUTER.maxZ + grow).lineTo(OUTER.minX - grow, OUTER.maxZ + grow).closePath();
  s.holes.push(new THREE.Path().absarc(DOME.x, DOME.z, DOME.radius, 0, TAU, true));
  const g = new THREE.ShapeGeometry(s, 40);
  // the shape lies in x-y: its y becomes z
  g.rotateX(Math.PI / 2);
  g.translate(0, y, 0);
  return up ? inward(g) : g.toNonIndexed();
}

export interface Extras {
  /** letters that light up at night */
  lit: Plates;
  /** clear panes, seen from both sides */
  pane: Batch;
  /** the polished floor */
  floor: Batch;
}

export function buildShell(k: Batches, x: Extras, colliders: THREE.BufferGeometry[]): void {
  const R = rng(20261222);
  const { minX, maxX, minZ, maxZ, height } = OUTER;
  const midZ = (minZ + maxZ) / 2;
  const wall = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void => {
    k.stone.box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0x8b867d);
  };
  const block = (x0: number, x1: number, z0: number, z1: number, h = height): void => {
    colliders.push(boxCollider((x0 + x1) / 2, h / 2, (z0 + z1) / 2, x1 - x0, h, z1 - z0));
  };
  /** stone panels over a wall that runs along x (facing north or south) or along z (facing east or west) */
  const panels = (from: number, to: number, y0: number, y1: number, at: number, face: 'n' | 's' | 'e' | 'w', wide = 2.2): void => {
    const n = Math.max(1, Math.round((to - from) / wide));
    const m = Math.max(1, Math.round((y1 - y0) / 1.85));
    const pw = (to - from) / n;
    const ph = (y1 - y0) / m;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const tone = new THREE.Color(STONE).multiplyScalar(0.93 + R() * 0.1);
        const a = from + pw * (i + 0.5);
        const y = y0 + ph * (j + 0.5);
        if (face === 'n' || face === 's') k.stone.box(pw - 0.025, ph - 0.025, 0.05, a, y, at + (face === 's' ? 0.02 : -0.02), tone);
        else k.stone.box(0.05, ph - 0.025, pw - 0.025, at + (face === 'e' ? 0.02 : -0.02), y, a, tone);
      }
  };

  /* ---- the two end walls ---- */
  for (const s of [-1, 1]) {
    const out = s < 0 ? minX : maxX;
    const [a, b] = s < 0 ? [minX, minX + WALL] : [maxX - WALL, maxX];
    wall(a, b, 0, BAND, minZ, maxZ);
    panels(minZ, maxZ, 0.4, BAND, out, s < 0 ? 'w' : 'e');
    k.stone.box(0.14, 0.4, maxZ - minZ + 0.1, out + s * 0.03, 0.2, midZ, 0x8f8b85);
    block(a, b, minZ, maxZ);
  }

  /* ---- the front: stone at the ends, then a tall window with timber fins, then the wall of glass ---- */
  for (const s of [-1, 1]) {
    const edge = s < 0 ? GLASS.from : GLASS.to;
    const [w0, w1] = s < 0 ? [minX + WALL, edge - 2.1] : [edge + 2.1, maxX - WALL];
    const [p0, p1] = s < 0 ? [minX, edge - 2.1] : [edge + 2.1, maxX];
    const [f0, f1] = s < 0 ? [edge - 2.1, edge] : [edge, edge + 2.1];
    wall(w0, w1, 0, BAND, maxZ - WALL, maxZ);
    panels(p0, p1, 0.4, BAND, maxZ, 's');
    k.stone.box(p1 - p0 + 0.1, 0.4, 0.14, (p0 + p1) / 2, 0.2, maxZ + 0.03, 0x8f8b85);
    const c = (f0 + f1) / 2;
    k.stone.box(f1 - f0, 0.3, WALL, c, 0.15, maxZ - WALL / 2, 0x8f8b85);
    k.glass.add(place(new THREE.PlaneGeometry(f1 - f0, BAND - 0.3), c, BAND / 2 + 0.15, maxZ - 0.09), 0x8fa9b6, 'keep');
    for (let i = 0; i < 6; i++) k.timber.box(0.07, BAND - 0.4, 0.3, f0 + 0.2 + i * 0.34, BAND / 2 + 0.1, maxZ + 0.06, TEAK, 0, 'turn');
    k.steel.box(0.12, BAND, 0.34, edge, BAND / 2, maxZ - 0.17, DARK_STEEL);
    block(Math.min(p0, f0), Math.max(p1, f1), maxZ - WALL, maxZ);
  }
  // the wall of glass: mirror panes that face out, a faint tint for whoever looks out, and slim mullions
  const gz = GLASS.z;
  const pane = (x0: number, x1: number, y0: number, y1: number): void => {
    k.glass.add(place(new THREE.PlaneGeometry(x1 - x0, y1 - y0), (x0 + x1) / 2, (y0 + y1) / 2, gz), 0xa7bfcc, 'keep');
    x.pane.add(place(new THREE.PlaneGeometry(x1 - x0, y1 - y0), (x0 + x1) / 2, (y0 + y1) / 2, gz - 0.01, 0, Math.PI, 0), 0xffffff, 'keep');
  };
  pane(GLASS.from, DOOR.from, 0, BAND);
  pane(DOOR.to, GLASS.to, 0, BAND);
  pane(DOOR.from, DOOR.to, DOOR.height, BAND);
  for (let i = 0; i <= 10; i++) {
    const at = GLASS.from + i * 1.7;
    const over = at > DOOR.from + 0.1 && at < DOOR.to - 0.1;
    const y0 = over ? DOOR.height : 0;
    k.steel.box(0.07, BAND - y0, 0.16, at, (BAND + y0) / 2, gz, DARK_STEEL);
  }
  for (const [y, through] of [[0.05, false], [DOOR.height + 0.06, true], [5.35, true], [BAND - 0.04, true]] as const) {
    if (through) k.steel.box(GLASS.to - GLASS.from, 0.09, 0.16, MID, y, gz, DARK_STEEL);
    else for (const s of [-1, 1]) k.steel.box(GLASS.to - DOOR.to, 0.09, 0.16, MID + s * ((GLASS.to + DOOR.to) / 2 - MID), y, gz, DARK_STEEL);
  }
  block(GLASS.from, DOOR.from, gz - 0.12, gz + 0.12);
  block(DOOR.to, GLASS.to, gz - 0.12, gz + 0.12);
  colliders.push(boxCollider(MID, (DOOR.height + height) / 2, gz, DOOR.to - DOOR.from, height - DOOR.height, 0.24));

  /* ---- the back: stone with four slim windows, and the way out to the grounds ---- */
  const slots: [number, number][] = [[MID - 12.4, MID - 11.6], [MID + 11.6, MID + 12.4]];
  const runs: [number, number][] = [[minX + WALL, DOOR.from - 0.25], [DOOR.to + 0.25, maxX - WALL]];
  for (const [a, b] of runs) wall(a, b, 0, BAND, minZ, minZ + WALL);
  wall(DOOR.from - 0.25, DOOR.to + 0.25, DOOR.height + 0.25, BAND, minZ, minZ + WALL);
  for (const s of [-1, 1]) {
    const outer = s < 0 ? minX : DOOR.to + 0.25;
    const inner = s < 0 ? DOOR.from - 0.25 : maxX;
    panels(outer, inner, 0.4, BAND, minZ, 'n');
    k.stone.box(inner - outer, 0.4, 0.14, (outer + inner) / 2, 0.2, minZ - 0.03, 0x8f8b85);
    block(outer, inner, minZ, minZ + WALL);
    // tall slits of glass between timber fins, one in each half
    const slot = slots[s < 0 ? 0 : 1];
    for (const dx of [-3.4 * s, 0]) {
      const c = (slot[0] + slot[1]) / 2 + dx;
      k.steel.box(1.0, 5.2, 0.04, c, 4.2, minZ - 0.05, DARK_STEEL);
      k.glass.add(place(new THREE.PlaneGeometry(0.86, 5.06), c, 4.2, minZ - 0.075, 0, Math.PI, 0), 0x8fa9b6, 'keep');
      for (const side of [-1, 1]) k.timber.box(0.09, 5.3, 0.3, c + side * 0.52, 4.2, minZ - 0.16, TEAK, 0, 'turn');
    }
  }
  panels(DOOR.from - 0.25, DOOR.to + 0.25, DOOR.height + 0.25, BAND, minZ, 'n');
  colliders.push(boxCollider(MID, (DOOR.height + height) / 2, minZ + WALL / 2, DOOR.to - DOOR.from, height - DOOR.height, WALL));

  /* ---- a teak portal round each doorway ---- */
  const half = (DOOR.to - DOOR.from) / 2;
  for (const [z, d, out] of [[minZ + WALL / 2 - 0.12, WALL + 0.5, -1], [gz, 0.42, 1]] as const) {
    for (const s of [-1, 1]) k.timber.box(0.16, DOOR.height + 0.16, d, MID + s * (half + 0.08), (DOOR.height + 0.16) / 2, z, TEAK, 0, 'turn');
    k.timber.box(DOOR.to - DOOR.from + 0.32, 0.18, d, MID, DOOR.height + 0.1, z, TEAK);
    k.lamp.box(DOOR.to - DOOR.from - 0.3, 0.02, 0.07, MID, DOOR.height + 0.005, z + out * 0.08, 0xf2efe6);
  }
  // the front doors, slid open behind the fixed panes
  for (const s of [-1, 1]) {
    const c = MID + s * (half + 0.98);
    for (const y of [0.1, DOOR.height - 0.08]) k.steel.box(1.6, 0.12, 0.05, c, y, gz - 0.2, GALV);
    for (const e of [-0.78, 0.78]) k.steel.box(0.06, DOOR.height - 0.1, 0.05, c + e, DOOR.height / 2, gz - 0.2, GALV);
    k.steel.box(0.04, 1.3, 0.05, c - s * 0.62, 1.15, gz - 0.25, GALV);
  }

  /* ---- the dark band along the top, with the name at the front and, smaller, at the back ---- */
  for (const [w, d, bx, bz] of [
    [maxX - minX + 0.7, 0.65, MID, maxZ + 0.025],
    [maxX - minX + 0.7, 0.65, MID, minZ - 0.025],
    [0.65, maxZ - minZ - 0.6, minX - 0.025, midZ],
    [0.65, maxZ - minZ - 0.6, maxX + 0.025, midZ],
  ]) k.paint.box(w, height - BAND, d, bx, (BAND + height) / 2, bz, CHARCOAL);
  for (const y of [BAND + 0.03, height - 0.03])
    for (const s of [-1, 1]) k.steel.box(maxX - minX + 0.74, 0.06, 0.04, MID, y, s > 0 ? maxZ + 0.36 : minZ - 0.36, GALV);
  x.lit.add(11.2, 0.875, [MID, (BAND + height) / 2, maxZ + 0.365], drawLettering, { px: 180 });
  x.lit.add(8.4, 0.656, [MID, (BAND + height) / 2, minZ - 0.365], drawLettering, { ry: Math.PI, px: 160 });

  /* ---- the canopy: timber slats in a steel frame on four slim columns that stand clear of the way in ---- */
  const cy = 4.62;
  const cw = 12.4;
  const cd = 2.8;
  k.paint.box(cw, 0.05, cd, MID, cy + 0.2, maxZ + cd / 2, CHARCOAL);
  k.steel.box(cw, 0.24, 0.1, MID, cy + 0.1, maxZ + cd, DARK_STEEL);
  for (const s of [-1, 1]) k.steel.box(0.1, 0.24, cd, MID + (s * cw) / 2, cy + 0.1, maxZ + cd / 2, DARK_STEEL);
  for (let at = -cw / 2 + 0.14; at < cw / 2 - 0.1; at += 0.15) k.timber.box(0.09, 0.05, cd - 0.14, MID + at, cy + 0.03, maxZ + cd / 2 - 0.03, new THREE.Color(TEAK).multiplyScalar(0.9 + R() * 0.2), 0, 'turn');
  for (const at of [-3.5, 0, 3.5]) k.lamp.box(1.6, 0.02, 0.08, MID + at, cy - 0.005, maxZ + 1.4, 0xf2efe6);
  for (const off of [-5.8, -3.05, 3.05, 5.8]) {
    const at = MID + off;
    k.steel.cyl(0.065, 0.065, cy, at, 0, maxZ + cd - 0.2, DARK_STEEL, 10);
    k.steel.cyl(0.12, 0.14, 0.05, at, 0, maxZ + cd - 0.2, DARK_STEEL, 10);
    colliders.push(cylinderCollider(at, maxZ + cd - 0.2, 0.12, cy));
  }

  /* ---- the roof, and the glass dome over the middle ---- */
  k.paint.add(sheet(height - 0.02, true), 0xb9b7b0);
  k.paint.add(sheet(INNER.ceiling, false, -WALL + 0.02), PLASTER);
  const { x: dx, z: dz, radius: r, drum, rise } = DOME;
  const base = height + drum;
  k.paint.add(place(new THREE.CylinderGeometry(r + 0.18, r + 0.18, drum + 0.02, 40, 1, true), dx, height + drum / 2, dz), 0xe6e2d8);
  k.paint.add(place(inward(new THREE.CylinderGeometry(r, r, base - INNER.ceiling, 40, 1, true)), dx, (base + INNER.ceiling) / 2, dz), PLASTER);
  k.steel.add(place(new THREE.TorusGeometry(r + 0.09, 0.12, 4, 40), dx, base, dz, Math.PI / 2), DARK_STEEL);
  k.lamp.add(place(new THREE.TorusGeometry(r - 0.05, 0.045, 4, 40), dx, INNER.ceiling + 0.12, dz, Math.PI / 2), 0xfff3d8);
  const skin = new THREE.SphereGeometry(r, 32, 10, 0, TAU, 0, Math.PI / 2);
  k.glass.add(place(skin, dx, base, dz, 0, 0, 0, [1, rise / r, 1]), 0xc4dbe2, 'keep');
  // ribs from the drum to the crown, and three hoops
  const at = (a: number, e: number): [number, number, number] => [dx + Math.cos(a) * r * Math.cos(e), base + rise * Math.sin(e), dz + Math.sin(a) * r * Math.cos(e)];
  const RIBS = 16;
  const STEPS = 5;
  for (let i = 0; i < RIBS; i++) {
    const a = (i / RIBS) * TAU;
    for (let j = 0; j < STEPS; j++) k.steel.beam(at(a, (j / STEPS) * 1.5), at(a, ((j + 1) / STEPS) * 1.5), 0.075, 0xdfe3e4);
  }
  for (const e of [0.42, 0.84, 1.2]) k.steel.add(place(new THREE.TorusGeometry(r * Math.cos(e), 0.035, 4, 40), dx, base + rise * Math.sin(e), dz, Math.PI / 2), 0xdfe3e4);
  // the crown: a boss that the pendulum hangs from, and a gilded ball on top
  k.steel.cyl(0.42, 0.42, 0.14, dx, base + rise - 0.08, dz, 0xdfe3e4, 20);
  k.steel.cyl(0.03, 0.05, 0.7, dx, base + rise, dz, GALV, 8);
  k.steel.add(place(new THREE.SphereGeometry(0.2, 14, 8), dx, base + rise + 0.75, dz), 0xf0b73a);
  // the roof keeps the camera in: it stops at the ceiling, and the dome is out of its reach
  colliders.push(boxCollider(MID, INNER.ceiling + 0.6, midZ, maxX - minX, 1.2, maxZ - minZ));

  /* ---- inside: the floor with a dark border, and the linings of the walls ---- */
  const flat = (b: Batch, x0: number, x1: number, z0: number, z1: number, y: number, colour: number): void => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
    g.rotateX(-Math.PI / 2);
    b.add(place(g, (x0 + x1) / 2, y, (z0 + z1) / 2), colour);
  };
  const I = INNER;
  const edge = 0.45;
  const F0 = gz + 0.02;
  flat(x.floor, I.minX + edge, I.maxX - edge, I.minZ + edge, F0 - edge, 0.02, 0xc9c1b2);
  flat(x.floor, I.minX, I.maxX, I.minZ, I.minZ + edge, 0.02, 0x6e6a66);
  flat(x.floor, I.minX, I.maxX, F0 - edge, F0, 0.02, 0x6e6a66);
  for (const [a, b] of [[I.minX, I.minX + edge], [I.maxX - edge, I.maxX]]) flat(x.floor, a, b, I.minZ + edge, F0 - edge, 0.02, 0x6e6a66);
  // through the back door and over the kerb onto the walk behind the building
  flat(x.floor, DOOR.from, DOOR.to, minZ - 0.1, I.minZ, 0.02, 0x6e6a66);
  // the sill under the wall of glass, out to the paving of the plaza
  flat(k.stone, GLASS.from, GLASS.to, F0, maxZ + 0.05, 0.02, 0x8f8b85);
  const line = (g: THREE.BufferGeometry, colour: number, b: Batch = k.paint): void => void b.add(g, colour);
  const LOW = 4.55;
  // the north wall: timber below, plaster above, with a ledge of light between
  for (const [a, b] of [[I.minX, DOOR.from], [DOOR.to, I.maxX]]) {
    k.timber.add(place(new THREE.PlaneGeometry(b - a, LOW), (a + b) / 2, LOW / 2, I.minZ + 0.012), 0xc79a68, 'turn');
    k.steel.box(b - a, 0.14, 0.035, (a + b) / 2, 0.09, I.minZ + 0.02, DARK_STEEL);
  }
  k.timber.add(place(new THREE.PlaneGeometry(DOOR.to - DOOR.from, LOW - DOOR.height), MID, (LOW + DOOR.height) / 2, I.minZ + 0.012), 0xc79a68, 'turn');
  line(place(new THREE.PlaneGeometry(I.maxX - I.minX, I.ceiling - LOW), MID, (I.ceiling + LOW) / 2, I.minZ + 0.012), PLASTER);
  k.paint.box(I.maxX - I.minX, 0.09, 0.3, MID, LOW + 0.03, I.minZ + 0.15, PLASTER);
  k.lamp.box(I.maxX - I.minX - 0.2, 0.025, 0.05, MID, LOW - 0.03, I.minZ + 0.24, 0xfff3d8);
  // the two end walls: deep blue below, plaster above. The west one is blue to the ceiling, for the lit sign to stand out on
  for (const s of [-1, 1]) {
    const wx = s < 0 ? I.minX + 0.012 : I.maxX - 0.012;
    const ry = (-s * Math.PI) / 2;
    line(place(new THREE.PlaneGeometry(F0 - I.minZ, LOW), wx, LOW / 2, (I.minZ + F0) / 2, 0, ry, 0), NAVY);
    line(place(new THREE.PlaneGeometry(F0 - I.minZ, I.ceiling - LOW), wx, (I.ceiling + LOW) / 2, (I.minZ + F0) / 2, 0, ry, 0), s < 0 ? NAVY : PLASTER);
    if (s > 0) {
      k.paint.box(0.3, 0.09, F0 - I.minZ, wx - s * 0.14, LOW + 0.03, (I.minZ + F0) / 2, PLASTER);
      k.lamp.box(0.05, 0.025, F0 - I.minZ - 0.4, wx - s * 0.23, LOW - 0.03, (I.minZ + F0) / 2, 0xfff3d8);
    }
    // the back of the stone at the ends of the front, and of the window beside it
    const [a, b] = s < 0 ? [I.minX, GLASS.from - 2.1] : [GLASS.to + 2.1, I.maxX];
    line(place(new THREE.PlaneGeometry(b - a, I.ceiling), (a + b) / 2, I.ceiling / 2, I.maxZ - 0.012, 0, Math.PI, 0), PLASTER);
    const [c, d] = s < 0 ? [GLASS.from - 2.1, GLASS.from] : [GLASS.to, GLASS.to + 2.1];
    line(place(new THREE.PlaneGeometry(d - c, 0.3), (c + d) / 2, 0.15, I.maxZ - 0.012, 0, Math.PI, 0), PLASTER);
    x.pane.add(place(new THREE.PlaneGeometry(d - c, BAND - 0.3), (c + d) / 2, BAND / 2 + 0.15, maxZ - 0.12, 0, Math.PI, 0), 0xffffff, 'keep');
  }
  // over the glass, behind the band
  line(place(new THREE.PlaneGeometry(I.maxX - I.minX, I.ceiling - BAND + 0.02), MID, (I.ceiling + BAND) / 2, I.maxZ - 0.02, 0, Math.PI, 0), PLASTER);

  /* ---- the strip behind the back wall: a paved step down to the walk through the grounds ---- */
  flat(k.stone, MID - 4.6, MID + 4.6, minZ - 1.72, minZ - 0.1, 0.018, 0xd8d4cb);
  k.stone.box(6.6, 0.075, 0.5, MID, 0.0375, minZ - 1.5, 0xb7b3ac);
}
