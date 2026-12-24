// The inside of the turbine hall: its steel frame, the overhead crane, the steam turbine and generator set with
// its casing cut away on the visitors' side, the control desk and the shielded corner. World coordinates.
// Nothing here casts a shadow: the roof shades all of it.
import * as THREE from 'three';
import { boxCollider, merge, place, tint } from '../../core/geo';
import { BODY, FONT, HALL_COLOURS } from '../campus/base/signs';
import type { Batches } from '../hall';
import { CRANE, DESK, HALL, LAB, TURBINE } from './layout';
import { fitText, paintBlock } from '../../core/lettering';

const FRAME = 0x3d4650;
const YELLOW = 0xdba51e;
const DARK = 0x2c3138;
const CASING = 0x5c7a6b;
const STATOR = 0x48627a;
const COPPER = 0xc9773a;
const SHAFT = 0xb9c0c7;
const BLADE = 0xd4dae0;
const CONCRETE = 0xc9c6bf;

type P3 = [number, number, number];

/** A round pipe from one point to another. */
function pipe(a: P3, b: P3, r: number): THREE.BufferGeometry {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const g = new THREE.CylinderGeometry(r, r, d.length(), 12);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}

/** The sections of the set along its shaft, as distances east of its middle. */
const SET = {
  hp: { from: -6.3, to: -3.9, r: 0.8 },
  lp: { from: -3.0, to: 1.0, r: 1.15 },
  gen: { from: 2.1, to: 5.9, r: 0.95 },
  bearings: [-7.0, -3.45, 1.55, 6.35],
  exciter: { from: 6.75, to: 7.35 },
} as const;

/**
 * The turning parts of the set, as one geometry round the shaft (which lies along x through the origin): the
 * shaft, the turbine's wheels of blades (small at the steam inlet, large at the exhaust) and the generator's rotor.
 */
export function rotorGeometry(detail: boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const along = (g: THREE.BufferGeometry, x: number) => place(g, x, 0, 0, 0, 0, Math.PI / 2);
  parts.push(tint(along(new THREE.CylinderGeometry(0.15, 0.15, 14.6, 12), 0), SHAFT));
  const blades = detail ? 18 : 12;
  const wheel = (x: number, r: number) => {
    const hub = r * 0.52;
    parts.push(tint(along(new THREE.CylinderGeometry(hub, hub, 0.16, 16), x), 0x8e969e));
    for (let i = 0; i < blades; i++) {
      const a = (i / blades) * Math.PI * 2;
      // each blade stands out from the hub and is twisted to the steam
      const g = new THREE.BoxGeometry(0.035, r - hub, 0.2);
      g.rotateY(0.6);
      g.translate(0, (r + hub) / 2, 0);
      g.rotateX(a);
      g.translate(x, 0, 0);
      parts.push(tint(g, BLADE));
    }
  };
  // high-pressure turbine: five wheels that grow along the steam's way
  for (let i = 0; i < 5; i++) wheel(SET.hp.from + 0.3 + i * 0.45, 0.4 + i * 0.075);
  // low-pressure turbine: the steam enters at the middle and leaves at both ends, so the wheels grow both ways
  for (let i = 0; i < 7; i++) wheel(SET.lp.from + 0.35 + i * 0.55, 0.62 + Math.abs(i - 3) * 0.15);
  // generator rotor: a steel drum with its windings in slots
  const G = SET.gen;
  parts.push(tint(along(new THREE.CylinderGeometry(0.52, 0.52, G.to - G.from - 0.5, 20), (G.from + G.to) / 2), 0x7d8790));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    if (i % 5 === 0) continue;
    parts.push(tint(place(new THREE.BoxGeometry(G.to - G.from - 0.9, 0.05, 0.14), (G.from + G.to) / 2, Math.cos(a) * 0.51, Math.sin(a) * 0.51, a), COPPER));
  }
  for (const x of [G.from + 0.32, G.to - 0.32]) parts.push(tint(along(new THREE.CylinderGeometry(0.44, 0.44, 0.22, 16), x), COPPER));
  return merge(parts);
}

export function buildInside(b: Batches): { colliders: THREE.BufferGeometry[]; glow: THREE.BufferGeometry[] } {
  const colliders: THREE.BufferGeometry[] = [];
  const glow: THREE.BufferGeometry[] = [];
  const H = HALL;
  const inW = H.minX + H.wall;
  const inE = H.maxX - H.wall;
  const midX = (H.minX + H.maxX) / 2;

  /* ---- steel frame: a column each side and two rafters, every 7 m ---- */
  const frames = [-97.5, -90.5, -83.5, -76.5, -69.5];
  for (const z of frames) {
    for (const x of [inW + 0.2, inE - 0.2]) {
      b.steel.box(0.32, H.eave - 0.1, 0.4, x, (H.eave - 0.1) / 2, z, FRAME);
      b.steel.box(0.6, 0.3, 0.4, x + (x < midX ? 0.3 : -0.3), CRANE.rail - 0.38, z, FRAME);
    }
    b.steel.beam([inW + 0.2, H.eave - 0.25, z], [midX, H.ridge - 0.3, z], 0.26, FRAME);
    b.steel.beam([inE - 0.2, H.eave - 0.25, z], [midX, H.ridge - 0.3, z], 0.26, FRAME);
    b.steel.box(H.maxX - H.minX - 1.2, 0.14, 0.14, midX, H.eave + 0.1, z, FRAME);
    b.steel.box(0.14, H.ridge - H.eave - 0.45, 0.14, midX, (H.eave + H.ridge) / 2 - 0.1, z, FRAME);
  }

  /* ---- overhead crane: a rail along each side wall, the bridge across, its trolley and hook ---- */
  const railLen = H.maxZ - H.minZ - H.wall * 2 - 0.2;
  const midZ = (H.minZ + H.maxZ) / 2;
  for (const x of [inW + 0.55, inE - 0.55]) b.steel.box(0.3, 0.44, railLen, x, CRANE.rail, midZ, 0x59626b);
  for (const dz of [-0.75, 0.75]) b.paint.box(inE - inW - 0.7, 0.8, 0.3, midX, CRANE.rail + 0.68, CRANE.z + dz, YELLOW);
  for (const x of [inW + 0.55, inE - 0.55]) b.paint.box(0.5, 0.46, 2.4, x, CRANE.rail + 0.42, CRANE.z, DARK);
  const hookX = 97.2;
  b.paint.box(1.6, 0.5, 1.9, hookX, CRANE.rail + 1.3, CRANE.z, DARK);
  b.steel.beam([hookX, CRANE.rail + 1.1, CRANE.z], [hookX, 5.6, CRANE.z], 0.05, DARK);
  b.paint.box(0.5, 0.6, 0.3, hookX, 5.3, CRANE.z, YELLOW);
  b.steel.box(0.12, 0.4, 0.12, hookX, 4.82, CRANE.z, DARK);

  /* ---- high lamps under the rafters ---- */
  for (const z of [-94, -83.5, -73])
    for (const x of [84, 100]) {
      b.steel.box(0.06, 0.9, 0.06, x, 9.95, z, DARK);
      b.paint.box(1.0, 0.14, 1.0, x, 9.5, z, DARK);
      glow.push(place(new THREE.BoxGeometry(0.86, 0.05, 0.86), x, 9.41, z));
    }

  /* ---- the turbine and generator set ---- */
  const T = TURBINE;
  const top = T.plinth;
  b.stone.box(T.length, top, T.depth, T.x, top / 2, T.z, 0xa9a59c);
  b.paint.box(T.length + 0.1, 0.1, T.depth + 0.1, T.x, top - 0.05, T.z, YELLOW);
  colliders.push(boxCollider(T.x, 1.5, T.z, T.length + 0.2, 3, T.depth + 0.2));
  // a painted line on the floor round the plinth
  for (const [w, d, x, z] of [
    [T.length + 2.4, 0.12, T.x, T.z + T.depth / 2 + 1.1],
    [T.length + 2.4, 0.12, T.x, T.z - T.depth / 2 - 1.1],
    [0.12, T.depth + 2.2, T.x - T.length / 2 - 1.14, T.z],
    [0.12, T.depth + 2.2, T.x + T.length / 2 + 1.14, T.z],
  ] as const)
    b.paint.box(w, 0.012, d, x, 0.034, z, YELLOW);
  // bearing pedestals
  for (const dx of SET.bearings) {
    b.paint.box(0.6, T.shaft - top - 0.12, 1.1, T.x + dx, top + (T.shaft - top - 0.12) / 2, T.z, 0x4b5762);
    b.paint.add(place(new THREE.CylinderGeometry(0.3, 0.3, 0.6, 14), T.x + dx, T.shaft, T.z, 0, 0, Math.PI / 2), 0x4b5762);
  }
  /**
   * A casing round one section, made of staves like a barrel. The quarter facing the visitors (the south side,
   * from a little below the shaft to the top) is left out, so the wheels inside can be seen turning.
   */
  const casing = (from: number, to: number, r: number, colour: number, lined: boolean) => {
    const len = to - from;
    const x = T.x + (from + to) / 2;
    const R = r + 0.14;
    const arc0 = (100 * Math.PI) / 180;
    const arc1 = (335 * Math.PI) / 180;
    const n = 9;
    const chord = 2 * R * Math.tan((arc1 - arc0) / n / 2) + 0.02;
    for (let i = 0; i < n; i++) {
      // the angle is measured from south, round over the top to north
      const f = arc0 + ((i + 0.5) / n) * (arc1 - arc0);
      b.paint.add(place(new THREE.BoxGeometry(len, 0.1, chord), x, T.shaft + R * Math.sin(f), T.z + R * Math.cos(f), Math.PI / 2 - f), colour);
      // the generator's stator: copper bars line the inside of its casing
      if (lined) b.steel.add(place(new THREE.BoxGeometry(len - 0.5, 0.09, chord * 0.5), x, T.shaft + (R - 0.13) * Math.sin(f), T.z + (R - 0.13) * Math.cos(f), Math.PI / 2 - f), COPPER);
    }
    // a flange at each end, and feet down to the plinth
    for (const ex of [T.x + from, T.x + to]) b.paint.add(place(new THREE.CylinderGeometry(R + 0.05, R + 0.05, 0.1, 24), ex, T.shaft, T.z, 0, 0, Math.PI / 2), colour);
    for (const dz of [-R * 0.7, R * 0.7]) b.paint.box(len * 0.8, Math.max(0.1, T.shaft - top - R * 0.72), 0.3, x, top + Math.max(0.1, T.shaft - top - R * 0.72) / 2, T.z + dz, 0x4b5762);
  };
  casing(SET.hp.from, SET.hp.to, SET.hp.r, CASING, false);
  casing(SET.lp.from, SET.lp.to, SET.lp.r, CASING, false);
  casing(SET.gen.from, SET.gen.to, SET.gen.r, STATOR, true);
  b.paint.box(SET.exciter.to - SET.exciter.from, 0.9, 0.9, T.x + (SET.exciter.from + SET.exciter.to) / 2, T.shaft, T.z, 0x7a5a3a);
  // steam pipes: in at the small end from the boiler house beyond the north wall, across from one turbine to the next
  const hpX = T.x + (SET.hp.from + SET.hp.to) / 2;
  const lpX = T.x + (SET.lp.from + SET.lp.to) / 2;
  const north = H.minZ + H.wall;
  for (const g of [
    pipe([hpX - 0.6, T.shaft + 0.3, T.z - 0.9], [hpX - 0.6, 4.6, T.z - 2.2], 0.22),
    pipe([hpX - 0.6, 4.6, T.z - 2.2], [hpX - 0.6, 4.6, north], 0.22),
    pipe([hpX + 0.6, T.shaft + 0.5, T.z - 0.9], [hpX + 0.6, 3.6, T.z - 1.9], 0.26),
    pipe([hpX + 0.6, 3.6, T.z - 1.9], [lpX, 3.6, T.z - 1.9], 0.26),
    pipe([lpX, 3.6, T.z - 1.9], [lpX, T.shaft + 0.9, T.z - 1.1], 0.26),
  ])
    b.steel.add(g, 0xc7ccd1);
  // name plates on the plinth's south face
  const colour = HALL_COLOURS.power;
  const label = (text: string, sub: string) => (g: CanvasRenderingContext2D, w: number, h: number) => {
    g.fillStyle = colour.dark;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `800 ${h * 0.4}px ${FONT}`;
    g.fillText(text, w / 2, h * 0.3);
    g.fillStyle = colour.light;
    g.font = `600 ${h * 0.22}px ${BODY}`;
    paintBlock(g, sub, w / 2, h * 0.77, w * 0.94, h * 0.44, 1.12);
  };
  const face = T.z + T.depth / 2 + 0.012;
  b.plates.add(2.4, 0.36, [hpX + 1.6, top * 0.46, face], label('Steam turbine', 'Steam pushes on the blades and turns the shaft'), { px: 300 });
  b.plates.add(2.4, 0.36, [T.x + (SET.gen.from + SET.gen.to) / 2, top * 0.46, face], label('Generator', 'The shaft turns a magnet (the rotor) inside fixed coils: an e.m.f. is induced in the coils'), { px: 300 });

  /* ---- control desk, facing the set, with the station's diagram on the wall behind it ---- */
  b.paint.box(1.0, 0.86, 3.3, DESK.x, 0.43, DESK.z, 0x3f4a55);
  const slab = new THREE.BoxGeometry(3.3, 0.86, 0.08);
  slab.rotateX(-0.95);
  slab.rotateY(-Math.PI / 2);
  slab.translate(DESK.x - 0.02, 1.08, DESK.z);
  b.paint.add(slab, 0x2f3841);
  b.plates.add(3.0, 0.66, [DESK.x - 0.065, 1.105, DESK.z], (g, w, h) => {
    g.fillStyle = '#1e262d';
    g.fillRect(0, 0, w, h);
    // three round gauges, then rows of lamps and switches
    for (let i = 0; i < 3; i++) {
      const cx = w * (0.1 + i * 0.15);
      const cy = h * 0.5;
      const r = h * 0.34;
      g.fillStyle = '#f1ede2';
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#1e262d';
      g.lineWidth = r * 0.07;
      for (let k = 0; k <= 8; k++) {
        const a = Math.PI * 0.75 + (k / 8) * Math.PI * 1.5;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * r * 0.74, cy + Math.sin(a) * r * 0.74);
        g.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
        g.stroke();
      }
      const a = Math.PI * (1.2 + i * 0.25);
      g.strokeStyle = '#c0392b';
      g.lineWidth = r * 0.09;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + Math.cos(a) * r * 0.7, cy + Math.sin(a) * r * 0.7);
      g.stroke();
    }
    const lamps = ['#58d68d', '#58d68d', '#f2c230', '#58d68d', '#c0392b', '#58d68d', '#58d68d', '#f2c230'];
    lamps.forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(w * (0.55 + i * 0.055), h * 0.3, h * 0.07, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#aab3ba';
      g.fillRect(w * (0.55 + i * 0.055) - h * 0.035, h * 0.55, h * 0.07, h * 0.24);
    });
  }, { ry: -Math.PI / 2, rx: -0.95, px: 300 });
  colliders.push(boxCollider(DESK.x, 0.65, DESK.z, 1.2, 1.3, 3.4));
  b.paint.box(0.08, 2.1, 5.6, inE - 0.05, 3.3, DESK.z, 0x2f3841);
  b.plates.add(5.4, 1.9, [inE - 0.1, 3.3, DESK.z], (g, w, h) => {
    g.fillStyle = '#17212a';
    g.fillRect(0, 0, w, h);
    const names = ['Boiler', 'Turbine', 'Generator', 'Step-up\ntransformer', 'Power lines', 'Step-down\ntransformer', 'Town'];
    const bw = w * 0.116;
    const y = h * 0.5;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = h * 0.022;
    // one size of letters for all the boxes: the largest at which the longest name stays inside its box
    g.font = `700 100px ${BODY}`;
    const longest = Math.max(...names.flatMap((name) => name.split('\n')).map((line) => g.measureText(line).width)) / 100;
    const size = Math.min(h * 0.075, (bw - h * 0.05) / longest);
    names.forEach((name, i) => {
      const x = w * (0.085 + i * 0.138);
      if (i + 1 < names.length) {
        g.strokeStyle = i < 2 ? '#e5e9ec' : '#f2c230';
        g.beginPath();
        g.moveTo(x + bw / 2, y);
        g.lineTo(x + w * 0.138 - bw / 2, y);
        g.stroke();
      }
      g.fillStyle = i === 4 ? '#17212a' : colour.main;
      g.strokeStyle = '#d6dde3';
      g.fillRect(x - bw / 2, y - h * 0.15, bw, h * 0.3);
      if (i !== 4) g.strokeRect(x - bw / 2, y - h * 0.15, bw, h * 0.3);
      g.fillStyle = '#ffffff';
      g.font = `700 ${size}px ${BODY}`;
      name.split('\n').forEach((line, k, all) => g.fillText(line, x, y + (k - (all.length - 1) / 2) * size * 1.2));
    });
    g.fillStyle = '#ffffff';
    g.font = `800 ${h * 0.11}px ${FONT}`;
    g.fillText('From the boiler to the town', w / 2, h * 0.14);
    g.fillStyle = '#d6dde3';
    g.font = `600 ${h * 0.07}px ${BODY}`;
    g.fillText('White: steam and the turning shaft.  Yellow: energy transferred electrically.', w / 2, h * 0.88);
  }, { ry: -Math.PI / 2, px: 260 });

  /* ---- the shielded corner: thick concrete walls on its west and south sides ---- */
  const L = LAB;
  const westLen = L.maxZ - L.minZ;
  b.stone.box(L.wall, L.height, westLen, L.minX + L.wall / 2, L.height / 2, (L.minZ + L.maxZ) / 2, CONCRETE);
  b.stone.box(L.maxX - L.openTo, L.height, L.wall, (L.openTo + L.maxX) / 2, L.height / 2, L.maxZ - L.wall / 2, CONCRETE);
  colliders.push(boxCollider(L.minX + L.wall / 2, L.height / 2, (L.minZ + L.maxZ) / 2, L.wall, L.height, westLen));
  colliders.push(boxCollider((L.openTo + L.maxX) / 2, L.height / 2, L.maxZ - L.wall / 2, L.maxX - L.openTo, L.height, L.wall));
  b.paint.box(L.wall + 0.04, 0.16, westLen, L.minX + L.wall / 2, L.height - 0.08, (L.minZ + L.maxZ) / 2, YELLOW);
  b.paint.box(L.maxX - L.openTo, 0.16, L.wall + 0.04, (L.openTo + L.maxX) / 2, L.height - 0.08, L.maxZ - L.wall / 2, YELLOW);
  b.glass.box(L.wall + 0.04, 0.9, 1.8, L.minX + L.wall / 2, 1.65, -95.4, 0x8fb39a);
  b.stone.add(place(new THREE.PlaneGeometry(L.maxX - L.minX - L.wall, westLen - 0.1).rotateX(-Math.PI / 2), (L.minX + L.wall + L.maxX) / 2, 0.03, (L.minZ + L.maxZ) / 2), 0xdedbd2);
  b.plates.add(1.9, 1.0, [(L.openTo + L.maxX) / 2, 1.85, L.maxZ + 0.012], (g, w, h) => {
    g.fillStyle = '#f2c230';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1c1c1c';
    g.lineWidth = h * 0.04;
    g.strokeRect(h * 0.03, h * 0.03, w - h * 0.06, h - h * 0.06);
    // the radiation warning sign: three blades round a dot
    const cx = h * 0.5;
    const cy = h * 0.5;
    const r = h * 0.34;
    g.fillStyle = '#1c1c1c';
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
      g.beginPath();
      g.arc(cx, cy, r, a - Math.PI / 6, a + Math.PI / 6);
      g.arc(cx, cy, r * 0.3, a + Math.PI / 6, a - Math.PI / 6, true);
      g.closePath();
      g.fill();
    }
    g.beginPath();
    g.arc(cx, cy, r * 0.18, 0, Math.PI * 2);
    g.fill();
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.font = `800 ${h * 0.2}px ${FONT}`;
    fitText(g, 'Radiation', h * 0.94, h * 0.34, w - h * 1.04);
    fitText(g, 'laboratory', h * 0.94, h * 0.58, w - h * 1.04);
    g.font = `600 ${h * 0.12}px ${BODY}`;
    fitText(g, 'Shielded corner', h * 0.94, h * 0.82, w - h * 1.04);
  });

  return { colliders, glow };
}
