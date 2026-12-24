// The lower front teeth as they are seen and worked on: six crowns in their gum, with a yellow film and a crust of
// tartar in pieces that crack off one by one. The shapes are in arch.ts.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { merge } from '../../../core/geo';
import { clamp, lerp, rng, smooth } from '../../../core/math';
import { backOf, BEND, crown, crustOf, depth, edgeOf, frontOf, gumDepth, gumLine, halfWidth, JOB, nearestTooth, onCurve, pieces, REACH, TEETH, type Crust, type Piece, type Tooth } from './arch';
import type { Look } from './look';

/** where the pointer is on the picture: on a tooth, on the gum, or beside both */
export interface Spot {
  on: 'tooth' | 'gum' | 'air';
  s: number;
  y: number;
  point: THREE.Vector3;
  normal: THREE.Vector3;
}

/** the film on the enamel is a picture of this many dots, over this much of the front */
const FILM = { w: 256, h: 64, from: -0.3, to: 2.4 } as const;

const V = new THREE.Vector3();
/** a place on the front, `d` out from the curve */
export function place(s: number, y: number, d: number, out = new THREE.Vector3()): THREE.Vector3 {
  const c = onCurve(s);
  return out.set(c.x + c.nx * d, y, c.z + c.nz * d);
}

/* ------------------------------------------------------------------------------------------------ the crowns */

function crownGeometry(t: Tooth, seed: number, ROUND = 56, UP = 34): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const uv: number[] = [];
  const film: number[] = [];
  const index: number[] = [];
  const at = onCurve(t.s);
  const [root, neck, body, edge] = [0xc9a877, 0xe6cfa4, 0xf4e9d2, 0xdfe2de].map((c) => new THREE.Color(c));
  const c = new THREE.Color();
  const tone = 1 - (seed % 5) * 0.012;
  for (let j = 0; j <= UP; j++) {
    // close rings at the rounded edge at the top
    const v = j / UP;
    const lift = v < 0.72 ? lerp(-1.0, 0.86, v / 0.72) : lerp(0.86, 1, Math.sin(((v - 0.72) / 0.28) * (Math.PI / 2)));
    const cap = v < 0.72 ? 1 : Math.cos(((v - 0.72) / 0.28) * (Math.PI / 2)) ** 0.75;
    for (let i = 0; i <= ROUND; i++) {
      const f = (i / ROUND) * Math.PI * 2;
      const [cs, sn] = [Math.cos(f), Math.sin(f)];
      const u = Math.sign(cs) * Math.abs(cs) ** 0.8;
      const y = lift * edgeOf(t, u);
      const a = halfWidth(t, y) - 0.1 * (1 - cap);
      const [front, back] = [crown(t, u, y), backOf(t, y)];
      const mid = (frontOf(t, y) + back) / 2;
      const half = Math.max(0, front - mid);
      const z = mid + (sn >= 0 ? half : -half) * cap;
      const x = u * a;
      pos.push(at.x + at.nz * x + at.nx * z, y, at.z - at.nx * x + at.nz * z);
      const k = clamp(y / t.h, -0.6, 1);
      c.copy(root).lerp(neck, smooth(-0.25, 0.02, k)).lerp(body, smooth(0.02, 0.42, k)).lerp(edge, 0.75 * smooth(0.8, 1, k));
      // darker where two teeth meet
      const shade = tone * (1 - 0.42 * smooth(0.72, 1, Math.abs(u)) * (sn > -0.2 ? 1 : 0.6)) * (t.job ? 1 : 0.8);
      col.push(c.r * shade, c.g * shade, c.b * shade);
      const s = t.s + x;
      uv.push(s * 0.5, y * 0.5);
      film.push((s + REACH) / (2 * REACH), (y - FILM.from) / (FILM.to - FILM.from), sn > 0.02 && t.job ? smooth(0.02, 0.3, sn) : 0);
    }
  }
  const n = ROUND + 1;
  for (let j = 0; j < UP; j++) for (let i = 0; i < ROUND; i++) {
    const p = j * n + i;
    index.push(p, p + n, p + 1, p + 1, p + n, p + n + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('film', new THREE.Float32BufferAttribute(film, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  // the first and the last point of each ring are one place
  const nor = g.attributes.normal;
  for (let j = 0; j <= UP; j++) {
    const [p, q] = [j * n, j * n + ROUND];
    V.set(nor.getX(p) + nor.getX(q), nor.getY(p) + nor.getY(q), nor.getZ(p) + nor.getZ(q)).normalize();
    nor.setXYZ(p, V.x, V.y, V.z);
    nor.setXYZ(q, V.x, V.y, V.z);
  }
  return g;
}

/* --------------------------------------------------------------------------------------------------- the gum */

function gumGeometry(WIDE = 260, DOWN = 34, FAR = 5.9, LOW = 3.1): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const [edge, body, low] = [0xcf4a52, 0xdb7478, 0x9c3038].map((c) => new THREE.Color(c));
  const c = new THREE.Color();
  for (let j = 0; j <= DOWN; j++)
    for (let i = 0; i <= WIDE; i++) {
      const s = -FAR + (2 * FAR * i) / WIDE;
      const g = gumLine(s);
      // the first two rows go in behind the edge
      const e = j < 2 ? 0 : LOW * ((j - 2) / (DOWN - 2)) ** 1.75;
      const y = g - e + (j === 0 ? -0.1 : 0);
      const d = gumDepth(s, y) - (j === 0 ? 0.3 : j === 1 ? 0.07 : 0);
      place(s, y, d, V);
      pos.push(V.x, V.y, V.z);
      uv.push(s * 0.42, y * 0.42);
      const t = nearestTooth(s);
      const u = Math.abs(s - t.s) / t.a;
      c.copy(edge).lerp(body, smooth(0.02, 0.42, e)).lerp(low, smooth(1.0, 2.1, e));
      const k = (0.86 + 0.14 * Math.cos(u * Math.PI)) * (Math.abs(s) > REACH ? 0.8 : 1);
      col.push(c.r * k, c.g * k, c.b * k);
    }
  const n = WIDE + 1;
  for (let j = 0; j < DOWN; j++) for (let i = 0; i < WIDE; i++) {
    const p = j * n + i;
    index.push(p, p + n, p + 1, p + 1, p + n, p + n + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------------------------------------ the tartar */

/** what the tartar lies on: the teeth, and across the gap between two of them */
function bed(s: number, y: number): number {
  const t = nearestTooth(s);
  const bridge = frontOf(t, y) - 0.27 + ((s - t.s) * (s - t.s)) / (2 * BEND);
  return Math.max(depth(s, y), bridge);
}

function chunk(p: Piece, crust: Crust, seed: number, origin: THREE.Vector3, apart = 0.07): THREE.BufferGeometry {
  const r = rng(seed + Math.round(p.s * 1000) + Math.round(p.y * 77777));
  const [q1, q2, q3] = [r() * 6, r() * 6, r() * 6];
  const top = (s: number, y: number, out: THREE.Vector3): THREE.Vector3 => {
    // a rough top, that runs on from each piece to the next
    const rough = 0.035 * Math.sin(s * 17 + 3 * Math.sin(y * 13)) * Math.sin(y * 19 + s * 7) + 0.02 * Math.sin(s * 41 + y * 23) * Math.sin(y * 37);
    return place(s, y, bed(s, y) + Math.max(0.012, crust(s, y) + rough * smooth(0, 0.12, crust(s, y))), out);
  };
  // the outline, with points close together
  const ring: [number, number][] = [];
  p.ring.forEach((a, i) => {
    const b = p.ring[(i + 1) % p.ring.length];
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / apart));
    for (let k = 0; k < n; k++) ring.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
  });
  const n = ring.length;
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const [P, A, B, N] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const E = 0.012;
  const push = (v: THREE.Vector3, m: THREE.Vector3, s: number, y: number, c: [number, number, number]): number => {
    pos.push(v.x - origin.x, v.y - origin.y, v.z - origin.z);
    nor.push(m.x, m.y, m.z);
    col.push(...c);
    uv.push(s * 0.62, y * 0.62);
    return pos.length / 3 - 1;
  };
  const face = (s: number, y: number): number => {
    top(s, y, P);
    top(s + E, y, A).sub(P);
    top(s, y + E, B).sub(P);
    N.crossVectors(A, B).normalize();
    // old tartar at the gum is browner
    const e = y - gumLine(s);
    const k = 0.8 + 0.3 * smooth(0, 0.35, e);
    return push(P, N, s, y, [k * 1.02, k, k * 0.96]);
  };
  const middle = face(p.s, p.y);
  let last: number[] = [];
  for (const k of [0.38, 0.72, 1]) {
    const row = ring.map(([s, y]) => face(lerp(p.s, s, k), lerp(p.y, y, k)));
    row.forEach((a, i) => {
      const b = row[(i + 1) % n];
      if (!last.length) index.push(middle, a, b);
      else index.push(last[i], a, b, last[i], b, last[(i + 1) % n]);
    });
    last = row;
  }
  // the broken sides and the back are paler than the outside
  const pale: [number, number, number] = [1.3, 1.3, 1.36];
  const under = (s: number, y: number, out: THREE.Vector3): THREE.Vector3 => place(s, y, bed(s, y) - 0.05, out);
  const inn = 0.8 + 0.1 * Math.sin(q1);
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % n];
    const [t0, t1] = [top(a[0], a[1], new THREE.Vector3()), top(b[0], b[1], new THREE.Vector3())];
    const [u0, u1] = [a, b].map((c) => under(lerp(p.s, c[0], inn), lerp(p.y, c[1], inn), new THREE.Vector3()));
    N.crossVectors(A.subVectors(u0, t0), B.subVectors(t1, t0)).normalize();
    const f = [push(t0, N, a[0] + q2, a[1], pale), push(u0, N, a[0] + q2, a[1] + 0.2, pale), push(t1, N, b[0] + q2, b[1], pale), push(u1, N, b[0] + q2, b[1] + 0.2, pale)];
    index.push(f[0], f[1], f[2], f[2], f[1], f[3]);
  });
  under(p.s, p.y, P);
  const c = onCurve(p.s);
  N.set(-c.nx, 0, -c.nz);
  const hub = push(P, N, q3, q1, pale);
  const back = ring.map(([s, y]) => push(under(lerp(p.s, s, inn), lerp(p.y, y, inn), A), N, s + q3, y + q1, pale));
  back.forEach((a, i) => index.push(hub, back[(i + 1) % n], a));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

/** The front teeth as a model with few triangles, for the stand in the museum: half of them scaled, half still in their tartar. */
export function frontModel(): { teeth: THREE.BufferGeometry[]; gum: THREE.BufferGeometry; tartar: THREE.BufferGeometry[] } {
  const crust = crustOf(5, 0.95);
  const bits = pieces(5, crust, 0.42).filter((p) => p.tooth >= 3);
  return { teeth: JOB.map((t, i) => crownGeometry(t, i, 16, 9)), gum: gumGeometry(54, 6, REACH + 0.25, 1.75), tartar: bits.map((p) => chunk(p, crust, 5, new THREE.Vector3(), 0.22)) };
}

interface Bit {
  piece: Piece;
  id: number;
  /** what still holds it: 1 is firm, 0 off */
  hold: number;
  near: number[];
  at: THREE.Vector3;
  /** once it is off: speed, turning, and seconds */
  v: THREE.Vector3 | null;
  turn: THREE.Vector3;
  spin: THREE.Vector3;
  t: number;
}

/** reach of the scaler's tip, and of the polisher's cup */
export const TIP = 0.17;
export const CUP = 0.34;

export class FrontTeeth {
  readonly object = new THREE.Group();
  /** which tooth still has how much: 0 to 1 done */
  readonly scaled = JOB.map(() => 1);
  readonly polished = JOB.map(() => 1);
  private readonly teeth: THREE.Mesh;
  private readonly gum: THREE.Mesh;
  private readonly trees: { mesh: THREE.Mesh; tree: MeshBVH }[];
  private crust: THREE.BatchedMesh | null = null;
  private bits: Bit[] = [];
  private whole = JOB.map(() => 0);
  private gone = JOB.map(() => 0);
  private thick: Crust = () => 0;
  private readonly film = new Uint8Array(FILM.w * FILM.h);
  private readonly filmTex: THREE.DataTexture;
  private readonly weight = new Float32Array(FILM.w * FILM.h);
  private readonly of = new Int8Array(FILM.w * FILM.h).fill(-1);
  private readonly full = JOB.map(() => 0);
  private readonly material: THREE.MeshStandardMaterial;
  private readonly rest: { dispose(): void }[] = [];
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly one = new THREE.Vector3(1, 1, 1);

  constructor(private readonly look: Look) {
    this.filmTex = new THREE.DataTexture(this.film, FILM.w, FILM.h, THREE.RedFormat);
    this.filmTex.magFilter = this.filmTex.minFilter = THREE.LinearFilter;
    this.filmTex.needsUpdate = true;
    this.material = look.tooth.clone();
    this.material.onBeforeCompile = (s) => {
      s.uniforms.film = { value: this.filmTex };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 film; varying vec3 vFilm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFilm = film;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D film; varying vec3 vFilm; float dull;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndull = texture2D(film, vFilm.xy).r * vFilm.z; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.93, 0.76, 0.45), dull * 0.85);')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.62, dull);');
    };
    this.material.customProgramCacheKey = () => 'dental-film';
    this.teeth = new THREE.Mesh(merge(TEETH.map((t, i) => crownGeometry(t, i * 3 + 1))), this.material);
    this.teeth.name = 'dental-front-teeth';
    this.gum = new THREE.Mesh(gumGeometry(), look.gum);
    this.gum.name = 'dental-front-gum';
    this.object.add(this.teeth, this.gum);
    this.trees = [this.teeth, this.gum].map((mesh) => ({ mesh, tree: new MeshBVH(mesh.geometry) }));
    this.backdrop();
    // which dots of the film belong to which tooth
    for (let y = 0; y < FILM.h; y++) for (let x = 0; x < FILM.w; x++) {
      const [s, h] = this.dot(x, y);
      const t = nearestTooth(s);
      const k = JOB.indexOf(t);
      const u = (s - t.s) / halfWidth(t, h);
      const on = k >= 0 && Math.abs(u) < 0.9 && h > gumLine(s) + 0.05 && h < edgeOf(t, u) - 0.12;
      const i = y * FILM.w + x;
      if (!on) continue;
      this.of[i] = k;
      this.weight[i] = 1;
      this.full[k]++;
    }
  }

  private dot(x: number, y: number): [number, number] {
    return [((x + 0.5) / FILM.w) * 2 * REACH - REACH, FILM.from + ((y + 0.5) / FILM.h) * (FILM.to - FILM.from)];
  }

  /** the tongue and the dark of the mouth behind the teeth */
  private backdrop(): void {
    const g = new THREE.SphereGeometry(1, 40, 24);
    const p = g.attributes.position;
    const col = new Float32Array(p.count * 3);
    const [a, b] = [new THREE.Color(0xa9484e), new THREE.Color(0x3a1216)];
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      p.setY(i, y * (1 - 0.16 * Math.exp(-((x / 0.09) ** 2)) * Math.max(0, y)));
      c.copy(b).lerp(a, smooth(-0.1, 0.75, y) * (0.75 + 0.25 * smooth(-0.6, 0.6, z)));
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    const tongue = new THREE.Mesh(g, this.look.gum);
    tongue.name = 'dental-tongue';
    tongue.scale.set(2.75, 1.75, 3.4);
    tongue.position.set(0, 0.35, -5.0);
    this.object.add(tongue);
    this.rest.push(g);
  }

  /** A new patient: `amount` of tartar, 0 to 1.2, and a yellow film. */
  reset(seed: number, amount: number, film = 1): void {
    this.crust?.removeFromParent();
    this.crust?.dispose();
    this.crust = null;
    this.bits = [];
    this.whole.fill(0);
    this.gone.fill(0);
    this.thick = amount > 0 ? crustOf(seed, amount) : () => 0;
    const list = amount > 0 ? pieces(seed, this.thick) : [];
    const shapes = list.map((p) => {
      const at = place(p.s, p.y, bed(p.s, p.y) + this.thick(p.s, p.y) * 0.5);
      return { at, g: chunk(p, this.thick, seed, at) };
    });
    if (list.length) {
      const mesh = new THREE.BatchedMesh(list.length, shapes.reduce((n, s) => n + s.g.attributes.position.count, 0), shapes.reduce((n, s) => n + s.g.index!.count, 0), this.look.tartar);
      mesh.name = 'dental-tartar';
      mesh.sortObjects = false;
      mesh.perObjectFrustumCulled = false;
      mesh.frustumCulled = false;
      list.forEach((piece, i) => {
        const { g, at } = shapes[i];
        const id = mesh.addInstance(mesh.addGeometry(g));
        mesh.setMatrixAt(id, this.m.makeTranslation(at));
        g.dispose();
        this.bits.push({ piece, id, hold: 1, near: [], at, v: null, turn: new THREE.Vector3(), spin: new THREE.Vector3(), t: 0 });
        this.whole[piece.tooth] += piece.area;
      });
      this.bits.forEach((b, i) => this.bits.forEach((o, j) => i !== j && Math.hypot(b.piece.s - o.piece.s, b.piece.y - o.piece.y) < 0.27 && b.near.push(j)));
      this.crust = mesh;
      this.object.add(mesh);
    }
    const r = rng(seed + 9);
    const [p1, p2] = [r() * 6, r() * 6];
    for (let i = 0; i < this.film.length; i++) {
      const [s, h] = this.dot(i % FILM.w, Math.floor(i / FILM.w));
      const patch = 0.72 + 0.16 * Math.sin(s * 3.1 + p1) * Math.sin(h * 4.3 + p2) + 0.12 * Math.sin(s * 9 + h * 6 + p2);
      this.film[i] = clamp(film * patch * (1.08 - 0.3 * smooth(0.7, 1.9, h)), 0, 1) * 255;
    }
    this.filmTex.needsUpdate = true;
    this.count();
  }

  private count(): void {
    for (let k = 0; k < JOB.length; k++) this.scaled[k] = this.whole[k] ? this.gone[k] / this.whole[k] : 1;
    const left = JOB.map(() => 0);
    for (let i = 0; i < this.film.length; i++) if (this.of[i] >= 0) left[this.of[i]] += Math.min(1, this.film[i] / 90);
    for (let k = 0; k < JOB.length; k++) this.polished[k] = 1 - left[k] / this.full[k];
  }

  /* ------------------------------------------------------------------------------------------- the pointer */

  /** What the pointer is on. `ray` in the set's own space. */
  pick(ray: THREE.Ray): Spot {
    let best: { on: Spot['on']; d: number; point: THREE.Vector3; normal: THREE.Vector3 } | null = null;
    this.trees.forEach(({ tree }, i) => {
      const hit = tree.raycastFirst(ray, THREE.DoubleSide);
      if (hit && (!best || hit.distance < best.d)) best = { on: i ? 'gum' : 'tooth', d: hit.distance, point: hit.point.clone(), normal: hit.face!.normal.clone() };
    });
    const crumb = this.pickTartar(ray, (best as { d: number } | null)?.d ?? Infinity);
    if (crumb) return crumb;
    const found = best as { on: Spot['on']; point: THREE.Vector3; normal: THREE.Vector3 } | null;
    if (!found) {
      // beside the teeth: at about the depth of their fronts
      const point = new THREE.Vector3();
      const k = ray.direction.z < -1e-3 ? (0.5 - ray.origin.z) / ray.direction.z : 6;
      ray.at(k, point);
      return { on: 'air', s: BEND * Math.atan2(point.x, BEND), y: point.y, point, normal: new THREE.Vector3(0, 0, 1) };
    }
    if (found.normal.dot(ray.direction) > 0) found.normal.negate();
    const { point } = found;
    return { ...found, s: BEND * Math.atan2(point.x, point.z + BEND), y: point.y };
  }

  /** A piece of tartar stands out from the tooth: at the sides the pointer is on it, although the gum or nothing is behind it. */
  private pickTartar(ray: THREE.Ray, behind: number): Spot | null {
    let near = 0.15;
    let at = -1;
    for (const b of this.bits) {
      if (b.hold <= 0) continue;
      const k = V.subVectors(b.at, ray.origin).dot(ray.direction);
      if (k <= 0 || k > behind + 0.25) continue;
      const d = V.addScaledVector(ray.direction, -k).length();
      if (d < near) [near, at] = [d, k];
    }
    if (at < 0) return null;
    const point = ray.at(at, new THREE.Vector3());
    const s = BEND * Math.atan2(point.x, point.z + BEND);
    const c = onCurve(s);
    return { on: 'tooth', s, y: point.y, point, normal: new THREE.Vector3(c.nx, 0.05, c.nz).normalize() };
  }

  /** The place on the front at (s, y), on top of what tartar is still there. */
  spot(s: number, y: number): Spot {
    const g = gumLine(s);
    const over = this.firm(s, y) ? this.thick(s, y) : 0;
    const d = y < g ? gumDepth(s, y) : Math.max(bed(s, y) - 0.12, depth(s, y)) + over;
    const c = onCurve(s);
    return { on: y < g - 0.02 ? 'gum' : y < edgeOf(nearestTooth(s), clamp((s - nearestTooth(s).s) / nearestTooth(s).a, -1, 1)) ? 'tooth' : 'air', s, y, point: place(s, y, d), normal: new THREE.Vector3(c.nx, 0.05, c.nz).normalize() };
  }

  /** just over the edge of a crown */
  crownTop(t: Tooth, out = new THREE.Vector3()): THREE.Vector3 {
    return place(t.s, t.h - 0.5, depth(t.s, t.h - 0.5), out);
  }

  /** is there tartar at this place that still holds? */
  firm(s: number, y: number): boolean {
    return this.bits.some((b) => b.hold > 0 && Math.hypot(b.piece.s - s, b.piece.y - y) < 0.13);
  }

  /** The next place that needs work with the scaler or the cup, near (s, y): for the button. */
  next(tool: 'scale' | 'polish', s: number, y: number): [number, number] | null {
    let [best, far]: [[number, number] | null, number] = [null, Infinity];
    if (tool === 'scale') {
      for (const b of this.bits) {
        if (b.hold <= 0) continue;
        const d = Math.hypot(b.piece.s - s, b.piece.y - y);
        if (d < far) [best, far] = [[b.piece.s, b.piece.y], d];
      }
      return best;
    }
    for (let i = 0; i < this.film.length; i += 3) {
      if (this.of[i] < 0 || this.film[i] < 30 || this.polished[this.of[i]] >= DONE) continue;
      const [ds, dy] = this.dot(i % FILM.w, Math.floor(i / FILM.w));
      const d = Math.hypot(ds - s, (dy - y) * 1.3);
      if (d < far) [best, far] = [[ds, dy], d];
    }
    return best;
  }

  /* --------------------------------------------------------------------------------------------- the work */

  /** The scaler's tip at (s, y) for `dt` seconds. Returns the places where pieces came off. */
  scale(s: number, y: number, dt: number, from: THREE.Vector3): { at: THREE.Vector3; size: number }[] {
    const off: { at: THREE.Vector3; size: number }[] = [];
    for (const b of this.bits) {
      if (b.hold <= 0) continue;
      const d = Math.hypot(b.piece.s - s, b.piece.y - y);
      if (d > TIP + 0.1) continue;
      b.hold -= dt * 9 * (1 - smooth(TIP * 0.4, TIP + 0.1, d));
      if (b.hold <= 0) this.crack(b, from, off);
      else this.lean(b);
    }
    if (off.length) {
      this.count();
      JOB.forEach((_, k) => {
        // the last crumbs of a tooth fall by themselves
        if (this.scaled[k] > 0.94 && this.scaled[k] < 1) for (const b of this.bits) if (b.piece.tooth === k && b.hold > 0) this.crack(b, from, off);
      });
      this.count();
    }
    return off;
  }

  private crack(b: Bit, from: THREE.Vector3, off: { at: THREE.Vector3; size: number }[]): void {
    b.hold = 0;
    this.gone[b.piece.tooth] += b.piece.area;
    const out = V.subVectors(b.at, from).setZ(0);
    if (out.lengthSq() < 1e-4) out.set(Math.random() - 0.5, 0.3, 0);
    out.normalize();
    b.v = new THREE.Vector3(out.x * (0.8 + Math.random()) + (Math.random() - 0.5), 1.1 + out.y * 0.8 + Math.random() * 1.6, 1.6 + Math.random() * 1.6);
    b.spin.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
    b.t = 0;
    off.push({ at: b.at.clone(), size: Math.sqrt(b.piece.area) });
    // it takes the hold of its neighbours along with it
    for (const j of b.near) {
      const o = this.bits[j];
      if (o.hold <= 0) continue;
      o.hold = Math.max(0.12, o.hold - 0.16 - 0.14 * Math.random());
      this.lean(o);
    }
  }

  /** a piece that has begun to come loose stands a little out of its place, so that the crack is seen */
  private lean(b: Bit): void {
    const k = 1 - b.hold;
    const c = onCurve(b.piece.s);
    const w = Math.sin(b.id * 7.3);
    this.q.setFromEuler(this.e.set(0.1 * k * w, 0.12 * k * Math.cos(b.id * 3.1), 0.14 * k * w));
    this.crust!.setMatrixAt(b.id, this.m.compose(V.copy(b.at).add(new THREE.Vector3(c.nx * 0.035 * k, 0.012 * k * w, c.nz * 0.035 * k)), this.q, this.one));
  }

  /** The polisher's cup at (s, y): rubs the film off. Returns how much came off. */
  polish(s: number, y: number, dt: number): number {
    const x0 = ((s + REACH) / (2 * REACH)) * FILM.w;
    const y0 = ((y - FILM.from) / (FILM.to - FILM.from)) * FILM.h;
    const [rx, ry] = [(CUP / (2 * REACH)) * FILM.w, (CUP / (FILM.to - FILM.from)) * FILM.h];
    let sum = 0;
    for (let j = Math.max(0, Math.floor(y0 - ry * 1.3)); j <= Math.min(FILM.h - 1, y0 + ry * 1.3); j++)
      for (let i = Math.max(0, Math.floor(x0 - rx * 1.3)); i <= Math.min(FILM.w - 1, x0 + rx * 1.3); i++) {
        const d = Math.hypot((i - x0) / rx, (j - y0) / ry);
        if (d > 1.3) continue;
        const k = j * FILM.w + i;
        const [ps, py] = this.dot(i, j);
        // it does not reach the enamel under tartar
        if (!this.film[k] || (this.crust && this.firm(ps, py))) continue;
        const less = Math.min(this.film[k], 255 * dt * 9 * (1 - smooth(0.55, 1.3, d)));
        this.film[k] -= less;
        sum += less / 255;
      }
    if (sum > 0) {
      this.filmTex.needsUpdate = true;
      this.count();
      JOB.forEach((_, n) => {
        if (this.polished[n] >= DONE && this.polished[n] < 1) for (let i = 0; i < this.film.length; i++) if (this.of[i] === n) this.film[i] = Math.min(this.film[i], 20);
      });
    }
    return sum;
  }

  /** is the film off at this place? */
  filmAt(s: number, y: number): number {
    const x = clamp(Math.floor(((s + REACH) / (2 * REACH)) * FILM.w), 0, FILM.w - 1);
    const h = clamp(Math.floor(((y - FILM.from) / (FILM.to - FILM.from)) * FILM.h), 0, FILM.h - 1);
    return this.film[h * FILM.w + x] / 255;
  }

  /** the pieces that are off fly and fall */
  update(dt: number): void {
    if (!this.crust) return;
    for (const b of this.bits) {
      if (!b.v || b.t > 2.4) continue;
      b.t += dt;
      b.v.y -= 9.5 * dt;
      b.at.addScaledVector(b.v, dt);
      b.turn.addScaledVector(b.spin, dt);
      this.q.setFromEuler(this.e.set(b.turn.x, b.turn.y, b.turn.z));
      const k = 1 - smooth(1.6, 2.4, b.t);
      this.crust.setMatrixAt(b.id, this.m.compose(b.at, this.q, V.setScalar(Math.max(0.001, k))));
      if (b.t > 2.4 || b.at.y < -3.4) {
        b.t = 9;
        this.crust.setVisibleAt(b.id, false);
      }
    }
  }

  dispose(): void {
    this.crust?.dispose();
    this.filmTex.dispose();
    this.material.dispose();
    this.teeth.geometry.dispose();
    this.gum.geometry.dispose();
    for (const x of this.rest) x.dispose();
    this.object.removeFromParent();
  }
}

/** a tooth is polished when this much of its film is off */
export const DONE = 0.93;
