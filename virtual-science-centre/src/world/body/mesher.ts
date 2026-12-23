// A small collector of triangles with a colour and a normal at every point, for the soft shapes of the body: one
// collector is one mesh and one draw call. The texture is laid on by position, so nothing needs its own unwrapping.
import * as THREE from 'three';
import { boxUV } from '../campus/base/kit';

export type P3 = [number, number, number];

const c = new THREE.Color();
/** a colour as linear red, green and blue, darkened or lightened by k */
export const rgb = (hex: THREE.ColorRepresentation, k = 1): P3 => {
  c.set(hex);
  return [c.r * k, c.g * k, c.b * k];
};
export const mixed = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export class Mesher {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];

  /** how many points so far: where the next piece starts */
  get vertices(): number {
    return this.pos.length / 3;
  }

  point(p: P3, n: P3, colour: P3): void {
    this.pos.push(p[0], p[1], p[2]);
    this.nor.push(n[0], n[1], n[2]);
    this.col.push(colour[0], colour[1], colour[2]);
  }

  /** two triangles for a four-sided piece, seen from the side where a, b, c, d run anticlockwise */
  quad(p: [P3, P3, P3, P3], n: [P3, P3, P3, P3], k: [P3, P3, P3, P3]): void {
    for (const i of [0, 1, 2, 0, 2, 3]) this.point(p[i], n[i], k[i]);
  }

  /** a geometry that already stands in its place; shade may vary the colour from point to point */
  add(geo: THREE.BufferGeometry, colour: THREE.ColorRepresentation | P3, shade?: (x: number, y: number, z: number, colour: P3) => P3): this {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const base = Array.isArray(colour) ? colour : rgb(colour);
    for (let i = 0; i < p.count; i++) {
      const at: P3 = [p.getX(i), p.getY(i), p.getZ(i)];
      this.point(at, [n.getX(i), n.getY(i), n.getZ(i)], shade ? shade(at[0], at[1], at[2], base) : base);
    }
    geo.dispose();
    return this;
  }

  /** put another collector's triangles after these */
  append(o: Mesher): void {
    for (const [to, from] of [[this.pos, o.pos], [this.nor, o.nor], [this.col, o.col]]) for (let i = 0; i < from.length; i++) to.push(from[i]);
  }

  /** two collectors: the triangles whose middle passes the test, and the others. This one is empty afterwards. */
  split(test: (x: number, y: number, z: number) => boolean): [Mesher, Mesher] {
    const out: [Mesher, Mesher] = [new Mesher(), new Mesher()];
    const { pos, nor, col } = this;
    for (let i = 0; i < pos.length; i += 9) {
      const to = out[test((pos[i] + pos[i + 3] + pos[i + 6]) / 3, (pos[i + 1] + pos[i + 4] + pos[i + 7]) / 3, (pos[i + 2] + pos[i + 5] + pos[i + 8]) / 3) ? 0 : 1];
      for (let k = i; k < i + 9; k++) {
        to.pos.push(pos[k]);
        to.nor.push(nor[k]);
        to.col.push(col[k]);
      }
    }
    this.pos = [];
    this.nor = [];
    this.col = [];
    return out;
  }

  /** @param tile metres for one tile of the texture */
  build(name: string, material: THREE.Material, tile = 3): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    boxUV(g, tile);
    const mesh = new THREE.Mesh(g, material);
    mesh.name = name;
    mesh.receiveShadow = true;
    this.pos = this.nor = this.col = [];
    return mesh;
  }
}

/** Lets only the first `points` of a mesh cast a shadow: what lies flat on the floor, or is too fine to matter, comes after them. */
export function castFirst(mesh: THREE.Mesh, points: number): void {
  const g = mesh.geometry;
  let all = Infinity;
  mesh.castShadow = true;
  mesh.onBeforeShadow = () => {
    all = g.drawRange.count;
    g.setDrawRange(0, Math.min(points, all));
  };
  mesh.onAfterShadow = () => g.setDrawRange(0, all);
}

/** A round tube of changing thickness along a smooth line, closed at both ends with a dome. */
export function limb(knots: [x: number, y: number, z: number, r: number][], along: number, round: number, o: { flat?: number } = {}): THREE.BufferGeometry {
  const line = new THREE.CatmullRomCurve3(knots.map((k) => new THREE.Vector3(k[0], k[1], k[2])), false, 'centripetal');
  const n = knots.length - 1;
  const frames = line.computeFrenetFrames(along, false);
  const rings: THREE.Vector3[][] = [];
  const ring = (centre: THREE.Vector3, r: number, i: number): void => {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k < round; k++) {
      const a = (k / round) * Math.PI * 2;
      pts.push(
        centre
          .clone()
          .addScaledVector(frames.normals[i], Math.cos(a) * r)
          .addScaledVector(frames.binormals[i], Math.sin(a) * r * (o.flat ?? 1)),
      );
    }
    rings.push(pts);
  };
  const radius = (t: number): number => {
    const x = t * n;
    const i = Math.min(n - 1, Math.floor(x));
    const f = x - i;
    const e = f * f * (3 - 2 * f);
    return knots[i][3] + (knots[i + 1][3] - knots[i][3]) * e;
  };
  // getPoint, not getPointAt: the thickness goes by the knots
  // a thin rod needs no round ends
  const caps = Math.max(...knots.map((k) => k[3])) < 0.13 ? 1 : 4;
  for (let c0 = 0; c0 < caps; c0++) {
    const a = (c0 / caps) * (Math.PI / 2);
    const r = radius(0);
    ring(line.getPoint(0).addScaledVector(frames.tangents[0], -r * Math.cos(a)), Math.max(0.001, r * Math.sin(a)), 0);
  }
  for (let i = 0; i <= along; i++) ring(line.getPoint(i / along), radius(i / along), i);
  for (let c1 = caps - 1; c1 >= 0; c1--) {
    const a = (c1 / caps) * (Math.PI / 2);
    const r = radius(1);
    ring(line.getPoint(1).addScaledVector(frames.tangents[along], r * Math.cos(a)), Math.max(0.001, r * Math.sin(a)), along);
  }
  const pos: number[] = [];
  for (const g of rings) for (const p of g) pos.push(p.x, p.y, p.z);
  const idx: number[] = [];
  for (let i = 0; i < rings.length - 1; i++)
    for (let k = 0; k < round; k++) {
      const a = i * round + k;
      const b = i * round + ((k + 1) % round);
      idx.push(a, b, b + round, a, b + round, a + round);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** An egg shape: a ball stretched to half-lengths along x, y and z, then turned and moved. */
export function egg(x: number, y: number, z: number, rx: number, ry: number, rz: number, o: { turn?: P3; across?: number; up?: number } = {}): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, o.across ?? 18, o.up ?? 12);
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.turn ?? [0, 0, 0]))), new THREE.Vector3(rx, ry, rz));
  return g.applyMatrix4(m);
}

/**
 * Cuts a closed shape with a plane across one axis (0 for x, 1 for y, 2 for z). Gives the part below the value, the
 * part above it and the flat cut face, which looks towards the larger values. (The cut has to be a single round.)
 */
export function sliced(geo: THREE.BufferGeometry, axis: 0 | 1 | 2, value: number): { below: THREE.BufferGeometry; above: THREE.BufferGeometry; face: THREE.BufferGeometry } {
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const g = geo.index ? geo.toNonIndexed() : geo;
  const [P, N] = [g.attributes.position, g.attributes.normal];
  const sides: { pos: number[]; nor: number[] }[] = [{ pos: [], nor: [] }, { pos: [], nor: [] }];
  const edge: [P3, P3][] = [];
  for (let t = 0; t < P.count; t += 3) {
    const v = [0, 1, 2].map((k) => ({ p: [P.getX(t + k), P.getY(t + k), P.getZ(t + k)] as P3, n: [N.getX(t + k), N.getY(t + k), N.getZ(t + k)] as P3 }));
    for (const s of [0, 1]) {
      const inside = (q: P3): boolean => (s === 0 ? q[axis] < value : q[axis] >= value);
      const poly: typeof v = [];
      const cut: P3[] = [];
      for (let k = 0; k < 3; k++) {
        const [a, b] = [v[k], v[(k + 1) % 3]];
        if (inside(a.p)) poly.push(a);
        if (inside(a.p) !== inside(b.p)) {
          const f = (value - a.p[axis]) / (b.p[axis] - a.p[axis]);
          const m = { p: mixed(a.p, b.p, f), n: mixed(a.n, b.n, f) };
          poly.push(m);
          cut.push(m.p);
        }
      }
      for (let k = 1; k < poly.length - 1; k++) for (const q of [poly[0], poly[k], poly[k + 1]]) {
        sides[s].pos.push(...q.p);
        sides[s].nor.push(...q.n);
      }
      if (s === 0 && cut.length === 2) edge.push([cut[0], cut[1]]);
    }
  }
  const face: number[] = [];
  if (edge.length) {
    const mid = edge.reduce<P3>((m, [a, b]) => [m[0] + (a[0] + b[0]) / 2, m[1] + (a[1] + b[1]) / 2, m[2] + (a[2] + b[2]) / 2], [0, 0, 0]).map((x) => x / edge.length) as P3;
    const [i, j] = axis === 0 ? [1, 2] : axis === 1 ? [2, 0] : [0, 1];
    for (const [a, b] of edge) {
      const turn = (a[i] - mid[i]) * (b[j] - mid[j]) - (a[j] - mid[j]) * (b[i] - mid[i]);
      face.push(...mid, ...(turn > 0 ? a : b), ...(turn > 0 ? b : a));
    }
  }
  const made = (pos: number[], nor?: number[]): THREE.BufferGeometry => {
    const m = new THREE.BufferGeometry();
    m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    if (nor) m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    else m.computeVertexNormals();
    return m;
  };
  geo.dispose();
  return { below: made(sides[0].pos, sides[0].nor), above: made(sides[1].pos, sides[1].nor), face: made(face) };
}

/** A cord round the edge of a cut face, as `sliced` gives it: a hem. */
export function hem(face: THREE.BufferGeometry, r: number): THREE.BufferGeometry {
  const P = face.attributes.position;
  const mid = new THREE.Vector3().fromBufferAttribute(P, 0);
  const N = new THREE.Vector3().fromBufferAttribute(face.attributes.normal, 0);
  const u = new THREE.Vector3(N.y, N.z, N.x).cross(N).normalize();
  const w = N.clone().cross(u);
  const pts: { a: number; p: THREE.Vector3 }[] = [];
  for (let i = 1; i < P.count; i += 3) {
    const p = new THREE.Vector3().fromBufferAttribute(P, i);
    const d = p.clone().sub(mid);
    pts.push({ a: Math.atan2(d.dot(w), d.dot(u)), p });
  }
  pts.sort((a, b) => a.a - b.a);
  const line = pts.filter((q, i) => i === 0 || q.p.distanceTo(pts[i - 1].p) > 0.08).map((q) => q.p);
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line, true), 40, r, 5, true);
}
