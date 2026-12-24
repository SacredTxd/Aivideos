// Bodies out of soft forms. A body is written down as a list of balls and tapering limbs that melt into one another; the
// surface round all of them is found on a grid and drawn as one skin (the method is called surface nets). Each form belongs
// to a bone, so the skin can be moved by a skeleton afterwards. Runs once, when a film is opened.
import * as THREE from 'three';

export type P3 = [number, number, number];
export interface Form {
  /** a limb from a to b, or a ball at a when b is left out */
  a: P3;
  b?: P3;
  /** half thickness at a and at b */
  r: number;
  r2?: number;
  /** a ball that is not round: its half sizes, instead of r; `turn` tips it about x, y and z */
  size?: P3;
  turn?: P3;
  /** how softly it melts into what is there already, in metres */
  soft?: number;
  /** takes away instead of adding: an eye socket, a mouth */
  cut?: boolean;
  bone?: number;
  /** any number the painter wants to know later */
  tag?: number;
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();

interface Ready extends Form {
  far: (x: number, y: number, z: number) => number;
  box: [P3, P3];
}
/** how far a point is from the surface of a form (below 0 inside it) */
function ready(f: Form): Ready {
  if (f.b) {
    const [ax, ay, az] = f.a;
    const [dx, dy, dz] = [f.b[0] - ax, f.b[1] - ay, f.b[2] - az];
    const l2 = Math.max(1e-9, dx * dx + dy * dy + dz * dz);
    const [r, r2] = [f.r, f.r2 ?? f.r];
    const far = (x: number, y: number, z: number): number => {
      const [px, py, pz] = [x - ax, y - ay, z - az];
      const t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / l2));
      return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - (r + (r2 - r) * t);
    };
    const big = Math.max(r, r2);
    return { ...f, far, box: [[0, 1, 2].map((i) => Math.min(f.a[i], f.b![i]) - big) as P3, [0, 1, 2].map((i) => Math.max(f.a[i], f.b![i]) + big) as P3] };
  }
  const s = f.size ?? [f.r, f.r, f.r];
  _m.makeRotationFromQuaternion(_q.setFromEuler(_e.set(...(f.turn ?? [0, 0, 0])))).transpose();
  const m = _m.elements.slice();
  const [cx, cy, cz] = f.a;
  const far = (x: number, y: number, z: number): number => {
    const [px, py, pz] = [x - cx, y - cy, z - cz];
    const u = m[0] * px + m[4] * py + m[8] * pz;
    const v = m[1] * px + m[5] * py + m[9] * pz;
    const w = m[2] * px + m[6] * py + m[10] * pz;
    const k0 = Math.hypot(u / s[0], v / s[1], w / s[2]);
    const k1 = Math.hypot(u / (s[0] * s[0]), v / (s[1] * s[1]), w / (s[2] * s[2]));
    return k1 < 1e-9 ? -Math.min(...s) : (k0 * (k0 - 1)) / k1;
  };
  const big = Math.max(...s);
  return { ...f, far, box: [[cx - big, cy - big, cz - big], [cx + big, cy + big, cz + big]] };
}
const join = (a: number, b: number, k: number): number => {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

/**
 * The skin round some forms, on a grid of `cell` metres. Colour, bones and tags are worked out for each of its points.
 * @param paint the colour of the skin at a place; `tag` is that of the nearest form
 */
export function blob(forms: Form[], cell: number, paint?: (p: THREE.Vector3, n: THREE.Vector3, tag: number, c: THREE.Color) => void, bleed = 0.016): THREE.BufferGeometry {
  const all = forms.map(ready);
  const adds = all.filter((f) => !f.cut);
  const lo: P3 = [Infinity, Infinity, Infinity];
  const hi: P3 = [-Infinity, -Infinity, -Infinity];
  for (const f of adds)
    for (let i = 0; i < 3; i++) {
      lo[i] = Math.min(lo[i], f.box[0][i]);
      hi[i] = Math.max(hi[i], f.box[1][i]);
    }
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell) + 5);
  const o = lo.map((v) => v - 2 * cell);
  const [nx, ny, nz] = n;
  const field = new Float32Array(nx * ny * nz).fill(1);
  for (const f of all) {
    const k = f.soft ?? 0.03;
    const reach = (f.cut ? cell * 2 : Math.max(k, cell * 2)) + cell;
    const from = f.box[0].map((v, i) => Math.max(0, Math.floor((v - reach - o[i]) / cell)));
    const to = f.box[1].map((v, i) => Math.min(n[i] - 1, Math.ceil((v + reach - o[i]) / cell)));
    for (let z = from[2]; z <= to[2]; z++)
      for (let y = from[1]; y <= to[1]; y++)
        for (let x = from[0]; x <= to[0]; x++) {
          const i = (z * ny + y) * nx + x;
          const d = f.far(o[0] + x * cell, o[1] + y * cell, o[2] + z * cell);
          field[i] = f.cut ? -join(-field[i], d, k) : join(field[i], d, k);
        }
  }
  /* ---- one point in every cell that the surface passes through, and a square across every edge it cuts ---- */
  const at = new Int32Array(nx * ny * nz).fill(-1);
  const pos: number[] = [];
  const corner = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let z = 0; z < nz - 1; z++)
    for (let y = 0; y < ny - 1; y++)
      for (let x = 0; x < nx - 1; x++) {
        const i = (z * ny + y) * nx + x;
        let inside = 0;
        for (let c = 0; c < 8; c++) if (field[i + corner[c]] < 0) inside++;
        if (!inside || inside === 8) continue;
        let [sx, sy, sz, m] = [0, 0, 0, 0];
        for (const [a, b] of edges) {
          const [va, vb] = [field[i + corner[a]], field[i + corner[b]]];
          if (va < 0 === vb < 0) continue;
          const t = va / (va - vb);
          sx += (a & 1) + ((b & 1) - (a & 1)) * t;
          sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
          sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
          m++;
        }
        at[i] = pos.length / 3;
        pos.push(o[0] + (x + sx / m) * cell, o[1] + (y + sy / m) * cell, o[2] + (z + sz / m) * cell);
      }
  const index: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean): void => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) index.push(a, b, c, a, c, d);
    else index.push(a, c, b, a, d, c);
  };
  for (let z = 1; z < nz - 1; z++)
    for (let y = 1; y < ny - 1; y++)
      for (let x = 1; x < nx - 1; x++) {
        const i = (z * ny + y) * nx + x;
        const v = field[i] < 0;
        if (v !== field[i + 1] < 0) quad(at[i], at[i - nx], at[i - nx - nx * ny], at[i - nx * ny], v);
        if (v !== field[i + nx] < 0) quad(at[i], at[i - nx * ny], at[i - nx * ny - 1], at[i - 1], v);
        if (v !== field[i + nx * ny] < 0) quad(at[i], at[i - 1], at[i - 1 - nx], at[i - nx], v);
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  /* ---- which bones carry each point, and its colour ---- */
  const count = pos.length / 3;
  const si = new Uint16Array(count * 4);
  const sw = new Float32Array(count * 4);
  const col = new Float32Array(count * 3);
  const p = new THREE.Vector3();
  const nn = new THREE.Vector3();
  const c = new THREE.Color(1, 1, 1);
  const pull = new Map<number, number>();
  for (let i = 0; i < count; i++) {
    p.fromArray(pos, i * 3);
    pull.clear();
    let near = Infinity;
    let tag = 0;
    for (const f of adds) {
      const [l, h] = f.box;
      if (p.x < l[0] - 0.09 || p.y < l[1] - 0.09 || p.z < l[2] - 0.09 || p.x > h[0] + 0.09 || p.y > h[1] + 0.09 || p.z > h[2] + 0.09) continue;
      const d = f.far(p.x, p.y, p.z);
      if (d < near) {
        near = d;
        tag = f.tag ?? 0;
      }
      const w = Math.exp(-Math.max(0, d) / bleed);
      const b = f.bone ?? 0;
      if (w > (pull.get(b) ?? 0)) pull.set(b, w);
    }
    const best = [...pull].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = best.reduce((a, [, w]) => a + w, 0) || 1;
    best.forEach(([b, w], j) => {
      si[i * 4 + j] = b;
      sw[i * 4 + j] = w / sum;
    });
    if (!best.length) sw[i * 4] = 1;
    if (paint) paint(p, nn.fromBufferAttribute(g.attributes.normal, i), tag, c);
    c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  return g;
}

/** The same forms on the other side: x turned round, and each bone changed for its partner. */
export function mirrored(forms: Form[], partner: (bone: number) => number): Form[] {
  return forms.map((f) => ({ ...f, a: [-f.a[0], f.a[1], f.a[2]], b: f.b && [-f.b[0], f.b[1], f.b[2]], turn: f.turn && [f.turn[0], -f.turn[1], -f.turn[2]], bone: f.bone === undefined ? undefined : partner(f.bone) }));
}

/**
 * Hair: thin blades that grow out of a skin and move with it. `grow` says for a place how long the hair is there (0 for none)
 * and which way it is combed; `lift` how far it stands off the skin.
 */
export function hairs(skin: THREE.BufferGeometry, count: number, seed: number, wide: number, grow: (p: THREE.Vector3, n: THREE.Vector3, tint: THREE.Color, comb: THREE.Vector3) => number, lift = 1): THREE.BufferGeometry {
  const pos = skin.attributes.position;
  const nor = skin.attributes.normal;
  const col = skin.attributes.color;
  const si = skin.attributes.skinIndex;
  const sw = skin.attributes.skinWeight;
  const idx = skin.index!;
  // pick triangles by their size, so that the hair is even
  const tri = idx.count / 3;
  const sum = new Float32Array(tri);
  const [a, b, d] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let all = 0;
  for (let i = 0; i < tri; i++) {
    a.fromBufferAttribute(pos, idx.getX(i * 3));
    b.fromBufferAttribute(pos, idx.getX(i * 3 + 1)).sub(a);
    d.fromBufferAttribute(pos, idx.getX(i * 3 + 2)).sub(a);
    all += b.cross(d).length();
    sum[i] = all;
  }
  let s = seed * 9301 + 49297;
  const rand = (): number => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  const P: number[] = [];
  const N: number[] = [];
  const C: number[] = [];
  const I: number[] = [];
  const W: number[] = [];
  const n = new THREE.Vector3();
  const comb = new THREE.Vector3();
  const side = new THREE.Vector3();
  const tint = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const want = rand() * all;
    let [l, h] = [0, tri - 1];
    while (l < h) {
      const m = (l + h) >> 1;
      if (sum[m] < want) l = m + 1;
      else h = m;
    }
    const v = idx.getX(l * 3);
    a.fromBufferAttribute(pos, v).lerp(b.fromBufferAttribute(pos, idx.getX(l * 3 + 1)), rand() * 0.8);
    n.fromBufferAttribute(nor, v);
    tint.fromBufferAttribute(col as THREE.BufferAttribute, v);
    comb.set(0, -1, 0);
    const long = grow(a, n, tint, comb) * (0.6 + rand() * 0.7);
    if (long <= 0) continue;
    comb.addScaledVector(n, -comb.dot(n) * 0.85).normalize();
    side.crossVectors(comb, n).normalize().multiplyScalar(wide * (0.7 + rand() * 0.6));
    // the blade leaves the skin a little and lies down along the comb
    d.copy(a).addScaledVector(comb, long).addScaledVector(n, long * lift * (0.12 + rand() * 0.32)).addScaledVector(side, (rand() - 0.5) * 5);
    const k = 0.75 + rand() * 0.5;
    a.addScaledVector(n, -0.002);
    for (const [q, m] of [[b.copy(a).add(side), 0.7], [b.clone().copy(a).sub(side), 0.7], [d, 1.25]] as const) {
      P.push(q.x, q.y, q.z);
      N.push(n.x, n.y, n.z);
      C.push(tint.r * k * m, tint.g * k * m, tint.b * k * m);
      for (let j = 0; j < 4; j++) {
        I.push(si.getComponent(v, j));
        W.push(sw.getComponent(v, j));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(I, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4));
  g.setIndex(Array.from({ length: P.length / 3 }, (_, i) => i));
  return g;
}
