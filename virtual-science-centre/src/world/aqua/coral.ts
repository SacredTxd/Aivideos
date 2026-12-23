// The reef and the floors of the tanks: rock, coral, sponges, sand. All of one tank's scenery is one mesh, coloured by
// its vertices; only what sways in the water (the anemone, the seagrass, the soft corals) is drawn beside it.
import * as THREE from 'three';
import { rng, smooth, TAU } from '../../core/math';
import { Batch, makeNoise } from '../campus/base/kit';
import { ANEMONE, EELS, MORAY, ROCKS } from './paths.model';
import { waterMaterial, type Water } from './water';

type Shade = (p: THREE.Vector3, c: THREE.Color) => void;
const noise = makeNoise(4711);
const n3 = (x: number, y: number, z: number, f: number): number => (noise(x * f + y * f * 0.7, z * f - y * f * 0.4, 3) + noise(y * f * 1.1 + 9.1, x * f * 0.8 - z * f * 0.6 + 3.3, 3)) / 2;
const _c = new THREE.Color();

/** A dome of rock, lumpy, in browns with patches of pink and green crust. Smooth normals are kept: it is indexed. */
export function dome(b: Batch, x: number, y: number, z: number, r: number, h: number, o: { detail?: number; dark?: number; light?: number; crust?: number; rough?: number } = {}): void {
  const g = new THREE.SphereGeometry(1, (o.detail ?? 14) * 2, o.detail ?? 14, 0, TAU, 0, Math.PI * 0.56);
  const p = g.attributes.position;
  const rough = o.rough ?? 0.22;
  for (let i = 0; i < p.count; i++) {
    const [px, py, pz] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = 1 - rough * 0.8 + rough * 1.6 * (n3(x + px * r, y + py * h, z + pz * r, 1.7) - 0.5) - rough * 0.5 * Math.abs(n3(x + px * r, py * h, z + pz * r, 4.1) - 0.5);
    p.setXYZ(i, x + px * r * k, y + py * h * k, z + pz * r * k);
  }
  g.computeVertexNormals();
  const [dark, light, crust] = [new THREE.Color(o.dark ?? 0x3d3428), new THREE.Color(o.light ?? 0x8d7a5c), new THREE.Color(o.crust ?? 0x9a5a78)];
  b.add(g, 0xffffff, 'keep', (q, c) => {
    const v = n3(q.x, q.y, q.z, 2.3);
    c.copy(dark).lerp(light, smooth(0.32, 0.7, v));
    c.lerp(crust, smooth(0.56, 0.68, n3(q.x + 7, q.y, q.z, 1.4)) * 0.75);
    c.lerp(_c.set(0x5d7a3c), smooth(0.58, 0.72, n3(q.x - 5, q.y, q.z + 11, 1.1)) * 0.6);
    c.multiplyScalar(0.62 + 0.6 * smooth(y, y + h, q.y));
  });
}

/** Branching (staghorn) coral: brown or blue stems with pale tips. */
export function staghorn(b: Batch, x: number, y: number, z: number, size: number, colour: number, tip: number, seed: number): void {
  const r = rng(seed);
  const [a, t] = [new THREE.Color(colour), new THREE.Color(tip)];
  const grow = (p: THREE.Vector3, d: THREE.Vector3, len: number, rad: number, left: number): void => {
    const q = p.clone().addScaledVector(d, len);
    const g = new THREE.CylinderGeometry(rad * (left ? 0.75 : 0.35), rad, len, 5, 1, !!left);
    g.translate(0, len / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)).translate(p.x, p.y, p.z);
    const [lo, hi] = [1 - (left + 1) / 3, 1 - left / 3];
    b.add(g, 0xffffff, 'keep', (v, c) => {
      const s = v.clone().sub(p).dot(d) / len;
      c.copy(a).lerp(t, Math.pow(Math.max(0, lo + (hi - lo) * s), 2.2)).multiplyScalar(0.8 + 0.3 * s);
    });
    if (!left) return;
    const n = 2 + (r() < 0.5 ? 1 : 0);
    const spin = r() * TAU;
    for (let i = 0; i < n; i++) {
      const u = spin + (i / n) * TAU;
      const e = d.clone().add(new THREE.Vector3(Math.cos(u) * 0.75, 0.25 + 0.25 * r(), Math.sin(u) * 0.75)).normalize();
      grow(q, e, len * (0.72 + 0.25 * r()), rad * 0.72, left - 1);
    }
  };
  for (let i = 0; i < 3; i++) {
    const u = (i / 3) * TAU + r();
    grow(new THREE.Vector3(x, y - 0.02, z), new THREE.Vector3(Math.cos(u) * 0.6, 1, Math.sin(u) * 0.6).normalize(), size * 0.36, size * 0.055, 2);
  }
}

/** Brain coral: a ball with winding grooves. */
export function brain(b: Batch, x: number, y: number, z: number, r: number, ridge: number, groove: number): void {
  const g = new THREE.SphereGeometry(r, 26, 14, 0, TAU, 0, Math.PI * 0.55);
  g.scale(1, 0.78, 1).translate(x, y, z);
  const [hi, lo] = [new THREE.Color(ridge), new THREE.Color(groove)];
  b.add(g, 0xffffff, 'keep', (q, c) => {
    const w = Math.sin((n3(q.x, q.y, q.z, 5.5 / Math.max(0.2, r * 2)) * 15 + (q.x + q.z) * 2) * 2.1);
    c.copy(lo).lerp(hi, smooth(-0.4, 0.5, w));
  });
}

/** Table coral: a flat plate on a short foot, knobbly on top. */
export function table(b: Batch, x: number, y: number, z: number, r: number, colour: number, edge: number, tilt = 0.12): void {
  const g = new THREE.CylinderGeometry(r, r * 0.3, r * 0.26, 22, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) {
    const k = Math.hypot(p.getX(i), p.getZ(i)) > r * 0.6 ? 0.84 + 0.3 * noise(p.getX(i) * 6 + x * 3, p.getZ(i) * 6, 2) : 1;
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  g.computeVertexNormals();
  g.rotateZ(tilt).translate(x, y + r * 0.2, z);
  const [a, e] = [new THREE.Color(colour), new THREE.Color(edge)];
  b.add(g, 0xffffff, 'keep', (q, c) => {
    const s = Math.hypot(q.x - x, q.z - z) / r;
    c.copy(a).lerp(e, smooth(0.78, 1, s)).multiplyScalar(0.72 + 0.55 * noise(q.x * 14, q.z * 14, 2));
  });
}

/** Leafy coral: wavy plates one above the other. */
export function leafy(b: Batch, x: number, y: number, z: number, r: number, colour: number, edge: number, seed: number): void {
  const q = rng(seed);
  const [a, e] = [new THREE.Color(colour), new THREE.Color(edge)];
  for (let k = 0; k < 4; k++) {
    const s = r * (1 - k * 0.2);
    const g = new THREE.RingGeometry(s * 0.08, s, 20, 3);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const ph = q() * 6;
    for (let i = 0; i < p.count; i++) {
      const d = Math.hypot(p.getX(i), p.getZ(i)) / s;
      const u = Math.atan2(p.getZ(i), p.getX(i));
      p.setY(i, d * d * s * 0.42 + Math.sin(u * 5 + ph) * d * d * s * 0.1);
    }
    g.computeVertexNormals();
    g.rotateY(q() * 6).translate(x + (q() - 0.5) * r * 0.3, y + k * r * 0.17, z + (q() - 0.5) * r * 0.3);
    b.add(g, 0xffffff, 'keep', (v, c) => {
      const d = Math.hypot(v.x - x, v.z - z) / s;
      c.copy(a).lerp(e, smooth(0.65, 1.05, d));
    });
  }
}

/** Tube sponges: open pipes in a bunch. */
export function tubes(b: Batch, x: number, y: number, z: number, h: number, colour: number, seed: number): void {
  const r = rng(seed);
  const n = 4 + Math.floor(r() * 3);
  const col = new THREE.Color(colour);
  for (let i = 0; i < n; i++) {
    const u = (i / n) * TAU + r();
    const len = h * (0.55 + 0.45 * r());
    const rad = h * 0.1;
    const g = new THREE.LatheGeometry([new THREE.Vector2(rad * 0.75, 0), new THREE.Vector2(rad, len * 0.7), new THREE.Vector2(rad * 1.12, len), new THREE.Vector2(rad * 0.7, len * 0.98), new THREE.Vector2(rad * 0.5, len * 0.75)], 8);
    g.rotateX(0.24 * Math.sin(u)).rotateZ(-0.24 * Math.cos(u)).translate(x + Math.cos(u) * h * 0.17, y - 0.03, z + Math.sin(u) * h * 0.17);
    b.add(g, 0xffffff, 'keep', (v, c) => c.copy(col).multiplyScalar(0.55 + 0.6 * smooth(y, y + len, v.y)));
  }
}

/** A sea fan: a flat net of fine branches, standing across the current. */
export function fan(b: Batch, x: number, y: number, z: number, h: number, colour: number, yaw: number, seed: number): void {
  const r = rng(seed);
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
  const grow = (px: number, py: number, a: number, len: number, rad: number, left: number): void => {
    const [qx, qy] = [px + Math.sin(a) * len, py + Math.cos(a) * len];
    const g = new THREE.CylinderGeometry(rad * 0.7, rad, len, 3, 1, true).translate(0, len / 2, 0).rotateZ(-a).translate(px, py, 0).applyMatrix4(m);
    b.add(g, colour, 'keep');
    if (!left) return;
    for (const s of [-1, 1]) grow(qx, qy, a * 0.8 + s * (0.3 + 0.18 * r()), len * (0.72 + 0.16 * r()), rad * 0.72, left - 1);
  };
  grow(0, 0, 0, h * 0.24, h * 0.022, 5);
}

/** Sand: a gently rippled sheet, pale, darker in the hollows. `cut` closes its edge behind the glass at x0 ('w') or z0 ('n'), so that the layer is seen from the side there. */
export function sand(b: Batch, x0: number, x1: number, z0: number, z1: number, y: number, step: number, tint = 0xe2d3b0, bumps = 0.05, cut = '', deep = 0.4): void {
  const [nx, nz] = [Math.max(2, Math.round((x1 - x0) / step)), Math.max(2, Math.round((z1 - z0) / step))];
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, y + bumps * (Math.sin(p.getZ(i) * 5 + noise(p.getX(i), p.getZ(i)) * 6) * 0.35 + (noise(p.getX(i) * 0.8, p.getZ(i) * 0.8, 3) - 0.5) * 2));
  g.computeVertexNormals();
  const c0 = new THREE.Color(tint);
  b.add(g, 0xffffff, 'keep', (q, c) => c.copy(c0).multiplyScalar(0.72 + 0.4 * noise(q.x * 3, q.z * 3, 3)));
  for (const side of cut) {
    const n = side === 'w' ? nz : nx;
    const face = new THREE.PlaneGeometry(1, 1, n, 1);
    const [q, m] = [face.attributes.position, face.attributes.normal];
    for (let i = 0; i <= n; i++) {
      // seen from outside the glass the edge runs the other way for the north side than for the west
      const from = side === 'w' ? i * (nx + 1) : nx - i;
      for (const [j, y1] of [[i, p.getY(from)], [i + n + 1, y - deep]]) {
        q.setXYZ(j, p.getX(from) + (side === 'w' ? 0.004 : 0), y1, p.getZ(from) + (side === 'n' ? 0.004 : 0));
        m.setXYZ(j, side === 'w' ? -0.8 : 0, 0.6, side === 'n' ? -0.8 : 0);
      }
    }
    b.add(face, 0xffffff, 'keep', (v, c) => c.copy(c0).multiplyScalar(0.34 + 0.2 * noise((v.x + v.z) * 5, v.y * 26, 3)));
  }
}

/** where each garden eel stands: x, z and how tall it is of the largest (0..1) */
export const eelSpots = ((): [number, number, number][] => {
  const r = rng(88);
  const out: [number, number, number][] = [];
  for (let k = 0; k < 4000 && out.length < 26; k++) {
    const [u, v] = [r() * 2 - 1, r() * 2 - 1];
    if (u * u + v * v > 1) continue;
    const [x, z] = [EELS.x + u * EELS.rx, EELS.z + v * EELS.rz];
    if (out.every((o) => Math.hypot(o[0] - x, o[1] - z) > 0.3)) out.push([x, z, 0.75 + 0.25 * r()]);
  }
  return out;
})();

/** The whole reef, in the reef's water: `b` is what gives it its shape, `fine` the smaller half, which low quality leaves out. */
export function reefScenery(b: Batch, fine: Batch, sandY: number): void {
  const r = rng(2024);
  for (const k of ROCKS) dome(b, k.x, sandY - 0.05, k.z, k.r, k.h + 0.05, { detail: k.r > 1 ? 16 : 11, rough: 0.16 });
  /** a point on a rock's skin: u goes round, d from the top (0) to the foot (1) */
  const on = (i: number, u: number, d: number): [number, number, number] => {
    const k = ROCKS[i];
    const e = Math.min(0.97, d);
    return [k.x + Math.cos(u) * k.r * e * 0.93, sandY + k.h * Math.sqrt(1 - e * e) * 0.93, k.z + Math.sin(u) * k.r * e * 0.93];
  };
  const kinds: ((b: Batch, p: [number, number, number], s: number, seed: number) => void)[] = [
    (b, p, s, seed) => staghorn(b, ...p, 0.2 * s + 0.07, 0x7a5a34, 0xf0e2c0, seed),
    (b, p, s, seed) => staghorn(b, ...p, 0.2 * s + 0.07, 0x3f57a8, 0xc6d8ff, seed),
    (b, p, s) => brain(b, ...p, 0.13 + 0.1 * s, 0xb59a48, 0x4c5a2a),
    (b, p, s) => brain(b, ...p, 0.12 + 0.09 * s, 0x7fae5a, 0x7a4a4e),
    (b, p, s) => table(b, ...p, 0.2 + 0.18 * s, 0x8a6a3c, 0xe9d6a4, (s - 0.5) * 0.3),
    (b, p, s, seed) => leafy(b, ...p, 0.2 + 0.14 * s, 0xa0522e, 0xffb070, seed),
    (b, p, s, seed) => leafy(b, ...p, 0.18 + 0.12 * s, 0x5a4a86, 0xc9b4f0, seed),
    (b, p, s, seed) => tubes(b, ...p, 0.18 + 0.08 * s, 0xd9a02a, seed),
    (b, p, s, seed) => tubes(b, ...p, 0.17 + 0.08 * s, 0x8a4aa8, seed),
  ];
  const spots: [number, number, number][] = [];
  let seed = 1;
  ROCKS.forEach((k, i) => {
    const many = Math.round(k.r * k.r * 11 + 3);
    for (let n = 0, tries = 0; n < many && tries < many * 30; tries++) {
      const p = on(i, r() * TAU, Math.sqrt(r()) * 0.95);
      if (p[0] > -50.45 || p[0] < -55.95) continue;
      // leave room for the anemone, for the moray's hole and its neck, and between the corals
      if (Math.hypot(p[0] - ANEMONE.x, p[2] - ANEMONE.z) < ANEMONE.r + 0.22) continue;
      if (Math.hypot(p[1] - MORAY.y, p[2] - MORAY.z) < 0.5 && p[0] < MORAY.x + 0.5) continue;
      if (spots.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 0.27)) continue;
      spots.push(p);
      kinds[Math.floor(r() * kinds.length)](n % 5 < 2 ? b : fine, p, r(), seed++);
      n++;
    }
  });
  // larger pieces that give the reef its outline
  fan(b, -51.0, sandY + 1.2, 65.5, 0.95, 0xd05a78, 1.35, 5);
  fan(b, -51.2, sandY + 0.85, 70.6, 0.85, 0xe0963a, 1.2, 8);
  fan(b, -51.4, sandY + 1.05, 60.9, 0.8, 0x9a4ab0, 1.0, 11);
  // the moray's hole: a dark mouth in the rock with a rim of stones
  const hole = new THREE.CircleGeometry(0.2, 14).rotateY(-Math.PI / 2).translate(MORAY.x + 0.06, MORAY.y, MORAY.z);
  b.add(hole, 0x070605, 'keep');
  for (let i = 0; i < 9; i++) {
    const u = (i / 9) * TAU;
    const s = 0.1 + 0.05 * r();
    const g = new THREE.IcosahedronGeometry(s, 2).translate(MORAY.x + 0.03 + 0.05 * r(), MORAY.y + Math.sin(u) * 0.25, MORAY.z + Math.cos(u) * 0.25);
    b.add(g, 0x6e5a42, 'keep', (q, c) => c.multiplyScalar(0.6 + 0.8 * n3(q.x, q.y, q.z, 9)));
  }
  // rubble, and the mouths of the eels' burrows
  for (let i = 0; i < 46; i++) {
    const [x, z] = [-56 + 5.6 * r(), 57.7 + 17.3 * r()];
    if (Math.hypot((x - EELS.x) / (EELS.rx + 0.2), (z - EELS.z) / (EELS.rz + 0.2)) < 1) continue;
    const s = 0.03 + 0.08 * r() * r();
    fine.add(new THREE.IcosahedronGeometry(s, 1).scale(1.3, 0.7, 1).translate(x, sandY + s * 0.3, z), r() < 0.3 ? 0xe9dfca : 0x93826a, 'keep');
  }
  for (const [x, z] of eelSpots) fine.add(new THREE.TorusGeometry(0.03, 0.014, 5, 9).rotateX(-Math.PI / 2).translate(x, sandY + 0.03, z), 0xcdbb95, 'keep');
}

/** A flat sheet inside a tank's wall, painted from rock below to open blue above, with holes left for windows. `at` maps (along, up) to a point. */
export function liner(b: Batch, rects: [number, number, number, number][], at: (u: number, y: number) => [number, number, number], normal: [number, number, number], low: number, high: number, y0: number, y1: number, step = 1): void {
  const [a, z] = [new THREE.Color(low), new THREE.Color(high)];
  for (const [u0, u1, v0, v1] of rects) {
    const [nu, nv] = [Math.max(1, Math.round((u1 - u0) / step)), Math.max(1, Math.round((v1 - v0) / step))];
    const g = new THREE.PlaneGeometry(1, 1, nu, nv);
    const p = g.attributes.position;
    const n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      p.setXYZ(i, ...at(u0 + (u1 - u0) * (p.getX(i) + 0.5), v0 + (v1 - v0) * (p.getY(i) + 0.5)));
      n.setXYZ(i, ...normal);
    }
    // whichever way the points ran, the sheet faces into the water
    const ix = g.index!;
    const [e, f, h] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, ix.getX(k)));
    if (f.sub(e).cross(h.sub(e)).dot(new THREE.Vector3(...normal)) < 0) for (let i = 0; i < ix.count; i += 3) {
      const s = ix.getX(i);
      ix.setX(i, ix.getX(i + 1));
      ix.setX(i + 1, s);
    }
    b.add(g, 0xffffff, 'keep', (q, c) => {
      c.copy(a).lerp(z, smooth(y0, y1, q.y + (noise(q.x + q.z, q.y, 2) - 0.5) * 1.6));
      c.multiplyScalar(0.75 + 0.5 * noise((q.x + q.z) * 1.7, q.y * 1.7, 3));
    });
  }
}

/** Soft arms that wave in the water, instanced: the anemone, soft corals, seagrass. Each: x, y, z, length, lean and turn, thickness, colour. */
export interface Strand {
  at: [number, number, number];
  length: number;
  lean: number;
  yaw: number;
  thick: number;
  bright: number;
}

export function strands(name: string, water: Water, list: Strand[], o: { blade?: boolean; base: number; tip: number; knob?: number; sway?: number }): { mesh: THREE.InstancedMesh; swim: THREE.InstancedBufferAttribute } {
  const g = o.blade ? new THREE.CylinderGeometry(0.25, 0.75, 1, 4, 5, true).scale(1, 1, 0.14).translate(0, 0.5, 0) : new THREE.CylinderGeometry(0.62, 1, 1, 5, 4).translate(0, 0.5, 0);
  if (!o.blade) {
    // a rounded tip
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.99) p.setXYZ(i, p.getX(i) * 0.7, 1, p.getZ(i) * 0.7);
    g.computeVertexNormals();
  }
  const [a, z] = [new THREE.Color(o.base), new THREE.Color(o.tip)];
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    _c.copy(a).lerp(z, smooth(o.knob ?? 0, 1, p.getY(i)));
    col.set([_c.r, _c.g, _c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const swim = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 4), 4);
  swim.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aSwim', swim);
  const mesh = new THREE.InstancedMesh(g, waterMaterial(water, { colours: true, swim: 'rooted', size: [1, 0, 1], gloss: 0.15, side: o.blade ? THREE.DoubleSide : THREE.FrontSide }), list.length);
  mesh.name = `aqua-${name}`;
  mesh.frustumCulled = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  list.forEach((s, i) => {
    q.setFromEuler(new THREE.Euler(s.lean, s.yaw, 0, 'YXZ'));
    m.compose(new THREE.Vector3(...s.at), q, new THREE.Vector3(s.thick, s.length, s.thick));
    mesh.setMatrixAt(i, m);
    // the sway is worked in the strand's own space, where a metre sideways is one thickness
    swim.setXYZW(i, i * 1.7, ((o.sway ?? 0.16) * s.length) / s.thick, 0, s.bright);
  });
  return { mesh, swim };
}

/** The anemone's arms, on their low rock, and the soft corals round the reef. */
export function anemoneStrands(): Strand[] {
  const r = rng(6);
  const out: Strand[] = [];
  for (let i = 0; i < 150; i++) {
    const d = Math.sqrt((i + 0.5) / 150);
    const u = i * 2.39996;
    out.push({ at: [ANEMONE.x + Math.cos(u) * d * ANEMONE.r * 0.72, ANEMONE.y - 0.1 * d * d, ANEMONE.z + Math.sin(u) * d * ANEMONE.r * 0.72], length: 0.13 + 0.06 * r(), lean: d * 1.05 + (r() - 0.5) * 0.3, yaw: Math.PI / 2 - u, thick: 0.0125, bright: 0.85 + 0.3 * r() });
  }
  return out;
}

export function grassStrands(x0: number, x1: number, z0: number, z1: number, y: number, count: number, tall: [number, number], seed: number, thick = 0.012): Strand[] {
  const r = rng(seed);
  return Array.from({ length: count }, () => ({ at: [x0 + (x1 - x0) * r(), y, z0 + (z1 - z0) * r()] as [number, number, number], length: tall[0] + (tall[1] - tall[0]) * r(), lean: (r() - 0.5) * 0.35, yaw: r() * TAU, thick: thick * (0.7 + 0.6 * r()), bright: 0.7 + 0.5 * r() }));
}

export type { Shade };
