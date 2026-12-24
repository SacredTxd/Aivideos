// The cast. Sizes follow the skeletons (see SCIENCE-CHECK.md): the colours are a painter's choice, since nobody knows them.
import * as THREE from 'three';
import { rng, smooth, TAU } from '../../core/math';
import { makeNoise } from '../../world/campus/base/kit';
import { dyed, fuse, horn, model, pair, tube, type BeastModel, type BeastSpec, type Ring } from './beast';

type Paint = BeastSpec['paint'];
const noise = makeNoise(41);
const C = (hex: number): THREE.Color => new THREE.Color(hex);

/** a coat: dark above, pale below, and a pattern laid over the back and the sides */
function coat(o: { back: number; side: number; belly: number; mark?: number; bands?: number; strength?: number; low?: number; high?: number }): Paint {
  const [back, side, belly, mark] = [C(o.back), C(o.side), C(o.belly), C(o.mark ?? o.back)];
  return (p, n, c) => {
    const wave = noise(p.z * 0.9 + 9, p.y * 0.9 + Math.abs(p.x) * 0.5, 3);
    c.copy(side).lerp(back, smooth(0.0, 0.85, n.y + (wave - 0.5) * 0.7)).lerp(belly, smooth(0.15, 0.85, -n.y + (wave - 0.5) * 0.3));
    if (o.bands) {
      const b = Math.sin(p.z * o.bands + (wave - 0.5) * 5 + Math.abs(p.x) * 1.5);
      const on = smooth(o.low ?? -9, (o.low ?? -9) + 0.6, p.y) * smooth(-0.55, 0.1, n.y);
      c.lerp(mark, smooth(0.15, 0.7, b) * on * (o.strength ?? 0.6));
    }
  };
}
/** an eye: a dark ball in a lid, with a bright iris */
function eye(x: number, y: number, z: number, r: number, iris: number, round = true, out = 0.35): THREE.BufferGeometry {
  const ball = dyed(new THREE.SphereGeometry(r, 12, 9), (p, _n, c) => {
    const a = Math.hypot(p.y, round ? p.z : p.z * 2.4) / r;
    const face = p.x > 0;
    c.set(face && a < 0.36 ? 0x050403 : face && a < 0.86 ? iris : 0x15100c);
  });
  return pair(ball.rotateY(-0.18).translate(x + r * out, y, z));
}
const spike = (r: number, h: number, colour: number, n = 6): THREE.BufferGeometry => dyed(new THREE.ConeGeometry(r, h, n), colour);

/** a row of teeth along the edge of a jaw, on both sides */
function teeth(from: number[], to: number[], n: number, size: number, up: 1 | -1, bow: number, seed: number): THREE.BufferGeometry {
  const r = rng(seed);
  const list: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const h = size * (0.65 + 0.5 * Math.sin(u * Math.PI)) * (0.75 + r() * 0.45);
    const g = spike(size * 0.2, h, 0xe4d9bd, 5).rotateX(up === 1 ? -0.16 : Math.PI + 0.16);
    g.translate(from[0] + (to[0] - from[0]) * u + Math.sin(u * Math.PI) * bow, from[1] + (to[1] - from[1]) * u + up * h * 0.42, from[2] + (to[2] - from[2]) * u);
    list.push(g);
  }
  return pair(fuse(list));
}

export function tyrannosaurus(fine = 1): BeastModel {
  const paint = coat({ back: 0x3a2c1e, side: 0x6b5236, belly: 0xb9a27c, mark: 0x241a12, bands: 2.1, low: 2.2, strength: 0.62 });
  const body: Ring[] = [[-6.7, 3.35, 0.03, 0.04], [-5.6, 3.3, 0.12, 0.15], [-4.2, 3.28, 0.26, 0.34], [-2.8, 3.3, 0.42, 0.56], [-1.5, 3.36, 0.58, 0.8], [-0.4, 3.42, 0.7, 1.0], [0.7, 3.36, 0.8, 1.1], [1.7, 3.42, 0.76, 1.06], [2.5, 3.78, 0.58, 0.8], [3.05, 4.25, 0.45, 0.6], [3.45, 4.72, 0.42, 0.52], [3.85, 4.95, 0.36, 0.42]];
  const skull = dyed(tube([[0, 5.0, 3.5, 0.36, 0.42], [0, 5.12, 3.9, 0.52, 0.56], [0, 5.13, 4.3, 0.44, 0.55], [0, 5.05, 4.8, 0.27, 0.45], [0, 4.98, 5.3, 0.24, 0.38], [0, 4.9, 5.68, 0.18, 0.28], [0, 4.84, 5.86, 0.05, 0.1]], 34, 24, { square: 2.7 }), paint);
  const lower = dyed(tube([[0, 4.6, 3.7, 0.32, 0.24], [0, 4.46, 4.2, 0.34, 0.24], [0, 4.4, 4.85, 0.21, 0.18], [0, 4.42, 5.35, 0.18, 0.14], [0, 4.5, 5.66, 0.1, 0.08]], 24, 18, { square: 2.6 }), paint);
  const gum = dyed(new THREE.BoxGeometry(0.34, 0.05, 1.3).translate(0, 4.63, 4.75), 0x5a1f1c);
  const roof = dyed(new THREE.BoxGeometry(0.36, 0.05, 1.3).translate(0, 4.66, 4.8), 0x47181a);
  const brow = pair(dyed(tube([[0.42, 5.44, 3.98, 0.08, 0.07], [0.42, 5.56, 4.18, 0.1, 0.11], [0.3, 5.46, 4.55, 0.06, 0.06]], 8, 8), 0x4a3826));
  const nose = pair(dyed(new THREE.SphereGeometry(0.055, 8, 6).scale(0.6, 0.7, 1.2).translate(0.15, 5.06, 5.62), 0x120d0a));
  const arm = pair(fuse([dyed(tube([[0.5, 3.35, 2.15, 0.2, 0.22], [0.68, 3.05, 2.2, 0.12, 0.12], [0.7, 2.86, 2.05, 0.08, 0.08], [0.66, 2.82, 2.42, 0.06, 0.06], [0.64, 2.8, 2.5, 0.05, 0.05]], 14, 9), paint), ...[-0.04, 0.05].map((x) => dyed(horn([0.64 + x, 2.8, 2.48], [0.64 + x * 1.4, 2.79, 2.6], [0.64 + x * 1.6, 2.68, 2.68], 0.032, 6), 0x2a241d))]));
  return model(
    {
      body,
      joints: [-6.7, -4.9, -3.3, -1.7, -0.1, 1.5, 2.6, 3.2, 3.7],
      jaw: [4.78, 3.85],
      legs: [{ at: [[0.52, 3.2, 0.0], [0.62, 2.2, 0.72], [0.6, 1.02, -0.16], [0.6, 0.14, 0.26]], r: [0.6, 0.4, 0.17, 0.16], bend: 1, toes: { n: 3, long: 0.62, r: 0.13, spread: 0.55 }, phase: 0, on: 4 }],
      stride: 3.7,
      duty: 0.6,
      lift: 0.42,
      extras: [
        { geo: fuse([skull, brow, nose, roof, eye(0.415, 5.32, 4.24, 0.095, 0xd89a22, false), teeth([0.285, 4.72, 4.25], [0.13, 4.69, 5.7], 13, 0.2, -1, 0.02, 3)]), bone: -1 },
        { geo: fuse([lower, gum, teeth([0.24, 4.57, 4.3], [0.09, 4.52, 5.5], 11, 0.15, 1, 0.015, 4)]), bone: 'jaw' },
        { geo: arm, bone: 5 },
      ],
      paint,
      grain: 7,
      wrinkle: 0.7,
    },
    fine,
  );
}

export function triceratops(fine = 1): BeastModel {
  const paint = coat({ back: 0x4b4436, side: 0x7d6d52, belly: 0xb7a583, mark: 0x3a3126, bands: 1.6, low: 1.5, strength: 0.4 });
  const body: Ring[] = [[-4.0, 1.0, 0.03, 0.04], [-3.3, 1.22, 0.13, 0.17], [-2.5, 1.58, 0.3, 0.38], [-1.6, 1.88, 0.6, 0.72], [-0.6, 2.02, 0.88, 1.0], [0.4, 1.98, 0.98, 1.08], [1.3, 1.9, 0.9, 1.0], [2.0, 1.86, 0.68, 0.8], [2.55, 1.86, 0.5, 0.6], [2.95, 1.86, 0.42, 0.5]];
  const face = dyed(
    tube([[0, 1.9, 2.75, 0.48, 0.5], [0, 1.86, 3.15, 0.5, 0.5], [0, 1.72, 3.6, 0.36, 0.44], [0, 1.56, 4.0, 0.22, 0.34], [0, 1.4, 4.35, 0.12, 0.24], [0, 1.22, 4.55, 0.03, 0.08]], 30, 20, { square: 2.3 }),
    (p, n, c) => {
      paint(p, n, c);
      if (p.z > 4.12) c.lerp(C(0x4a4034), smooth(4.12, 4.25, p.z));
    },
  );
  const lower = dyed(tube([[0, 1.42, 3.0, 0.3, 0.18], [0, 1.32, 3.5, 0.26, 0.17], [0, 1.18, 4.0, 0.16, 0.12], [0, 1.08, 4.3, 0.05, 0.05]], 16, 12), paint);
  // the frill: a dish of solid bone, with a scalloped edge
  const frill = ((): THREE.BufferGeometry => {
    const [nu, nv] = [40, 12];
    const pos: number[] = [];
    const idx: number[] = [];
    const place = (u: number, v: number, thick: number): number[] => {
      const a = (u - 0.5) * 2.55;
      const edge = 1 + 0.035 * Math.abs(Math.sin(u * Math.PI * 11)) * smooth(0.8, 1, v);
      const r = (0.34 + 1.22 * v) * edge;
      const cup = 0.42 * v * v - 0.1 * Math.cos(a * 2) * v;
      return [Math.sin(a) * r * 1.02, 2.05 + Math.cos(a) * r * 0.8 + thick * 0.4, 2.86 - v * (0.5 + 0.85 * Math.max(0, Math.cos(a))) + cup * Math.abs(Math.sin(a)) * 0.6 + thick];
    };
    for (const s of [0.05, -0.05]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...place(i / nu, j / nv, s * (1 - 0.35 * (j / nv))));
    const w = nu + 1;
    const half = w * (nv + 1);
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const k = j * w + i;
        idx.push(k, k + 1, k + w, k + 1, k + w + 1, k + w);
        idx.push(half + k, half + k + w, half + k + 1, half + k + 1, half + k + w, half + k + w + 1);
      }
    for (let i = 0; i < nu; i++) {
      const k = nv * w + i;
      idx.push(k, k + 1, half + k, k + 1, half + k + 1, half + k);
    }
    for (let j = 0; j < nv; j++)
      for (const [i, f] of [[0, true], [nu, false]] as const) {
        const k = j * w + i;
        idx.push(...(f ? [k, k + w, half + k, k + w, half + k + w, half + k] : [k, half + k, k + w, k + w, half + k, half + k + w]));
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return dyed(g, (p, _n, c) => {
      const d = Math.hypot(p.x, p.y - 2.05);
      const w2 = noise(p.x * 1.6 + 5, p.y * 1.6, 3);
      c.set(0x7a5a3c).lerp(C(0x9c4a2a), smooth(0.7, 1.2, d + (w2 - 0.5) * 0.5) * 0.75);
      // two dark rings like eyes, and a pale rim
      const e = Math.hypot(Math.abs(p.x) - 0.72, p.y - 2.62);
      c.lerp(C(0x2b1c14), smooth(0.34, 0.26, e) * smooth(0.12, 0.2, e) * 0.8);
      c.lerp(C(0xc8b48c), smooth(1.32, 1.5, d) * 0.8);
    });
  })();
  const bone = (p: THREE.Vector3, _n: THREE.Vector3, c: THREE.Color): void => void c.set(0xcdbd98).lerp(C(0x4c4032), smooth(3.55, 4.25, p.z) * 0.55 + 0.1 * noise(p.z * 9, p.y * 9, 2));
  const horns = pair(dyed(horn([0.27, 2.24, 3.12], [0.42, 2.62, 3.62], [0.5, 2.98, 4.32], 0.135, 10), bone));
  const nosehorn = dyed(horn([0, 1.86, 3.88], [0, 2.06, 4.02], [0, 2.26, 4.2], 0.11, 9), 0xb8a681);
  const cheek = pair(dyed(horn([0.44, 1.72, 2.95], [0.6, 1.6, 2.93], [0.74, 1.5, 2.86], 0.1, 7), paint));
  return model(
    {
      body,
      joints: [-4.0, -2.9, -1.9, -0.8, 0.9, 2.1, 2.7],
      jaw: [1.55, 2.95],
      legs: [
        { at: [[0.62, 1.86, -0.95], [0.78, 1.22, -0.52], [0.74, 0.46, -1.02], [0.74, 0.14, -0.86]], r: [0.52, 0.34, 0.2, 0.22], bend: 1, toes: { n: 4, long: 0.3, r: 0.1, spread: 0.6, claw: 0.25 }, phase: 0, on: 3 },
        { at: [[0.66, 1.62, 1.72], [0.86, 1.0, 1.42], [0.78, 0.42, 1.7], [0.78, 0.12, 1.78]], r: [0.4, 0.27, 0.18, 0.19], bend: -1, toes: { n: 4, long: 0.24, r: 0.09, spread: 0.65, claw: 0.25 }, phase: 0.28, on: 4 },
      ],
      stride: 1.9,
      duty: 0.68,
      lift: 0.16,
      extras: [
        { geo: fuse([face, frill, horns, nosehorn, cheek, eye(0.42, 1.98, 3.24, 0.062, 0xa8702a), pair(dyed(new THREE.SphereGeometry(0.07, 8, 6).scale(0.5, 0.8, 1.2).translate(0.16, 1.6, 4.05), 0x17110d))]), bone: -1 },
        { geo: lower, bone: 'jaw' },
      ],
      paint,
      grain: 6,
      wrinkle: 0.85,
    },
    fine,
  );
}

export function edmontosaurus(fine = 1): BeastModel {
  const paint = coat({ back: 0x2f3a2c, side: 0x6f7650, belly: 0xc2b98f, mark: 0x26301f, bands: 1.7, low: 1.9, strength: 0.6 });
  const body: Ring[] = [[-6.2, 2.0, 0.03, 0.07], [-5.1, 2.12, 0.1, 0.26], [-3.8, 2.3, 0.2, 0.46], [-2.5, 2.5, 0.36, 0.66], [-1.3, 2.62, 0.56, 0.86], [-0.2, 2.6, 0.72, 1.02], [0.9, 2.46, 0.78, 1.06], [1.9, 2.32, 0.64, 0.86], [2.7, 2.42, 0.42, 0.56], [3.3, 2.76, 0.29, 0.38], [3.85, 3.2, 0.24, 0.3], [4.25, 3.42, 0.22, 0.26]];
  const skull = dyed(
    tube([[0, 3.48, 4.0, 0.22, 0.27], [0, 3.5, 4.3, 0.25, 0.33], [0, 3.42, 4.65, 0.2, 0.27], [0, 3.28, 5.0, 0.15, 0.17], [0, 3.18, 5.3, 0.2, 0.11], [0, 3.1, 5.52, 0.2, 0.07], [0, 3.05, 5.62, 0.1, 0.03]], 28, 18, { square: 2.3 }),
    (p, n, c) => {
      paint(p, n, c);
      c.lerp(C(0x8a7a4e), smooth(4.9, 5.4, p.z) * 0.7);
    },
  );
  const lower = dyed(tube([[0, 3.22, 4.2, 0.16, 0.12], [0, 3.14, 4.7, 0.13, 0.1], [0, 3.05, 5.15, 0.12, 0.06], [0, 3.0, 5.48, 0.14, 0.035]], 14, 12), paint);
  // a low ridge of skin along the back
  const ridge: THREE.BufferGeometry[] = [];
  for (let z = -5.6; z < 3.3; z += 0.19) {
    let i = 0;
    while (i < body.length - 2 && body[i + 1][0] < z) i++;
    const f = (z - body[i][0]) / (body[i + 1][0] - body[i][0]);
    const y = body[i][1] + (body[i + 1][1] - body[i][1]) * f + (body[i][3] + (body[i + 1][3] - body[i][3]) * f);
    ridge.push(dyed(new THREE.ConeGeometry(0.1, 0.17, 5).scale(0.35, 1, 1).translate(0, y + 0.03, z), 0x232b1c));
  }
  const spans = [-6.2, -4.6, -3.1, -1.6, -0.1, 1.5, 2.6, 3.3, 4.05];
  const crest = spans.map((from, i) => ({ geo: ridge.filter((g) => { g.computeBoundingBox(); const z = g.boundingBox!.getCenter(new THREE.Vector3()).z; return z >= from && z < (spans[i + 1] ?? 99); }), bone: i })).filter((x) => x.geo.length);
  return model(
    {
      body,
      joints: spans,
      jaw: [3.3, 4.25],
      legs: [
        { at: [[0.46, 2.45, -0.25], [0.6, 1.62, 0.32], [0.56, 0.72, -0.36], [0.56, 0.13, -0.02]], r: [0.52, 0.32, 0.14, 0.15], bend: 1, toes: { n: 3, long: 0.4, r: 0.12, spread: 0.5, claw: 0.2 }, phase: 0, on: 4 },
        { at: [[0.48, 2.02, 1.95], [0.58, 1.38, 1.66], [0.5, 0.62, 1.98], [0.5, 0.1, 2.02]], r: [0.25, 0.15, 0.09, 0.09], bend: -1, toes: { n: 2, long: 0.17, r: 0.07, spread: 0.3, claw: 0.2 }, phase: 0.3, on: 5 },
      ],
      stride: 2.6,
      duty: 0.64,
      lift: 0.26,
      extras: [{ geo: fuse([skull, eye(0.2, 3.58, 4.42, 0.05, 0x8a5a20), pair(dyed(new THREE.SphereGeometry(0.05, 8, 6).scale(0.4, 0.6, 1.8).translate(0.13, 3.27, 5.1), 0x191510))]), bone: -1 }, { geo: lower, bone: 'jaw' }, ...crest.map((x) => ({ geo: fuse(x.geo), bone: x.bone }))],
      paint,
      grain: 8,
      wrinkle: 0.55,
    },
    fine,
  );
}

export function ankylosaurus(fine = 1): BeastModel {
  const paint = coat({ back: 0x3f3a2f, side: 0x66583f, belly: 0x9b8a66 });
  const body: Ring[] = [[-4.3, 0.98, 0.1, 0.08], [-3.4, 1.0, 0.14, 0.12], [-2.4, 1.1, 0.3, 0.26], [-1.4, 1.26, 0.8, 0.52], [-0.3, 1.34, 1.16, 0.7], [0.8, 1.3, 1.18, 0.7], [1.6, 1.24, 0.86, 0.56], [2.1, 1.24, 0.5, 0.38], [2.45, 1.26, 0.4, 0.32]];
  const head = dyed(tube([[0, 1.3, 2.3, 0.4, 0.3], [0, 1.3, 2.65, 0.42, 0.3], [0, 1.2, 3.0, 0.32, 0.24], [0, 1.08, 3.25, 0.18, 0.14], [0, 1.02, 3.34, 0.05, 0.05]], 18, 16, { square: 3 }), paint);
  const club = dyed(new THREE.SphereGeometry(0.34, 14, 10).scale(1.15, 0.62, 0.95).translate(0, 0.98, -4.55), 0x4c4334);
  const r = rng(9);
  const plates: { geo: THREE.BufferGeometry; bone: number }[] = [];
  const joints = [-4.3, -3.2, -2.2, -1.1, 0.6, 1.8, 2.35];
  const byBone: THREE.BufferGeometry[][] = joints.map(() => []);
  for (let z = -3.3; z < 2.2; z += 0.34)
    for (let k = -3; k <= 3; k++) {
      let i = 0;
      while (i < body.length - 2 && body[i + 1][0] < z) i++;
      const f = (z - body[i][0]) / (body[i + 1][0] - body[i][0]);
      const [w, h, y] = [2, 3, 1].map((q) => body[i][q]! + (body[i + 1][q]! - body[i][q]!) * f);
      const a = (k / 3) * 1.45;
      const s = 0.055 + 0.085 * Math.min(1, w) * (0.8 + r() * 0.4);
      const g = dyed(new THREE.ConeGeometry(s, s * (Math.abs(k) === 3 ? 2.6 : 1.25), 6).rotateZ(-a), 0x8a7a58).translate(Math.sin(a) * w * 1.0, y + Math.cos(a) * h * 1.0, z + (k % 2) * 0.12);
      let b = 0;
      while (b < joints.length - 1 && z >= joints[b + 1]) b++;
      byBone[b].push(g);
    }
  byBone.forEach((g, bone) => g.length && plates.push({ geo: fuse(g), bone }));
  const cheeks = pair(fuse([dyed(horn([0.36, 1.45, 2.4], [0.5, 1.52, 2.3], [0.62, 1.56, 2.16], 0.1, 7), 0x8a7a58), dyed(horn([0.38, 1.14, 2.45], [0.52, 1.06, 2.38], [0.62, 1.0, 2.26], 0.09, 7), 0x8a7a58)]));
  return model(
    {
      body,
      joints,
      legs: [
        { at: [[0.78, 1.12, -0.8], [0.88, 0.78, -0.52], [0.84, 0.3, -0.84], [0.84, 0.1, -0.74]], r: [0.34, 0.24, 0.16, 0.17], bend: 1, toes: { n: 3, long: 0.2, r: 0.08, spread: 0.5, claw: 0.3 }, phase: 0, on: 3 },
        { at: [[0.78, 1.08, 1.2], [0.92, 0.66, 1.0], [0.84, 0.28, 1.2], [0.84, 0.09, 1.26]], r: [0.3, 0.2, 0.14, 0.15], bend: -1, toes: { n: 4, long: 0.18, r: 0.07, spread: 0.6, claw: 0.3 }, phase: 0.27, on: 4 },
      ],
      stride: 1.25,
      duty: 0.7,
      lift: 0.1,
      extras: [{ geo: fuse([head, cheeks, eye(0.33, 1.38, 2.78, 0.045, 0x7a5a28)]), bone: -1 }, { geo: club, bone: 0 }, ...plates],
      paint,
      grain: 8,
      wrinkle: 0.7,
    },
    fine,
  );
}

/** A small furry mammal of the kind that came through: the size of a rat, with a long nose. Made ten times life size and scaled down on the stage. */
export function mammal(fine = 0.8): BeastModel {
  const paint = coat({ back: 0x3d2c1e, side: 0x6a4d33, belly: 0xb89a78 });
  const body: Ring[] = [[-2.6, 0.42, 0.02, 0.02], [-2.0, 0.36, 0.035, 0.035], [-1.4, 0.4, 0.05, 0.05], [-0.95, 0.52, 0.08, 0.08], [-0.75, 0.6, 0.24, 0.26], [-0.35, 0.66, 0.36, 0.38], [0.1, 0.62, 0.34, 0.36], [0.45, 0.62, 0.27, 0.29], [0.7, 0.68, 0.22, 0.24]];
  const head = dyed(tube([[0, 0.7, 0.6, 0.22, 0.23], [0, 0.74, 0.85, 0.23, 0.23], [0, 0.68, 1.12, 0.14, 0.15], [0, 0.61, 1.35, 0.065, 0.07], [0, 0.59, 1.45, 0.03, 0.03]], 18, 14), paint);
  const ears = pair(dyed(new THREE.SphereGeometry(0.11, 10, 8).scale(0.9, 1, 0.3).rotateX(-0.3).translate(0.16, 0.95, 0.74), 0x7a5a48));
  const nose = dyed(new THREE.SphereGeometry(0.035, 8, 6).translate(0, 0.6, 1.47), 0x1c1210);
  const whiskers = pair(fuse([0.15, 0, -0.15].map((a) => dyed(new THREE.CylinderGeometry(0.003, 0.003, 0.34, 3).rotateZ(Math.PI / 2 + a).translate(0.2, 0.61 + a * 0.4, 1.3), 0xd8ccb8)))!);
  return model(
    {
      body,
      joints: [-2.6, -1.9, -1.2, -0.7, 0.05, 0.55],
      legs: [
        { at: [[0.17, 0.55, -0.55], [0.25, 0.36, -0.3], [0.22, 0.14, -0.62], [0.22, 0.035, -0.5]], r: [0.18, 0.09, 0.04, 0.04], bend: 1, toes: { n: 4, long: 0.16, r: 0.025, spread: 0.4 }, phase: 0, on: 3 },
        { at: [[0.16, 0.5, 0.42], [0.22, 0.28, 0.26], [0.19, 0.1, 0.42], [0.19, 0.03, 0.46]], r: [0.1, 0.06, 0.035, 0.035], bend: -1, toes: { n: 4, long: 0.11, r: 0.022, spread: 0.5 }, phase: 0.5, on: 4 },
      ],
      stride: 0.9,
      duty: 0.55,
      lift: 0.1,
      extras: [{ geo: fuse([head, ears, nose, whiskers, eye(0.15, 0.8, 0.98, 0.04, 0x120c08)]), bone: -1 }],
      paint,
      grain: 26,
      wrinkle: 0.9,
      rough: 0.95,
    },
    fine,
  );
}

export function crocodile(fine = 0.9): BeastModel {
  const paint = coat({ back: 0x2c2f22, side: 0x4e4f36, belly: 0xa89c70, mark: 0x1d2016, bands: 3.2, strength: 0.5 });
  const body: Ring[] = [[-2.3, 0.26, 0.03, 0.05], [-1.7, 0.28, 0.07, 0.14], [-1.0, 0.31, 0.15, 0.19], [-0.4, 0.33, 0.27, 0.22], [0.2, 0.33, 0.33, 0.24], [0.8, 0.33, 0.28, 0.22], [1.15, 0.34, 0.2, 0.18]];
  const head = dyed(tube([[0, 0.36, 1.05, 0.2, 0.15], [0, 0.37, 1.35, 0.21, 0.12], [0, 0.32, 1.65, 0.12, 0.08], [0, 0.29, 2.0, 0.1, 0.055], [0, 0.29, 2.15, 0.09, 0.05], [0, 0.28, 2.22, 0.03, 0.02]], 22, 14, { square: 2.8 }), paint);
  const lids = pair(dyed(new THREE.SphereGeometry(0.06, 10, 8).translate(0.1, 0.48, 1.38), paint));
  const lower = dyed(tube([[0, 0.25, 1.1, 0.17, 0.07], [0, 0.23, 1.5, 0.13, 0.045], [0, 0.225, 2.1, 0.07, 0.03]], 12, 10), 0x9a8f66);
  const ridge: THREE.BufferGeometry[] = [];
  for (let z = -2.1; z < 1.0; z += 0.13) for (const x of z < -1.1 ? [0] : [-0.09, 0.09]) ridge.push(dyed(new THREE.ConeGeometry(0.035, 0.07 + (z < -1.1 ? 0.05 : 0), 4).scale(0.5, 1, 1.4).translate(x, 0.5 + (z < -0.4 ? -0.1 * smooth(-0.4, -2, z) : 0.02), z), 0x23251a));
  return model(
    {
      body,
      joints: [-2.3, -1.6, -0.9, -0.2, 0.6, 1.05],
      legs: [
        { at: [[0.24, 0.32, -0.45], [0.46, 0.26, -0.3], [0.44, 0.1, -0.5], [0.44, 0.035, -0.4]], r: [0.1, 0.075, 0.05, 0.045], bend: 1, toes: { n: 4, long: 0.15, r: 0.025, spread: 0.6 }, phase: 0, on: 3 },
        { at: [[0.24, 0.3, 0.72], [0.42, 0.22, 0.6], [0.4, 0.08, 0.74], [0.4, 0.03, 0.78]], r: [0.08, 0.055, 0.04, 0.04], bend: -1, toes: { n: 4, long: 0.12, r: 0.022, spread: 0.7 }, phase: 0.5, on: 4 },
      ],
      stride: 0.8,
      duty: 0.7,
      lift: 0.06,
      extras: [{ geo: fuse([head, lids, lower, eye(0.12, 0.49, 1.41, 0.035, 0xb89a30, false)]), bone: -1 }, { geo: fuse(ridge), bone: 3 }],
      paint,
      grain: 16,
      wrinkle: 0.8,
    },
    fine,
  );
}

/** A red junglefowl cock: the wild bird that all chickens come from. Made ten times life size and scaled down on the stage. */
export function junglefowl(fine = 1): BeastModel {
  const paint: Paint = (p, n, c) => {
    // the breast and belly black with a green shine, the back and hackles copper and gold
    const w = noise(p.z * 3 + 2, p.y * 3 + p.x, 3);
    c.set(0x14181a).lerp(C(0x8c2f14), smooth(0.15, 0.6, n.y + (w - 0.5) * 0.4) * smooth(-2.6, -1.2, p.z) * smooth(2.6, 3.1, p.y));
    c.lerp(C(0xd2791c), smooth(3.7, 4.5, p.y + (w - 0.5) * 0.5));
    if (p.y < 1.75) c.set(0x6d7478);
  };
  const body: Ring[] = [[-1.7, 3.3, 0.12, 0.2], [-1.2, 3.2, 0.5, 0.55], [-0.5, 3.0, 0.8, 0.86], [0.3, 2.95, 0.86, 0.92], [0.95, 3.2, 0.66, 0.78], [1.35, 3.8, 0.42, 0.5], [1.55, 4.5, 0.3, 0.33], [1.68, 4.95, 0.26, 0.28]];
  const red = 0xc01c18;
  const head = dyed(new THREE.SphereGeometry(0.36, 18, 14).scale(0.78, 0.95, 1.1).translate(0, 5.25, 1.85), red);
  const beak = dyed(horn([0, 5.2, 2.15], [0, 5.18, 2.42], [0, 5.05, 2.66], 0.13, 9), 0x5a4a34);
  const under = dyed(horn([0, 5.1, 2.12], [0, 5.06, 2.32], [0, 5.02, 2.48], 0.08, 7), 0x5a4a34);
  // the comb, a saw of red skin, and the two lobes under the beak
  const comb = ((): THREE.BufferGeometry => {
    const s = new THREE.Shape();
    s.moveTo(-0.52, 0.0);
    const tips = [[-0.56, 0.24], [-0.3, 0.4], [-0.02, 0.46], [0.24, 0.4], [0.44, 0.24]];
    tips.forEach(([x, y], i) => {
      s.lineTo(x, y);
      s.lineTo(x + 0.15, i === 4 ? 0.02 : 0.17);
    });
    s.lineTo(0.3, -0.18);
    s.lineTo(-0.4, -0.22);
    return dyed(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.03, bevelSegments: 2 }).translate(0, 0, -0.025).rotateY(-Math.PI / 2).translate(0, 5.5, 1.86), red);
  })();
  comb.deleteAttribute('uv');
  const wattle = pair(dyed(new THREE.SphereGeometry(0.14, 10, 8).scale(0.4, 1.5, 0.8).translate(0.1, 4.82, 2.06), red));
  const ear = pair(dyed(new THREE.SphereGeometry(0.09, 8, 6).scale(0.4, 1.2, 0.8).translate(0.27, 5.1, 1.74), 0xf0e6da));
  const plume = (x0: number, y0: number, z0: number, long: number, rise: number, lean: number, w: number, hex: number): THREE.BufferGeometry => {
    const rows: number[][] = [];
    for (let i = 0; i <= 8; i++) {
      const u = i / 8;
      rows.push([x0 + lean * u * u, y0 + rise * Math.sin(u * 2.35) * 1.0 - u * u * u * rise * 0.9, z0 - long * u, Math.max(0.01, 0.028 + 0.02 * Math.sin(u * 3)), w * Math.sin(Math.min(1, u * 1.25 + 0.12) * Math.PI * 0.86 + 0.18)]);
    }
    return dyed(tube(rows, 16, 7), hex);
  };
  // the long, arched feathers of the tail, black with a green shine
  const tail = fuse([
    ...[-0.24, -0.12, 0, 0.12, 0.24].map((x, i) => plume(x, 3.4, -1.35, 2.7 - Math.abs(x) * 2, 1.9 - Math.abs(x), x * 2.4, 0.17, i % 2 ? 0x0f3a34 : 0x123028)),
    ...[-0.34, -0.2, 0.2, 0.34].map((x) => plume(x, 3.25, -1.3, 1.8, 1.1, x * 1.6, 0.15, 0x0c2222)),
  ]);
  const wing = pair(
    fuse([
      dyed(tube([[0.72, 3.35, 0.7, 0.05, 0.24], [0.88, 3.2, 0.2, 0.1, 0.48], [0.84, 3.05, -0.5, 0.09, 0.44], [0.62, 2.95, -1.2, 0.05, 0.2], [0.5, 2.95, -1.5, 0.02, 0.06]], 18, 12), (p, _n, c) => void c.set(p.z > -0.1 ? 0x7a2210 : p.y > 3.1 ? 0x12333a : 0xa65a1e)),
    ]),
  );
  // the hackles: narrow golden feathers down the neck
  const r = rng(17);
  const hackle: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 70; i++) {
    const a = r() * TAU;
    const u = r();
    const y = 4.95 - u * 1.25;
    const rr = 0.27 + u * 0.42;
    const z = 1.62 - u * 0.5;
    hackle.push(dyed(new THREE.ConeGeometry(0.075, 0.85, 4).scale(1, 1, 0.3).rotateX(Math.PI).rotateY(a).translate(Math.sin(a) * rr, y - 0.35, z + Math.cos(a) * rr * 0.95), [0xe0962a, 0xc9651a, 0xf0b440][i % 3]));
  }
  const spur = pair(dyed(horn([0.36, 0.85, -0.1], [0.36, 0.86, -0.28], [0.36, 0.95, -0.42], 0.05, 6), 0x54504a));
  void spur;
  return model(
    {
      body,
      joints: [-1.7, -1.0, -0.2, 0.8, 1.3, 1.6],
      jaw: [5.12, 1.9],
      legs: [{ at: [[0.38, 2.6, -0.1], [0.5, 1.9, 0.42], [0.42, 1.35, -0.2], [0.42, 0.1, 0.14]], r: [0.42, 0.26, 0.09, 0.08], bend: 1, toes: { n: 3, long: 0.62, r: 0.055, spread: 0.62 }, phase: 0, on: 2 }],
      stride: 2.6,
      duty: 0.58,
      lift: 0.55,
      extras: [
        { geo: fuse([head, beak, comb, ear, eye(0.21, 5.32, 2.0, 0.075, 0xd86a18)]), bone: -1 },
        { geo: fuse([under, wattle]), bone: 'jaw' },
        { geo: tail, bone: 0 },
        { geo: wing, bone: 2 },
        { geo: fuse(hackle), bone: 4 },
      ],
      paint,
      grain: 9,
      wrinkle: 0.5,
      rough: 0.6,
    },
    fine,
  );
}
/** A turtle: a shell on four short legs, 40 cm long. One still piece, since it hardly moves. */
export function turtle(): THREE.BufferGeometry {
  const shell = dyed(new THREE.SphereGeometry(0.2, 22, 14, 0, TAU, 0, Math.PI * 0.55).scale(0.86, 0.62, 1.1).translate(0, 0.07, 0), (p, _n, c) => {
    const a = Math.atan2(p.x, p.z);
    const d = Math.hypot(p.x, p.z);
    const line = Math.min(Math.abs(Math.sin(a * 4)) * d, Math.abs(Math.sin(d * 24)) * 0.05);
    c.set(0x4a4a2a).lerp(C(0x1f2014), smooth(0.02, 0.0, line));
  });
  const rim = dyed(new THREE.TorusGeometry(0.19, 0.022, 7, 26).rotateX(Math.PI / 2).scale(0.9, 0.8, 1.14).translate(0, 0.075, 0), 0x6b6238);
  const skinned = 0x5d5a34;
  const head = dyed(tube([[0, 0.08, 0.18, 0.035, 0.035], [0, 0.13, 0.28, 0.035, 0.035], [0, 0.16, 0.34, 0.045, 0.042], [0, 0.15, 0.41, 0.028, 0.026], [0, 0.145, 0.43, 0.008, 0.008]], 14, 10), skinned);
  const legs = pair(fuse([dyed(tube([[0.12, 0.07, 0.13, 0.035, 0.035], [0.2, 0.045, 0.18, 0.035, 0.03], [0.24, 0.02, 0.23, 0.035, 0.015]], 8, 8), skinned), dyed(tube([[0.12, 0.07, -0.13, 0.035, 0.035], [0.2, 0.04, -0.18, 0.035, 0.03], [0.23, 0.02, -0.24, 0.035, 0.015]], 8, 8), skinned)]));
  return fuse([shell, rim, head, legs, eye(0.032, 0.172, 0.36, 0.009, 0xc9a030)]);
}

/** A pterosaur in the air: a flying reptile, ten metres from wing tip to wing tip. The wings are beaten by the shader. */
export function pterosaur(): THREE.Mesh {
  const paint = coat({ back: 0x4a3a2c, side: 0x7a6248, belly: 0xc9b48e });
  const body = dyed(tube([[0, 0, -0.9, 0.05, 0.05], [0, 0, -0.4, 0.2, 0.18], [0, 0, 0.2, 0.26, 0.24], [0, 0.05, 0.6, 0.17, 0.17], [0, 0.2, 1.2, 0.09, 0.1], [0, 0.38, 1.9, 0.08, 0.09], [0, 0.48, 2.3, 0.13, 0.16], [0, 0.42, 2.8, 0.08, 0.11], [0, 0.28, 3.7, 0.02, 0.03]], 34, 10), paint);
  const crest = dyed(tube([[0, 0.6, 2.1, 0.02, 0.05], [0, 0.72, 2.35, 0.025, 0.14], [0, 0.6, 2.75, 0.015, 0.04]], 8, 6), 0xa8482a);
  const [nx, nz] = [22, 8];
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= nx; i++) {
    const u = i / nx;
    // the leading edge runs out to the wrist, then back along the great fourth finger
    const x = 0.18 + 4.8 * u;
    const lead = u < 0.32 ? 0.35 + u * 1.7 : 0.894 - (u - 0.32) ** 1.35 * 1.75;
    const trail = -0.75 * (1 - u) ** 0.6 + (lead - 0.02) * u ** 1.5;
    for (let j = 0; j <= nz; j++) {
      const v = j / nz;
      pos.push(x, 0.06 + 0.14 * Math.sin(v * Math.PI) * (1 - u), lead + (trail - lead) * v);
    }
  }
  const n = nz + 1;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) idx.push(i * n + j, i * n + j + 1, (i + 1) * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j);
  const sail = new THREE.BufferGeometry();
  sail.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  sail.setIndex(idx);
  sail.computeVertexNormals();
  const wings = pair(dyed(sail, (p, _n, c) => void c.set(0x8a6a4a).lerp(C(0x3e2c20), 0.35 + 0.4 * noise(p.x * 2, p.z * 5, 2))));
  const geo = fuse([body, crest, wings]);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
  const beat = { value: 0 };
  mat.onBeforeCompile = (s) => {
    s.uniforms.beat = beat;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float beat;').replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      { float o = max(0.0, abs(position.x) - 0.2); float a = beat * (0.22 + 0.05 * o); transformed.y += sin(a) * o; transformed.x = sign(position.x) * (min(abs(position.x), 0.2) + cos(a) * o); }`,
    );
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.userData.beat = beat;
  return mesh;
}
