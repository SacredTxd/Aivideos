// The jet's outside: fuselage with real window and door openings, wings, tail, engines, landing gear and the
// two airstairs. Everything here can be seen from the campus through the hangar door, so it is kept light.
import * as THREE from 'three';
import { boxCollider, collisionOnly, place } from '../../core/geo';
import type { Batch } from '../campus/base/kit';
import { CABIN_FLOOR, JET } from './layout';
import { cap, loft, roundedRect, Surface, triangulate, type P3 } from './shapes';

const R = JET.radius;
const CY = JET.cy;
const DEG = Math.PI / 180;

/** colours of the paint scheme: plain white with the hall's teal on the fin, winglets and engine lips */
export const PAINT = { white: 0xf3f5f7, belly: 0xbfc6ce, wing: 0xdde2e7, teal: 0x1c7f9c, metal: 0xaab2bb, dark: 0x23272d, tyre: 0x1c1e22, liner: 0xeae6dd };

/** Angles round the fuselage, from the sideways direction to port (+Z) up over the top; in degrees. */
export const ANGLE = {
  /** the cabin floor meets the skin here */
  floor: -Math.asin(JET.floorDrop / R) / DEG,
  /** top of a door */
  door: Math.asin((JET.doorHeight - JET.floorDrop) / R) / DEG,
  /** the strip that holds the cabin windows */
  windowLow: 0.5,
  windowHigh: 15.9,
  /** the large viewing window */
  viewLow: Math.asin((JET.viewWindow.bottom - JET.floorDrop) / R) / DEG,
  viewHigh: Math.asin((JET.viewWindow.top - JET.floorDrop) / R) / DEG,
  /** where the side panels end and the roof begins */
  roof: 32,
} as const;

/** breakpoints up one side, from the floor to the roof line */
const SIDE = [ANGLE.floor, -9.3, ANGLE.viewLow, ANGLE.windowLow, ANGLE.windowHigh, ANGLE.viewHigh, ANGLE.door, ANGLE.roof];
/** breakpoints all the way round: port side, over the roof, down the starboard side, under the belly */
const AROUND: number[] = (() => {
  const out = [...SIDE];
  for (let i = 1; i < 9; i++) out.push(ANGLE.roof + (i * (180 - 2 * ANGLE.roof)) / 9);
  for (let i = SIDE.length - 1; i >= 0; i--) out.push(180 - SIDE[i]);
  const from = 180 - ANGLE.floor;
  const to = 360 + ANGLE.floor;
  for (let i = 1; i < 11; i++) out.push(from + (i * (to - from)) / 11);
  return out;
})();

/** Radius of the fuselage and height of its centre at a distance X from the nose tip. */
export function fuselageAt(X: number): { r: number; cy: number } {
  if (X < JET.noseEnd) {
    const s = Math.max(0, X / JET.noseEnd);
    return { r: R * Math.pow(1 - Math.pow(1 - s, 1.9), 0.75), cy: CY - 0.55 * (1 - s) * (1 - s) };
  }
  if (X <= JET.tailStart) return { r: R, cy: CY };
  const t = Math.min(1, (X - JET.tailStart) / (JET.length - JET.tailStart));
  const r = R * (1 - 0.86 * Math.pow(t, 1.5));
  return { r, cy: CY + (R - r) * 0.7 };
}

/** A point of the jet in the world. X from the nose tip, Z to port. */
const W = (X: number, y: number, Z: number): P3 => [JET.x + X, y, JET.z + Z];

/** A point on the fuselage. th in degrees; k scales the radius (the inner lining is a little smaller). */
function onSkin(X: number, th: number, k = 1): P3 {
  const { r, cy } = fuselageAt(X);
  return W(X, cy + k * r * Math.sin(th * DEG), k * r * Math.cos(th * DEG));
}

/** The outward direction at a point on the fuselage. */
function skinNormal(X: number, th: number, sign = 1): P3 {
  const e = 0.01;
  const a = fuselageAt(X - e);
  const b = fuselageAt(X + e);
  const dr = (b.r - a.r) / (2 * e);
  const dc = (b.cy - a.cy) / (2 * e);
  const s = Math.sin(th * DEG);
  const c = Math.cos(th * DEG);
  const nx = -(dr + dc * s);
  const l = Math.hypot(nx, 1) * sign;
  return [nx / l, s / l, c / l];
}

/** The window centres along one side, leaving out any that fall in a door or in the viewing window. */
function windowsOn(side: 1 | -1): number[] {
  const out: number[] = [];
  for (let i = 0; i < JET.windowCount; i++) {
    const x = JET.windowFirst + i * JET.windowPitch;
    const clash = side === 1 ? JET.doors.some((d) => x + 0.4 > d.from && x - 0.4 < d.to) : x + 0.4 > JET.viewWindow.from && x - 0.4 < JET.viewWindow.to;
    if (!clash) out.push(x);
  }
  return out;
}

const WINDOW = { halfCell: 0.33, halfWide: 0.2, halfTall: 0.28, corner: 0.15, centre: 8.2 };

/** A window's outline as points (X, angle in degrees). */
function windowOutline(xc: number, grow = 0): [number, number][] {
  const v = (WINDOW.centre * DEG) * R;
  return roundedRect(xc - WINDOW.halfWide - grow, v - WINDOW.halfTall - grow, xc + WINDOW.halfWide + grow, v + WINDOW.halfTall + grow, WINDOW.corner + grow, 4).map(([x, y]) => [x, y / R / DEG]);
}

/**
 * The side panels of the plain part of the fuselage, with their openings. `k` is the radius scale and `sign`
 * is 1 for the outer skin and -1 for the cabin lining, which faces inwards.
 */
function sidePanels(side: 1 | -1, k: number, sign: 1 | -1): Surface {
  const s = new Surface();
  const th = (t: number) => (side === 1 ? t : 180 - t);
  const windows = windowsOn(side);
  const xs = new Set<number>([JET.noseEnd, JET.tailStart]);
  if (side === 1) for (const d of JET.doors) xs.add(d.from).add(d.to);
  else xs.add(JET.viewWindow.from).add(JET.viewWindow.to);
  for (const w of windows) xs.add(+(w - WINDOW.halfCell).toFixed(3)).add(+(w + WINDOW.halfCell).toFixed(3));
  const X = [...xs].sort((a, b) => a - b);
  for (let i = 0; i + 1 < X.length; i++) {
    const xa = X[i];
    const xb = X[i + 1];
    const xm = (xa + xb) / 2;
    const inDoor = side === 1 && JET.doors.some((d) => xm > d.from && xm < d.to);
    const inView = side === -1 && xm > JET.viewWindow.from && xm < JET.viewWindow.to;
    const win = windows.find((w) => Math.abs(w - xm) < 0.01);
    for (let j = 0; j + 1 < SIDE.length; j++) {
      const ta = SIDE[j];
      const tb = SIDE[j + 1];
      const tm = (ta + tb) / 2;
      if (inDoor && tm < ANGLE.door) continue;
      if (inView && tm > ANGLE.viewLow && tm < ANGLE.viewHigh) continue;
      if (win !== undefined && ta === ANGLE.windowLow) {
        // a panel with a rounded window cut out of it
        const { points, faces } = triangulate(
          [
            [xa, ta],
            [xb, ta],
            [xb, tb],
            [xa, tb],
          ],
          [windowOutline(win)],
        );
        for (const f of faces) {
          const [a, b, c] = f.map((q) => points[q]);
          s.tri(onSkin(a[0], th(a[1]), k), onSkin(b[0], th(b[1]), k), onSkin(c[0], th(c[1]), k), skinNormal(a[0], th(a[1]), sign), skinNormal(b[0], th(b[1]), sign), skinNormal(c[0], th(c[1]), sign));
        }
        continue;
      }
      s.quad(onSkin(xa, th(ta), k), onSkin(xb, th(ta), k), onSkin(xb, th(tb), k), onSkin(xa, th(tb), k), skinNormal(xa, th(ta), sign), skinNormal(xb, th(ta), sign), skinNormal(xb, th(tb), sign), skinNormal(xa, th(tb), sign));
    }
  }
  return s;
}

/** A strip of the fuselage between two angles, in `steps` pieces, over the whole plain part. */
function strip(from: number, to: number, steps: number, k: number, sign: 1 | -1, xa: number = JET.noseEnd, xb: number = JET.tailStart): Surface {
  const s = new Surface();
  for (let i = 0; i < steps; i++) {
    const ta = from + ((to - from) * i) / steps;
    const tb = from + ((to - from) * (i + 1)) / steps;
    s.quad(onSkin(xa, ta, k), onSkin(xb, ta, k), onSkin(xb, tb, k), onSkin(xa, tb, k), skinNormal(xa, ta, sign), skinNormal(xb, ta, sign), skinNormal(xb, tb, sign), skinNormal(xa, tb, sign));
  }
  return s;
}

const ringAt = (X: number, k = 1, angles: number[] = AROUND): P3[] => angles.map((t) => onSkin(X, t, k));

/** A wing, tailplane or fin: a smooth skin through aerofoil sections. `thick` runs along y, or along Z for the fin. */
interface Section {
  /** leading edge: X, y, Z */
  le: P3;
  chord: number;
  thick: number;
}
const FOIL: [number, number][] = [
  [0, 0],
  [0.03, 0.32],
  [0.12, 0.52],
  [0.32, 0.6],
  [0.62, 0.42],
  [1, 0.02],
  [0.62, -0.2],
  [0.32, -0.36],
  [0.12, -0.38],
  [0.03, -0.25],
];
function foil(sections: Section[], upright = false): { skin: THREE.BufferGeometry; tip: THREE.BufferGeometry } {
  const rings = sections.map((s) => FOIL.map(([u, w]): P3 => (upright ? W(s.le[0] + u * s.chord, s.le[1], s.le[2] + w * s.thick) : W(s.le[0] + u * s.chord, s.le[1] + w * s.thick, s.le[2]))));
  const a = sections[sections.length - 2].le;
  const b = sections[sections.length - 1].le;
  return { skin: loft(rings), tip: cap(rings[rings.length - 1], [0, b[1] - a[1], b[2] - a[2]]) };
}

export interface JetExterior {
  colliders: THREE.BufferGeometry[];
}

/**
 * Build the outside of the jet into the given batches: `skin` takes the painted parts (its material is the
 * jet's own gloss paint), `glass` the windows, `steel` and `paint` the airstairs.
 */
export function buildJetExterior(skin: Batch, glass: Batch, steel: Batch, paint: Batch, detail: boolean): JetExterior {
  const colliders: THREE.BufferGeometry[] = [];
  // white above, grey under the belly
  const twoTone = (p: THREE.Vector3, c: THREE.Color) => {
    if (p.y < CY - 1.95) c.set(PAINT.belly);
  };

  /* ---------------- fuselage ---------------- */
  for (const side of [1, -1] as const) skin.add(sidePanels(side, 1, 1).geometry(), PAINT.white, 'box', twoTone);
  skin.add(strip(ANGLE.roof, 180 - ANGLE.roof, 9, 1, 1).geometry(), PAINT.white);
  skin.add(strip(180 - ANGLE.floor, 360 + ANGLE.floor, 11, 1, 1).geometry(), PAINT.white, 'box', twoTone);
  // nose and tail
  const noseAt = [0.02, 0.06, 0.12, 0.2, 0.3, 0.42, 0.56, 0.7, 0.85, 1].map((s) => s * JET.noseEnd);
  skin.add(loft(noseAt.map((x) => ringAt(x))), PAINT.white, 'box', twoTone);
  skin.add(cap(ringAt(noseAt[0]), [-1, 0, 0]), PAINT.white);
  const tailAt = [0, 0.1, 0.22, 0.38, 0.56, 0.74, 0.9, 1].map((t) => JET.tailStart + t * (JET.length - JET.tailStart));
  skin.add(loft(tailAt.map((x) => ringAt(x))), PAINT.white, 'box', twoTone);
  skin.add(cap(ringAt(JET.length), [1, 0, 0]), PAINT.dark);

  // flight deck windows: dark panes just proud of the skin
  const pane = (xa: number, xb: number, ta: number, tb: number) => {
    const s = new Surface();
    const nx = 3;
    const nt = 3;
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nt; j++) {
        const x0 = xa + ((xb - xa) * i) / nx;
        const x1 = xa + ((xb - xa) * (i + 1)) / nx;
        const t0 = ta + ((tb - ta) * j) / nt;
        const t1 = ta + ((tb - ta) * (j + 1)) / nt;
        s.quad(onSkin(x0, t0, 1.012), onSkin(x1, t0, 1.012), onSkin(x1, t1, 1.012), onSkin(x0, t1, 1.012), skinNormal(x0, t0), skinNormal(x1, t0), skinNormal(x1, t1), skinNormal(x0, t1));
      }
    glass.add(s.geometry(), 0x18222c);
  };
  for (const [ta, tb] of [
    [18, 46],
    [134, 162],
  ])
    pane(2.45, 4.25, ta, tb);
  for (const [ta, tb] of [
    [50, 88],
    [92, 130],
  ])
    pane(2.05, 3.25, ta, tb);

  // cabin windows: dark glass seen from outside. The glass faces outwards only, so from inside the view is clear.
  for (const side of [1, -1] as const) {
    const th = (t: number) => (side === 1 ? t : 180 - t);
    for (const xc of windowsOn(side)) {
      const { points, faces } = triangulate(windowOutline(xc, 0.015));
      const s = new Surface();
      for (const f of faces) {
        const [a, b, c] = f.map((q) => points[q]);
        s.tri(onSkin(a[0], th(a[1]), 1.004), onSkin(b[0], th(b[1]), 1.004), onSkin(c[0], th(c[1]), 1.004), skinNormal(a[0], th(a[1])), skinNormal(b[0], th(b[1])), skinNormal(c[0], th(c[1])));
      }
      glass.add(s.geometry(), 0x1c2a36);
    }
  }
  // the viewing window over the starboard wing
  {
    const v = JET.viewWindow;
    const s = new Surface();
    const steps = 4;
    for (let j = 0; j < steps; j++) {
      const ta = 180 - (ANGLE.viewLow + ((ANGLE.viewHigh - ANGLE.viewLow) * j) / steps);
      const tb = 180 - (ANGLE.viewLow + ((ANGLE.viewHigh - ANGLE.viewLow) * (j + 1)) / steps);
      s.quad(onSkin(v.from, ta, 1.004), onSkin(v.to, ta, 1.004), onSkin(v.to, tb, 1.004), onSkin(v.from, tb, 1.004), skinNormal(v.from, ta), skinNormal(v.to, ta), skinNormal(v.to, tb), skinNormal(v.from, tb));
    }
    glass.add(s.geometry(), 0x1c2a36);
  }

  // the doors stand open, swung forward against the fuselage
  for (const d of JET.doors) {
    const s = new Surface();
    const xa = d.from - 1.6;
    const xb = d.from - 0.18;
    const k = 1.07;
    const steps = 5;
    for (let j = 0; j < steps; j++) {
      const ta = ANGLE.floor + ((ANGLE.door - ANGLE.floor) * j) / steps;
      const tb = ANGLE.floor + ((ANGLE.door - ANGLE.floor) * (j + 1)) / steps;
      s.quad(onSkin(xa, ta, k), onSkin(xb, ta, k), onSkin(xb, tb, k), onSkin(xa, tb, k), skinNormal(xa, ta), skinNormal(xb, ta), skinNormal(xb, tb), skinNormal(xa, tb));
      // front and back edges of the door
      s.quad(onSkin(xa, ta, 1), onSkin(xa, ta, k), onSkin(xa, tb, k), onSkin(xa, tb, 1), [-1, 0, 0]);
      s.quad(onSkin(xb, ta, 1), onSkin(xb, ta, k), onSkin(xb, tb, k), onSkin(xb, tb, 1), [1, 0, 0]);
    }
    s.quad(onSkin(xa, ANGLE.door, 1), onSkin(xb, ANGLE.door, 1), onSkin(xb, ANGLE.door, k), onSkin(xa, ANGLE.door, k), [0, 1, 0]);
    s.quad(onSkin(xa, ANGLE.floor, 1), onSkin(xb, ANGLE.floor, 1), onSkin(xb, ANGLE.floor, k), onSkin(xa, ANGLE.floor, k), [0, -1, 0]);
    skin.add(s.geometry(), PAINT.white);
  }

  /* ---------------- wings and tail ---------------- */
  for (const side of [1, -1] as const) {
    const wing = foil([
      { le: [14.6, 3.0, side * 1.9], chord: 8.6, thick: 0.95 },
      { le: [17.9, 3.4, side * 7.6], chord: 5.9, thick: 0.62 },
      { le: [24.5, 4.4, side * 19], chord: 2.1, thick: 0.2 },
    ]);
    skin.add(wing.skin, PAINT.wing);
    colliders.push(collisionOnly(wing.skin));
    const winglet = foil(
      [
        { le: [24.7, 4.42, side * 19], chord: 1.85, thick: 0.16 },
        { le: [26.5, 6.7, side * 19.5], chord: 0.9, thick: 0.08 },
      ],
      true,
    );
    skin.add(winglet.skin, PAINT.teal).add(winglet.tip, PAINT.teal);
    const tailplane = foil([
      { le: [38.9, 6.25, side * 0.5], chord: 5.2, thick: 0.42 },
      { le: [43.4, 6.6, side * 7.4], chord: 1.9, thick: 0.14 },
    ]);
    skin.add(tailplane.skin, PAINT.wing).add(tailplane.tip, PAINT.wing);
    colliders.push(collisionOnly(tailplane.skin));
  }
  const fin = foil(
    [
      { le: [35.6, 6.5, 0], chord: 9.2, thick: 0.55 },
      { le: [43.0, 14.4, 0], chord: 3.4, thick: 0.2 },
    ],
    true,
  );
  skin.add(fin.skin, PAINT.teal).add(fin.tip, PAINT.teal);

  /* ---------------- engines ---------------- */
  const circle = (X: number, y: number, Z: number, r: number, n = 20): P3[] => Array.from({ length: n }, (_, i) => W(X, y + r * Math.sin((i / n) * Math.PI * 2), Z + r * Math.cos((i / n) * Math.PI * 2)));
  for (const side of [1, -1] as const) {
    const Z = side * JET.engineZ;
    const y = JET.engineY;
    const x0 = JET.engineX;
    const outer: [number, number][] = [
      [0, 1.1],
      [0.12, 1.24],
      [0.5, 1.36],
      [1.6, 1.42],
      [2.8, 1.3],
      [3.9, 1.02],
      [4.3, 0.9],
    ];
    skin.add(loft(outer.map(([dx, r]) => circle(x0 + dx, y, Z, r))), PAINT.white, 'box', (p, c) => {
      if (p.x < JET.x + x0 + 0.42) c.set(PAINT.teal);
    });
    // the intake: lip, duct, fan and spinner
    skin.add(loft([circle(x0, y, Z, 1.1), circle(x0 + 0.08, y, Z, 1.0), circle(x0 + 0.72, y, Z, 0.98)], { inward: true }), PAINT.metal);
    const fan = new Surface();
    const blades = 20;
    for (let i = 0; i < blades; i++) {
      const a0 = (i / blades) * Math.PI * 2;
      const a1 = ((i + 0.82) / blades) * Math.PI * 2;
      const at = (a: number, r: number): P3 => W(x0 + 0.7, y + r * Math.sin(a), Z + r * Math.cos(a));
      fan.quad(at(a0, 0.3), at(a1, 0.3), at(a1 + 0.12, 0.98), at(a0 + 0.12, 0.98), [-1, 0, 0]);
    }
    skin.add(fan.geometry(), 0x596270);
    skin.add(cap(circle(x0 + 0.72, y, Z, 0.99), [-1, 0, 0]), 0x16181c);
    skin.add(loft([circle(x0 + 0.7, y, Z, 0.34, 12), circle(x0 + 0.42, y, Z, 0.22, 12), circle(x0 + 0.26, y, Z, 0.05, 12)]), PAINT.dark);
    // the nozzle: a dark ring where the fan's air leaves, and the cone of the hot core inside it
    const nozzle = new Surface();
    const ro = circle(x0 + 4.3, y, Z, 0.9);
    const ri = circle(x0 + 4.3, y, Z, 0.5);
    for (let i = 0; i < ro.length; i++) nozzle.quad(ro[i], ro[(i + 1) % ro.length], ri[(i + 1) % ri.length], ri[i], [1, 0, 0]);
    skin.add(nozzle.geometry(), 0x17191d);
    skin.add(loft([circle(x0 + 3.9, y, Z, 0.56, 14), circle(x0 + 4.7, y, Z, 0.46, 14), circle(x0 + 5.35, y, Z, 0.16, 14)]), 0x8b929b);
    skin.add(cap(circle(x0 + 5.35, y, Z, 0.16, 14), [1, 0, 0]), PAINT.dark);
    // pylon up to the wing
    const box = (X: number, ya: number, yb: number, w: number): P3[] => [W(X, ya, Z - w), W(X, ya, Z + w), W(X, yb, Z + w), W(X, yb, Z - w)];
    const pylon = loft([box(x0 + 1.3, y + 1.3, y + 1.42, 0.1), box(x0 + 3.2, y + 0.9, y + 1.5, 0.17), box(x0 + 5.2, y + 0.75, y + 1.4, 0.17), box(x0 + 7.0, y + 0.8, y + 1.15, 0.1)]);
    skin.add(pylon, PAINT.white);
    colliders.push(place(new THREE.CylinderGeometry(1.42, 1.3, 4.4, 10), JET.x + x0 + 2.2, y, JET.z + Z, 0, 0, Math.PI / 2));
  }

  /* ---------------- landing gear ---------------- */
  const wheel = (X: number, Z: number, r: number, w: number) => {
    skin.add(place(new THREE.CylinderGeometry(r, r, w, 18), JET.x + X, r, JET.z + Z, Math.PI / 2), PAINT.tyre);
    skin.add(place(new THREE.CylinderGeometry(r * 0.52, r * 0.52, w + 0.04, 12), JET.x + X, r, JET.z + Z, Math.PI / 2), 0xd4d9de);
  };
  const leg = (X: number, Z: number, top: number, r: number, thick: number) => {
    skin.beam([JET.x + X, top, JET.z + Z], [JET.x + X, r, JET.z + Z], thick, PAINT.metal);
    skin.beam([JET.x + X + 1.1, top - 0.1, JET.z + Z], [JET.x + X + 0.05, r + 0.35, JET.z + Z], thick * 0.55, PAINT.metal);
    colliders.push(boxCollider(JET.x + X, top / 2, JET.z + Z, 0.9, top, 1.5));
  };
  leg(7.0, 0, 2.25, 0.5, 0.18);
  for (const s of [-0.3, 0.3]) wheel(7.0, s, 0.5, 0.26);
  for (const side of [1, -1]) {
    leg(21.8, side * 3.4, 3.1, 0.68, 0.26);
    for (const s of [-0.4, 0.4]) wheel(21.8, side * 3.4 + s, 0.68, 0.42);
    if (detail) {
      // chocks under the main wheels
      for (const dx of [-0.92, 0.92]) paint.box(0.34, 0.22, 1.5, JET.x + 21.8 + dx, 0.11, JET.z + side * 3.4, 0xe2a51f);
    }
  }
  if (detail) for (const dx of [-0.7, 0.7]) paint.box(0.3, 0.2, 0.95, JET.x + 7.0 + dx, 0.1, JET.z, 0xe2a51f);

  /* ---------------- airstairs ---------------- */
  const steps = 22;
  const rise = CABIN_FLOOR / steps;
  const z0 = 3.75;
  const z1 = JET.stairsEnd - 0.17;
  const tread = (z1 - z0) / steps;
  const slope = Math.atan2(CABIN_FLOOR, z1 - z0);
  const length = Math.hypot(CABIN_FLOOR, z1 - z0);
  for (const d of JET.doors) {
    const xc = JET.x + (d.from + d.to) / 2;
    const zw = (Z: number) => JET.z + Z;
    // the landing at the door
    paint.box(1.5, 0.12, z0 - 2.3, xc, CABIN_FLOOR - 0.06, zw((z0 + 2.3) / 2), 0x9aa2ab);
    for (let i = 0; i < steps; i++) paint.box(1.4, 0.05, tread + 0.03, xc, CABIN_FLOOR - (i + 1) * rise - 0.025, zw(z0 + (i + 0.5) * tread), 0x9aa2ab);
    for (const sx of [-0.74, 0.74]) {
      // side panels, seen from both sides
      const panel = new Surface();
      const a: P3 = [xc + sx, CABIN_FLOOR + 1.0, zw(z0)];
      const b: P3 = [xc + sx, 1.0, zw(z1)];
      const c: P3 = [xc + sx, 0.06, zw(z1)];
      const e: P3 = [xc + sx, CABIN_FLOOR - 0.3, zw(z0)];
      panel.quad(a, b, c, e, [1, 0, 0]).quad(a, b, c, e, [-1, 0, 0]);
      const g: P3 = [xc + sx, CABIN_FLOOR + 1.0, zw(2.5)];
      const f: P3 = [xc + sx, CABIN_FLOOR - 0.3, zw(2.5)];
      panel.quad(g, a, e, f, [1, 0, 0]).quad(g, a, e, f, [-1, 0, 0]);
      paint.add(panel.geometry(), PAINT.white);
      // handrails in yellow
      steel.beam([xc + sx, CABIN_FLOOR + 1.06, zw(2.5)], [xc + sx, CABIN_FLOOR + 1.06, zw(z0)], 0.07, 0xe2a51f);
      steel.beam([xc + sx, CABIN_FLOOR + 1.06, zw(z0)], [xc + sx, 1.06, zw(z1)], 0.07, 0xe2a51f);
      steel.beam([xc + sx, 1.06, zw(z1)], [xc + sx, 0, zw(z1)], 0.07, 0xe2a51f);
      // legs under the landing, with a brace
      steel.beam([xc + sx, CABIN_FLOOR - 0.12, zw(z0 - 0.1)], [xc + sx, 0, zw(z0 - 0.1)], 0.12, 0x8d949c);
      if (detail) steel.beam([xc + sx, CABIN_FLOOR - 0.5, zw(z0 - 0.1)], [xc + sx, 0.15, zw(z0 + 2.6)], 0.07, 0x8d949c);
      colliders.push(place(new THREE.BoxGeometry(0.08, 1.15, length), xc + sx * 1.04, CABIN_FLOOR / 2 + 0.52, zw((z0 + z1) / 2), slope));
      colliders.push(boxCollider(xc + sx * 1.04, CABIN_FLOOR + 0.55, zw((z0 + 2.3) / 2), 0.08, 1.15, z0 - 2.3));
    }
    if (detail) steel.beam([xc - 0.74, 0.9, zw(z0 - 0.1)], [xc + 0.74, 0.9, zw(z0 - 0.1)], 0.07, 0x8d949c);
    // the canopy over the landing and the top of the flight: a roof and solid sides. Besides keeping the rain
    // off, it means the cabin can only be looked into from the stairs themselves.
    const ce = JET.canopyEnd;
    const top = CABIN_FLOOR + 2.35;
    const railAt = CABIN_FLOOR - ((ce - z0) / (z1 - z0)) * CABIN_FLOOR + 1.0;
    for (const sx of [-0.74, 0.74]) {
      const wall = new Surface();
      const a: P3 = [xc + sx, CABIN_FLOOR + 1.0, zw(2.6)];
      const b: P3 = [xc + sx, CABIN_FLOOR + 1.0, zw(z0)];
      const c: P3 = [xc + sx, railAt, zw(ce)];
      const d: P3 = [xc + sx, top, zw(ce)];
      const e: P3 = [xc + sx, top, zw(2.2)];
      for (const n of [1, -1]) wall.tri(e, a, b, [n, 0, 0]).tri(e, b, c, [n, 0, 0]).tri(e, c, d, [n, 0, 0]);
      paint.add(wall.geometry(), PAINT.white, 'box', (p, col) => {
        if (p.y > top - 0.02) col.set(PAINT.teal);
      });
      colliders.push(boxCollider(xc + sx * 1.04, (CABIN_FLOOR - 1.3 + top) / 2, zw((2.5 + ce) / 2), 0.08, top - CABIN_FLOOR + 1.3, ce - 2.5));
    }
    paint.box(1.62, 0.07, ce - 2.15, xc, top + 0.035, zw((2.15 + ce) / 2), PAINT.teal);
    colliders.push(boxCollider(xc, top + 0.1, zw((2.2 + ce) / 2), 1.6, 0.2, ce - 2.2));
    // what the student walks on: a ramp under the steps and the landing
    const n: P3 = [0, Math.cos(slope), Math.sin(slope)];
    colliders.push(place(new THREE.BoxGeometry(1.5, 0.24, length), xc, CABIN_FLOOR / 2 - n[1] * 0.12, zw((z0 + z1) / 2) - n[2] * 0.12, slope));
    colliders.push(boxCollider(xc, CABIN_FLOOR - 0.15, zw((z0 + 2.2) / 2), 1.6, 0.3, z0 - 2.2 + 0.1));
  }

  /* ---------------- what the student bumps into ---------------- */
  // the fuselage: a plain tube, a little inside the skin, open at the two doors
  const tube = new Surface();
  const kc = 2.5 / R;
  const X = [JET.noseEnd, ...JET.doors.flatMap((d) => [d.from, d.to]), JET.tailStart];
  for (let i = 0; i + 1 < X.length; i++) {
    const inDoor = JET.doors.some((d) => (X[i] + X[i + 1]) / 2 > d.from && (X[i] + X[i + 1]) / 2 < d.to);
    if (!inDoor) tube.quad(onSkin(X[i], ANGLE.floor, kc), onSkin(X[i + 1], ANGLE.floor, kc), onSkin(X[i + 1], ANGLE.door, kc), onSkin(X[i], ANGLE.door, kc), [0, 0, 1]);
  }
  colliders.push(tube.geometry(), strip(ANGLE.door, 180 - ANGLE.floor, 9, kc, 1).geometry(), strip(180 - ANGLE.floor, 360 + ANGLE.floor, 6, kc, 1).geometry());
  const coarse = Array.from({ length: 10 }, (_, i) => i * 36);
  colliders.push(collisionOnly(loft([0.3, 1.2, 2.6, 4, JET.noseEnd].map((x) => ringAt(x, kc, coarse)))));
  colliders.push(collisionOnly(loft([JET.tailStart, 37, 41, JET.length].map((x) => ringAt(x, kc, coarse)))));
  for (const g of colliders) {
    g.deleteAttribute('normal');
    g.deleteAttribute('uv');
  }
  return { colliders };
}

/** the cabin's lining is this far from the centre line */
export const LINING = 2.45;

/**
 * The cabin's lining: the inner wall with the same window and door openings as the skin, the sides of
 * each opening between the two, and the curve up to the ceiling. Goes into the cabin's `paint` batch.
 */
export function buildLining(paint: Batch): void {
  const k = LINING / R;
  // from the side panels up to the flat ceiling
  const up = Math.asin((JET.ceiling - JET.floorDrop) / LINING) / DEG;
  paint.add(strip(ANGLE.roof, up, 2, k, -1).geometry(), PAINT.liner);
  paint.add(strip(180 - up, 180 - ANGLE.roof, 2, k, -1).geometry(), PAINT.liner);
  for (const side of [1, -1] as const) {
    const th = (t: number) => (side === 1 ? t : 180 - t);
    paint.add(sidePanels(side, k, -1).geometry(), PAINT.liner);
    // the depth of each window opening
    for (const xc of windowsOn(side)) {
      const o = windowOutline(xc);
      const s = new Surface();
      const mid = onSkin(xc, th(WINDOW.centre), (1 + k) / 2);
      for (let i = 0; i < o.length; i++) {
        const a = o[i];
        const b = o[(i + 1) % o.length];
        const pa = onSkin(a[0], th(a[1]), (1 + k) / 2);
        const n: P3 = [mid[0] - pa[0], mid[1] - pa[1], mid[2] - pa[2]];
        const l = Math.hypot(...n) || 1;
        s.quad(onSkin(a[0], th(a[1]), 1), onSkin(b[0], th(b[1]), 1), onSkin(b[0], th(b[1]), k), onSkin(a[0], th(a[1]), k), [n[0] / l, n[1] / l, n[2] / l]);
      }
      paint.add(s.geometry(), 0xd9d5cb);
    }
  }
  // the frame of the viewing window
  {
    const v = JET.viewWindow;
    const s = new Surface();
    const lo = 180 - ANGLE.viewLow;
    const hi = 180 - ANGLE.viewHigh;
    s.quad(onSkin(v.from, lo, 1), onSkin(v.to, lo, 1), onSkin(v.to, lo, k), onSkin(v.from, lo, k), [0, 1, 0]);
    s.quad(onSkin(v.from, hi, 1), onSkin(v.to, hi, 1), onSkin(v.to, hi, k), onSkin(v.from, hi, k), [0, -1, 0]);
    s.quad(onSkin(v.from, lo, 1), onSkin(v.from, hi, 1), onSkin(v.from, hi, k), onSkin(v.from, lo, k), [1, 0, 0]);
    s.quad(onSkin(v.to, lo, 1), onSkin(v.to, hi, 1), onSkin(v.to, hi, k), onSkin(v.to, lo, k), [-1, 0, 0]);
    paint.add(s.geometry(), 0x8d949c);
  }
  // the frames of the two doors
  for (const d of JET.doors) {
    const s = new Surface();
    s.quad(onSkin(d.from, ANGLE.floor, 1), onSkin(d.from, ANGLE.door, 1), onSkin(d.from, ANGLE.door, k), onSkin(d.from, ANGLE.floor, k), [1, 0, 0]);
    s.quad(onSkin(d.to, ANGLE.floor, 1), onSkin(d.to, ANGLE.door, 1), onSkin(d.to, ANGLE.door, k), onSkin(d.to, ANGLE.floor, k), [-1, 0, 0]);
    s.quad(onSkin(d.from, ANGLE.door, 1), onSkin(d.to, ANGLE.door, 1), onSkin(d.to, ANGLE.door, k), onSkin(d.from, ANGLE.door, k), [0, -1, 0]);
    paint.add(s.geometry(), 0x8d949c);
  }
}
