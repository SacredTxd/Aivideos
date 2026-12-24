// Bench glassware for the laboratory's separation stations: a clear glass material whose edges show, the shapes of
// the usual apparatus (flasks, beakers, funnels, a condenser, a burner, a retort stand), liquids that can be filled,
// tilted and tinted, a flame, small drops and bubbles, and the screen that rises behind an experiment.
//
// Sizes are a little over twice life size, so that everything reads from the station's camera. A shape is drawn
// round its own origin: the middle of its base, unless its comment says otherwise.
//
// An idle exhibit draws its whole set as two meshes (`Ware.idle`). When its experiment starts, the exhibit hides
// those and makes the separate parts the student handles (`Ware.part`), and frees them again when it stops.
import * as THREE from 'three';
import { merge, place, tint } from '../../core/geo';
import { glowTex } from '../../core/textures';
import { fitText, paintStack } from '../../core/lettering';

/** height of the top of the island benches: the floor of every shape below when it stands on the bench */
export const BENCH = 0.92;

type V3 = [number, number, number];
/** points of a lathe: [radius, height] */
export type Profile = [number, number][];

/** What a part is made of: `solid` pieces are opaque, `clear` ones are glass and liquid (see `glassy`). */
export interface Shape {
  solid?: THREE.BufferGeometry[];
  clear?: THREE.BufferGeometry[];
}

const GLASS_TINT = 0x9cc0d0;
/** how much of the light plain glass stops, where the eye looks straight through it */
const GLASS_ALPHA = 0.1;

/** Colour a geometry for the clear mesh: glass by default, a liquid when given a colour and a higher alpha. */
export function glassy<T extends THREE.BufferGeometry>(g: T, colour: THREE.ColorRepresentation = GLASS_TINT, alpha = GLASS_ALPHA): T {
  const c = new THREE.Color(colour);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b, alpha], i * 4);
  g.setAttribute('color', new THREE.BufferAttribute(a, 4));
  return g;
}

/** Clear glass: nearly invisible face on, with a dark edge where the surface turns away, as real glass shows. */
export function glassMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, transparent: true, roughness: 0.08, metalness: 0, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `#include <normal_fragment_begin>
      float edgeG = pow(abs(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)))), 1.7);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.12, 0.18), min(1.0, edgeG * 1.3));
      diffuseColor.a = min(0.92, diffuseColor.a + edgeG * 0.7);`,
    );
  };
  m.customProgramCacheKey = () => 'bench-glass';
  return m;
}

/* ------------------------------------------------------------------ shapes */

export const lathe = (pts: Profile, seg = 22): THREE.BufferGeometry => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

/** A round bar or pipe along a bent line. */
export function pipe(points: V3[], r: number, colour: THREE.ColorRepresentation, seg = 7, bends = 5): THREE.BufferGeometry {
  const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.35);
  return tint(new THREE.TubeGeometry(path, Math.max(1, (points.length - 1) * bends), r, seg, false), colour);
}

/** A straight round rod from a to b. */
export function rod(a: V3, b: V3, r: number, seg = 8, r2 = r): THREE.BufferGeometry {
  const from = new THREE.Vector3(...a);
  const d = new THREE.Vector3(...b).sub(from);
  const len = d.length();
  const g = new THREE.CylinderGeometry(r2, r, len, seg, 1);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate(from.x, from.y, from.z);
  return g;
}

const box = (w: number, h: number, d: number, x: number, y: number, z: number, colour: THREE.ColorRepresentation) => tint(place(new THREE.BoxGeometry(w, h, d), x, y, z), colour);
const cyl = (r1: number, r0: number, h: number, x: number, y: number, z: number, colour: THREE.ColorRepresentation, seg = 14) => tint(place(new THREE.CylinderGeometry(r1, r0, h, seg, 1), x, y + h / 2, z), colour);

const DARK = 0x343a43;
const METAL = 0x8d959e;

/** The inside of a vessel: the radius at each height above its base, from `floor` up to `rim`. */
export interface Vessel {
  floor: number;
  rim: number;
  radius(y: number): number;
}

const ramp = (y: number, pts: Profile): number => {
  if (y <= pts[0][1]) return pts[0][0];
  for (let i = 1; i < pts.length; i++) {
    const [r1, y1] = pts[i];
    const [r0, y0] = pts[i - 1];
    if (y <= y1) return y1 === y0 ? r1 : r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  }
  return pts[pts.length - 1][0];
};

/** A conical (Erlenmeyer) flask, 0.28 m tall. */
export const CONICAL: Vessel & { height: number } = { floor: 0.008, rim: 0.27, height: 0.28, radius: (y) => ramp(y, [[0.09, 0.014], [0.031, 0.2], [0.031, 0.28]]) };
export const conicalFlask = (): Shape => ({
  clear: [glassy(lathe([[0, 0.003], [0.088, 0], [0.096, 0.012], [0.036, 0.205], [0.036, 0.265], [0.043, 0.28]]))],
});

/** A beaker with a pouring lip on its -x side, 0.19 m tall. */
export const BEAKER: Vessel & { height: number; r: number } = { floor: 0.008, rim: 0.18, height: 0.19, r: 0.076, radius: () => 0.072 };
export function beaker(): Shape {
  const g = lathe([[0, 0.003], [0.07, 0], [0.076, 0.008], [0.076, 0.178], [0.083, 0.19]], 24);
  // draw the lip out into a spout on one side
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.17 && p.getX(i) < -0.05) p.setX(i, p.getX(i) - (p.getX(i) + 0.05) * -0.55 * (p.getY(i) > 0.185 ? 1 : 0.35));
  return { clear: [glassy(g)] };
}

/** A filter funnel. Its origin is the point of the cone; the stem hangs 0.17 m below it. */
export const FUNNEL = { r: 0.13, h: 0.215, stem: 0.17 } as const;
export const filterFunnel = (): Shape => ({
  clear: [glassy(lathe([[0.013, -FUNNEL.stem], [0.013, 0], [0.02, 0.02], [FUNNEL.r, FUNNEL.h], [FUNNEL.r + 0.004, FUNNEL.h + 0.012]], 26))],
});

/** A round-bottomed flask with a long neck. `arm` adds the side arm of a distilling flask, sloping down to +x. */
export const ROUND = { r: 0.105, neck: 0.03, top: 0.4 } as const;
export const roundVessel: Vessel = {
  floor: 0.006,
  rim: 0.38,
  radius: (y) => (y < 0.2 ? Math.sqrt(Math.max(0.0001, 0.1 ** 2 - (y - 0.105) ** 2)) : 0.026),
};
export function roundFlask(top: number = ROUND.top): Shape {
  const pts: Profile = [];
  for (let i = 0; i <= 10; i++) {
    const a = -Math.PI / 2 + ((Math.PI * 0.9) / 10) * i;
    pts.push([Math.max(0, Math.cos(a)) * ROUND.r, ROUND.r + Math.sin(a) * ROUND.r]);
  }
  pts.push([ROUND.neck, 0.225], [ROUND.neck, top - 0.012], [ROUND.neck + 0.006, top]);
  return { clear: [glassy(lathe(pts, 24))] };
}

/** An evaporating dish of white porcelain. */
export const DISH: Vessel & { height: number } = { floor: 0.008, rim: 0.06, height: 0.066, radius: (y) => 0.03 + 0.085 * Math.sqrt(Math.min(1, Math.max(0, y / 0.062))) };
export function evaporatingDish(): Shape {
  const out: Profile = [[0, 0]];
  const inn: Profile = [];
  for (let i = 0; i <= 6; i++) {
    const y = (0.062 * i) / 6;
    out.push([0.036 + 0.088 * Math.sqrt(i / 6), y]);
    inn.unshift([DISH.radius(y), y + 0.006]);
  }
  return { solid: [tint(lathe([...out, ...inn, [0, 0.006]], 24), 0xf4f3ee)] };
}

/** A tripod with a gauze. `h` is the height of the gauze. */
export function tripod(h = 0.24, r = 0.12): Shape {
  const parts: THREE.BufferGeometry[] = [cyl(r * 0.92, r * 0.92, 0.006, 0, h - 0.006, 0, 0x9a9fa5, 20)];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    parts.push(tint(rod([Math.cos(a) * r * 1.12, 0, Math.sin(a) * r * 1.12], [Math.cos(a) * r * 0.95, h - 0.004, Math.sin(a) * r * 0.95], 0.007, 6), DARK));
  }
  const ring = new THREE.TorusGeometry(r, 0.006, 6, 24);
  ring.rotateX(Math.PI / 2);
  ring.translate(0, h - 0.008, 0);
  parts.push(tint(ring, DARK));
  return { solid: parts };
}

/** A Bunsen burner without its collar. The barrel's mouth is 0.165 m up; the air hole faces the visitor. */
export const BURNER = { mouth: 0.165, hole: 0.055 } as const;
export const burner = (): Shape => ({
  solid: [
    cyl(0.03, 0.062, 0.022, 0, 0, 0, DARK, 18),
    cyl(0.018, 0.018, 0.143, 0, 0.022, 0, 0xb7a26a, 14),
    cyl(0.021, 0.021, 0.012, 0, 0.153, 0, 0xc7b47c, 14),
    tint(rod([0, 0.034, 0], [-0.07, 0.034, 0.02], 0.009, 8), 0xb7a26a),
    tint(place(new THREE.CircleGeometry(0.0085, 12), 0, BURNER.hole, 0.0186), 0x14171b),
  ],
});

/** A retort stand: the rod stands at the back edge of its base. `h` is the height of the rod. */
export const retortStand = (h: number, w = 0.24, d = 0.2): Shape => ({ solid: [box(w, 0.018, d, 0, 0.009, 0, DARK), cyl(0.009, 0.009, h, 0, 0.018, 0, METAL, 8)] });

/** A clamp's arm from a rod to something it holds: ends in a ring of radius r in the horizontal plane, or in jaws. */
export function clampArm(from: V3, to: V3, r: number, jaws = false): Shape {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const d = b.clone().sub(a);
  const stop = b.clone().sub(d.clone().normalize().multiplyScalar(r));
  const g: THREE.BufferGeometry[] = [box(0.03, 0.034, 0.03, a.x, a.y, a.z, 0x5b636d), tint(rod([a.x, a.y, a.z], [stop.x, stop.y, stop.z], 0.0065, 6), METAL)];
  const ring = new THREE.TorusGeometry(r, jaws ? 0.009 : 0.006, 6, 24);
  ring.rotateX(Math.PI / 2);
  ring.translate(b.x, b.y, b.z);
  g.push(tint(ring, jaws ? 0x5b636d : METAL));
  return { solid: g };
}

/** Move and turn every piece of a part. The pieces are changed in place. */
export function moved(w: Shape, x = 0, y = 0, z = 0, rz = 0, ry = 0): Shape {
  for (const g of [...(w.solid ?? []), ...(w.clear ?? [])]) place(g, x, y, z, 0, ry, rz);
  return w;
}

export const joined = (...list: Shape[]): Shape => ({ solid: list.flatMap((w) => w.solid ?? []), clear: list.flatMap((w) => w.clear ?? []) });

/** A still liquid for the idle set: the inside of a vessel up to `level`. */
export function poured(v: Vessel, level: number, colour: THREE.ColorRepresentation, alpha = 0.5): Shape {
  const pts: Profile = [[0, v.floor]];
  for (let i = 0; i <= 5; i++) {
    const y = v.floor + ((level - v.floor) * i) / 5;
    pts.push([v.radius(y), y]);
  }
  pts.push([0, level]);
  return { clear: [glassy(lathe(pts, 20), colour, alpha)] };
}

/** How high a vessel fills when it holds this share (0 to 1) of what it holds at `full`. */
export function levelOf(v: Vessel, share: number, full: number = v.rim): number {
  const n = 60;
  const area = (y: number) => v.radius(y) ** 2;
  const dy = (full - v.floor) / n;
  let total = 0;
  for (let i = 0; i < n; i++) total += area(v.floor + (i + 0.5) * dy);
  const want = Math.min(Math.max(share, 0), 1) * total;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const a = area(v.floor + (i + 0.5) * dy);
    if (sum + a >= want) return v.floor + (i + (a ? (want - sum) / a : 0)) * dy;
    sum += a;
  }
  return full;
}

/* ------------------------------------------------------------------ the parts of a running experiment */

/** Makes the meshes of an exhibit from its parts, and frees them. */
export class Ware {
  readonly solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.12, side: THREE.DoubleSide });
  readonly clear = glassMaterial();
  private made: THREE.BufferGeometry[] = [];

  /** The whole set, standing ready, as at most two meshes. */
  idle(parts: Shape[]): THREE.Group {
    return this.build(joined(...parts), []);
  }

  /** One part the student handles, or one that moves. It is freed by `free()`. */
  part(w: Shape): THREE.Group {
    return this.build(w, this.made);
  }

  private build(w: Shape, made: THREE.BufferGeometry[]): THREE.Group {
    const g = new THREE.Group();
    for (const key of ['solid', 'clear'] as const) {
      const list = w[key];
      if (!list?.length) continue;
      const geo = merge(list);
      for (const x of list) x.dispose();
      made.push(geo);
      const mesh = new THREE.Mesh(geo, this[key]);
      if (key === 'clear') mesh.renderOrder = 4;
      g.add(mesh);
    }
    return g;
  }

  /** Free the parts of an experiment that has stopped. */
  free(): void {
    for (const g of this.made) g.dispose();
    this.made = [];
  }

  /** Free the materials as well (and the idle set, which is handed in). */
  dispose(idle?: THREE.Object3D): void {
    this.free();
    idle?.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    });
    this.solid.dispose();
    this.clear.dispose();
  }
}

/** A liquid (or a heap of solid) in a vessel. Its top stays level when the vessel is tilted about the z axis. */
export class Fill {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private readonly rings = 8;
  private readonly seg = 22;
  private from = -1;
  private to = -1;
  private lean = 0;

  constructor(readonly vessel: Vessel, colour: THREE.ColorRepresentation, alpha = 0.55, o: { rough?: number; order?: number } = {}) {
    const n = (this.rings + 1) * (this.seg + 1) + 2;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const index: number[] = [];
    const at = (r: number, s: number) => r * (this.seg + 1) + s;
    for (let r = 0; r < this.rings; r++) for (let s = 0; s < this.seg; s++) index.push(at(r, s), at(r + 1, s), at(r + 1, s + 1), at(r, s), at(r + 1, s + 1), at(r, s + 1));
    const low = n - 2;
    const high = n - 1;
    for (let s = 0; s < this.seg; s++) index.push(low, at(0, s), at(0, s + 1), high, at(this.rings, s + 1), at(this.rings, s));
    g.setIndex(index);
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: colour, transparent: alpha < 1, opacity: alpha, roughness: o.rough ?? 0.12, metalness: 0, depthWrite: alpha >= 1, side: THREE.DoubleSide }));
    this.mesh.renderOrder = o.order ?? 2;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  /** Fill from one height to another (in the vessel's own space), with the vessel tilted by `lean` radians about z. */
  set(from: number, to: number, lean = 0): void {
    if (Math.abs(from - this.from) < 1e-5 && Math.abs(to - this.to) < 1e-5 && Math.abs(lean - this.lean) < 1e-4) return;
    this.from = from;
    this.to = to;
    this.lean = lean;
    this.mesh.visible = to - from > 0.0006;
    if (!this.mesh.visible) return;
    const p = this.mesh.geometry.attributes.position as THREE.BufferAttribute;
    const slope = Math.tan(Math.min(1.35, Math.max(-1.35, lean)));
    const v = this.vessel;
    const surface = (x: number): number => Math.min(v.rim, Math.max(from, to - x * slope));
    let i = 0;
    for (let r = 0; r <= this.rings; r++)
      for (let s = 0; s <= this.seg; s++) {
        const a = (s / this.seg) * Math.PI * 2;
        const f = r / this.rings;
        // the side of the liquid follows the vessel's wall up to where the level surface meets it
        let y = from + (to - from) * f;
        let x = Math.cos(a) * v.radius(y);
        for (let k = 0; k < 2; k++) {
          y = from + (surface(x) - from) * f;
          x = Math.cos(a) * v.radius(y);
        }
        p.setXYZ(i++, x, y, Math.sin(a) * v.radius(y));
      }
    p.setXYZ(i++, 0, from, 0);
    p.setXYZ(i, 0, surface(0), 0);
    p.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }

  /** Fill a vessel that is tipped far over by `lean` radians about z, up to a level surface at height h above its origin. */
  tip(h: number, lean: number): void {
    this.from = this.to = -1;
    this.mesh.visible = true;
    const p = this.mesh.geometry.attributes.position as THREE.BufferAttribute;
    const v = this.vessel;
    const side = Math.sin(lean) < 0 ? 1 : -1;
    const [s, c] = [Math.abs(Math.sin(lean)), Math.cos(lean)];
    let i = 0;
    // on each ring, what lies above the surface is brought down to it
    const cut = (y: number, r: number): number => Math.min(r, Math.max(-r, -(h - y * c) / s));
    for (let k = 0; k <= this.rings; k++) {
      const y = v.floor + ((v.rim - v.floor) * k) / this.rings;
      const r = v.radius(y);
      const edge = cut(y, r);
      const half = Math.sqrt(r * r - edge * edge);
      for (let j = 0; j <= this.seg; j++) {
        const a = (j / this.seg) * Math.PI * 2;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        p.setXYZ(i++, side * Math.max(edge, x), y, x < edge ? Math.min(half, Math.max(-half, z)) : z);
      }
    }
    for (const y of [v.floor, v.rim]) p.setXYZ(i++, side * Math.max(0, cut(y, v.radius(y))), y, 0);
    p.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }

  /** Fill to a share (0 to 1) of what the vessel holds at height `full`. */
  setShare(share: number, full: number = this.vessel.rim, lean = 0): number {
    const y = levelOf(this.vessel, share, full);
    this.set(this.vessel.floor, share <= 0 ? this.vessel.floor : y, lean);
    return y;
  }

  get top(): number {
    return this.to;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** A stream of liquid (or a rod of light, or a thread) between two points: one round bar that is moved about. */
export class Stream {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private static up = new THREE.Vector3(0, 1, 0);
  private d = new THREE.Vector3();

  constructor(colour: THREE.ColorRepresentation, alpha = 0.7) {
    this.mesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: colour, transparent: alpha < 1, opacity: alpha, roughness: 0.1 }));
    this.mesh.renderOrder = 2;
    this.mesh.visible = false;
  }

  set(a: THREE.Vector3, b: THREE.Vector3, r: number): void {
    const len = this.d.copy(b).sub(a).length();
    this.mesh.visible = r > 0.0002 && len > 0.001;
    if (!this.mesh.visible) return;
    this.mesh.position.copy(a);
    this.mesh.quaternion.setFromUnitVectors(Stream.up, this.d.normalize());
    this.mesh.scale.set(r, len, r);
  }

  hide(): void {
    this.mesh.visible = false;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

const _m = new THREE.Matrix4();

/** Many small round things in one draw: drops, bubbles, grains, puffs of vapour. */
export class Specks {
  readonly mesh: THREE.InstancedMesh;
  private readonly material: THREE.MeshStandardMaterial;

  constructor(readonly count: number, colour: THREE.ColorRepresentation, alpha = 0.7, o: { detail?: number; order?: number; geometry?: THREE.BufferGeometry } = {}) {
    this.material = new THREE.MeshStandardMaterial({ color: colour, transparent: alpha < 1, opacity: alpha, roughness: 0.2, depthWrite: alpha >= 1 });
    this.mesh = new THREE.InstancedMesh(o.geometry ?? new THREE.SphereGeometry(1, 6 + (o.detail ?? 0) * 2, 4 + (o.detail ?? 0) * 2), this.material, count);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = o.order ?? 3;
    this.clear();
  }

  set(i: number, x: number, y: number, z: number, size: number, tall = 1): void {
    _m.makeScale(size, size * tall, size).setPosition(x, y, z);
    this.mesh.setMatrixAt(i, _m);
  }

  /** Call once a frame after the last `set`. */
  done(): void {
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  clear(): void {
    _m.makeScale(0, 0, 0);
    for (let i = 0; i < this.count; i++) this.mesh.setMatrixAt(i, _m);
    this.done();
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.mesh.dispose();
  }
}

/** Soft puffs of steam or vapour, drawn in one call. */
export class Vapour {
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private readonly map = glowTex(64, [[0, 'rgba(255,255,255,0.9)'], [0.45, 'rgba(255,255,255,0.45)'], [1, 'rgba(255,255,255,0)']]);

  constructor(readonly count: number, size: number, colour: THREE.ColorRepresentation = 0xffffff) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const c = new THREE.Color(colour);
    const a = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) a.set([c.r, c.g, c.b, 0], i * 4);
    g.setAttribute('color', new THREE.BufferAttribute(a, 4));
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ map: this.map, size, transparent: true, depthWrite: false, vertexColors: true, toneMapped: false }));
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    this.points.visible = false;
  }

  set(i: number, x: number, y: number, z: number, alpha: number): void {
    (this.points.geometry.attributes.position as THREE.BufferAttribute).setXYZ(i, x, y, z);
    (this.points.geometry.attributes.color as THREE.BufferAttribute).setW(i, alpha);
  }

  /** Call once a frame after the last `set`, with whether there is any vapour to show. */
  done(shown: boolean): void {
    this.points.visible = shown;
    if (!shown) return;
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }

  dispose(): void {
    this.points.removeFromParent();
    this.points.geometry.dispose();
    this.points.material.dispose();
    this.map.dispose();
  }
}

/**
 * A Bunsen flame. With the air hole open it is blue, with a paler blue cone inside; with the hole shut it is
 * tall, yellow and unsteady. Its origin is the mouth of the barrel.
 */
export class Flame {
  readonly object = new THREE.Group();
  private readonly blue: THREE.Mesh;
  private readonly cone: THREE.Mesh;
  private readonly yellow: THREE.Mesh;
  private readonly mats: THREE.MeshBasicMaterial[];
  private t = 0;

  constructor() {
    const drop = lathe([[0.016, 0], [0.026, 0.12], [0.025, 0.3], [0.016, 0.65], [0.006, 0.9], [0, 1]], 12);
    const core = lathe([[0.014, 0], [0.012, 0.25], [0, 1]], 10);
    const mat = (c: number, a: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: a, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    this.mats = [mat(0x3f6fe0, 0.55), mat(0x9fe0ff, 0.95), mat(0xffb52e, 0.9)];
    this.blue = new THREE.Mesh(drop, this.mats[0]);
    this.cone = new THREE.Mesh(core, this.mats[1]);
    this.yellow = new THREE.Mesh(drop, this.mats[2]);
    this.blue.renderOrder = 5;
    this.cone.renderOrder = 6;
    this.yellow.renderOrder = 5;
    this.object.add(this.blue, this.cone, this.yellow);
    this.object.visible = false;
  }

  /** gas: 0 (out) to 1. air: 0 (hole shut) to 1 (open). `room` is how far the flame may rise, in metres. */
  set(gas: number, air: number, dt: number, still = false, room = 0.085): void {
    this.object.visible = gas > 0.01;
    if (!this.object.visible) return;
    this.t += dt;
    const wave = still ? 0 : Math.sin(this.t * 23) * 0.04 + Math.sin(this.t * 37) * 0.03;
    const h = room * (0.45 + 0.75 * gas);
    const w = 0.75 + 0.35 * gas;
    this.blue.visible = this.cone.visible = air > 0.3;
    this.yellow.visible = air < 0.55;
    this.blue.scale.set(w, h * (1 + wave * 0.5), w);
    this.cone.scale.set(w * 0.8, h * 0.5, w * 0.8);
    this.yellow.scale.set(w * (1.15 + wave), h * 1.25 * (1 + wave * 2), w * (1.15 + wave));
    this.mats[0].opacity = 0.55 * Math.min(1, (air - 0.25) / 0.4);
    this.mats[1].opacity = 0.95 * Math.min(1, (air - 0.25) / 0.4);
    this.mats[2].opacity = 0.9 * Math.min(1, Math.max(0, (0.6 - air) / 0.35));
  }

  dispose(): void {
    this.object.removeFromParent();
    this.blue.geometry.dispose();
    this.cone.geometry.dispose();
    for (const m of this.mats) m.dispose();
  }
}

/**
 * The screen that rises out of the back of the bench when an experiment starts and goes down again after it, so
 * that the laboratory stays open to look across. Glass shows up against it, and the station draws its figures on it.
 */
export class BenchScreen {
  readonly object = new THREE.Group();
  readonly g: CanvasRenderingContext2D;
  /** pixels */
  readonly w: number;
  readonly h: number;
  private readonly map: THREE.CanvasTexture;
  private readonly face: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly frame: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private up = 0;

  /** width and height in metres; its foot is on the bench top, `z` behind the middle of the bench */
  constructor(readonly width = 2.16, readonly height = 1, readonly z = -0.5, readonly px = 560) {
    const canvas = document.createElement('canvas');
    this.w = canvas.width = Math.round(width * px);
    this.h = canvas.height = Math.round(height * px);
    this.g = canvas.getContext('2d')!;
    this.map = new THREE.CanvasTexture(canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.map.anisotropy = 8;
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: this.map, toneMapped: false }));
    const t = 0.022;
    this.frame = new THREE.Mesh(
      merge([
        place(new THREE.BoxGeometry(width + t * 2, height, 0.02), 0, 0, -0.012),
        place(new THREE.BoxGeometry(width + t * 2, t, 0.03), 0, height / 2 + t / 2, 0),
        place(new THREE.BoxGeometry(t, height, 0.03), -width / 2 - t / 2, 0, 0),
        place(new THREE.BoxGeometry(t, height, 0.03), width / 2 + t / 2, 0, 0),
      ]),
      new THREE.MeshStandardMaterial({ color: 0x4c5560, roughness: 0.5, metalness: 0.4 }),
    );
    this.object.add(this.frame, this.face);
    this.rise(0);
  }

  /** x of a pixel column and y of a pixel row, in the exhibit's own space, and the other way round */
  col(x: number): number {
    return (x / this.width + 0.5) * this.w;
  }
  row(y: number): number {
    return (1 - (y - BENCH) / this.height) * this.h;
  }

  rise(dt: number, atOnce = false): void {
    this.up = atOnce ? 1 : Math.min(1, this.up + dt / 0.7);
    const e = 1 - (1 - this.up) ** 3;
    this.object.position.set(0, BENCH + this.height * (e - 0.5) - 0.03 * (1 - e), this.z);
    this.object.visible = this.up > 0;
  }

  refresh(): void {
    this.map.needsUpdate = true;
  }

  dispose(): void {
    this.object.removeFromParent();
    this.face.geometry.dispose();
    this.face.material.dispose();
    this.frame.geometry.dispose();
    this.frame.material.dispose();
    this.map.dispose();
  }
}

const HEAD = '"Bricolage Grotesque", "Arial Black", system-ui, sans-serif';
const TEXT = '"Atkinson Hyperlegible Next", system-ui, sans-serif';

/** A small printed card: a name the student hangs on something, or a note beside it. */
export class Card {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

  constructor(lines: string[], w: number, h: number, o: { back?: string; ink?: string } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * 1300);
    canvas.height = Math.round(h * 1300);
    const c = canvas.getContext('2d')!;
    c.fillStyle = o.back ?? '#fffdf3';
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.strokeStyle = o.ink ?? '#33287a';
    c.lineWidth = 6;
    c.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);
    c.fillStyle = o.ink ?? '#33287a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    paintStack(c, lines, { w: canvas.width, h: canvas.height, max: 0.92, size: 0.62, at: 0.54, font: (i, size) => `${i ? 700 : 800} ${size}px ${i ? TEXT : HEAD}` });
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.map?.dispose();
    this.mesh.material.dispose();
  }
}

/** Writing on a bench screen: the pale background, a panel, and text that wraps. Sizes are in the screen's pixels. */
export const ink = {
  head: HEAD,
  text: TEXT,
  dark: '#14213a',
  clear(s: BenchScreen): void {
    const g = s.g;
    const grade = g.createLinearGradient(0, 0, 0, s.h);
    grade.addColorStop(0, '#cddbe3');
    grade.addColorStop(1, '#b3c6d1');
    g.fillStyle = grade;
    g.fillRect(0, 0, s.w, s.h);
  },
  /** a white panel with a coloured heading; returns nothing, draws from x, y with width w and height h */
  panel(s: BenchScreen, x: number, y: number, w: number, h: number, title: string, colour = '#5b49b5'): void {
    const g = s.g;
    g.fillStyle = '#fbfcfd';
    g.beginPath();
    g.roundRect(x, y, w, h, 14);
    g.fill();
    g.fillStyle = colour;
    g.beginPath();
    g.roundRect(x, y, w, 44, [14, 14, 0, 0]);
    g.fill();
    g.fillStyle = '#ffffff';
    g.font = `800 27px ${HEAD}`;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    fitText(g, title, x + 16, y + 24, w - 32);
  },
  /** text that wraps at `width`; returns the y of the line after it */
  lines(s: BenchScreen, text: string, x: number, y: number, width: number, size = 28, o: { bold?: boolean; colour?: string } = {}): number {
    const g = s.g;
    g.font = `${o.bold ? 700 : 600} ${size}px ${TEXT}`;
    g.fillStyle = o.colour ?? '#14213a';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    let row = '';
    for (const word of text.split(' ')) {
      const next = row ? `${row} ${word}` : word;
      if (row && g.measureText(next).width > width) {
        g.fillText(row, x, y);
        y += size * 1.24;
        row = word;
      } else row = next;
    }
    if (row) g.fillText(row, x, y);
    return y + size * 1.24;
  },
  /** a white sheet to draw on */
  sheet(s: BenchScreen, x: number, y: number, w: number, h: number): void {
    s.g.fillStyle = '#fbfcfd';
    s.g.beginPath();
    s.g.roundRect(x, y, w, h, 14);
    s.g.fill();
  },
  /** a close-up of a thermometer's scale round its reading, 1 °C to a mark */
  scale(s: BenchScreen, x: number, y: number, w: number, h: number, reading: number): void {
    const g = s.g;
    const step = 13;
    const centre = Math.min(106, Math.max(4, reading));
    const Y = (c: number) => y + h / 2 - (c - centre) * step;
    g.save();
    g.beginPath();
    g.roundRect(x, y, w, h, 10);
    g.clip();
    g.fillStyle = '#e8f1f6';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#ffffff';
    g.fillRect(x + 26, y, 34, h);
    g.fillStyle = '#c4202c';
    g.fillRect(x + 36, Y(reading), 14, Math.max(0, y + h - Y(reading)));
    g.fillStyle = '#14213a';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.font = `700 25px ${TEXT}`;
    const span = Math.ceil(h / 2 / step) + 1;
    for (let c = Math.ceil(centre - span); c <= centre + span; c++) {
      const five = c % 5 === 0;
      g.fillRect(x + 62, Y(c) - 1.2, five ? 26 : 14, 2.4);
      // a number that would be cut by the edge of the close-up is left out
      if (five && Y(c) > y + 14 && Y(c) < y + h - 14) g.fillText(`${c} °C`, x + 94, Y(c));
    }
    g.restore();
  },
  /** temperature (0 to 120 °C) against time: readings one every `every` seconds, with lines at some temperatures */
  graph(s: BenchScreen, x: number, y: number, w: number, h: number, readings: readonly number[], every: number, span: number, marks: number[]): void {
    const g = s.g;
    const T = (c: number) => y + h - (h * c) / 120;
    g.fillStyle = '#14213a';
    g.strokeStyle = '#14213a';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, y + h);
    g.lineTo(x + w, y + h);
    g.stroke();
    g.font = `700 22px ${TEXT}`;
    g.textBaseline = 'middle';
    g.textAlign = 'right';
    for (const c of [0, ...marks]) g.fillText(`${c}`, x - 8, T(c));
    g.strokeStyle = '#8796a3';
    g.lineWidth = 2;
    g.setLineDash([8, 7]);
    for (const c of marks) {
      if (marks.length > 1 || c >= 100) {
        g.beginPath();
        g.moveTo(x, T(c));
        g.lineTo(x + w, T(c));
        g.stroke();
      }
    }
    g.setLineDash([]);
    g.textAlign = 'left';
    g.fillText('°C', x + 8, y + 2);
    g.textAlign = 'right';
    g.fillText('time', x + w, y + h + 19);
    const long = Math.max(span, readings.length * every);
    g.strokeStyle = '#c4202c';
    g.lineWidth = 4;
    g.beginPath();
    readings.forEach((c, i) => g[i ? 'lineTo' : 'moveTo'](x + (w * i * every) / long, T(c)));
    g.stroke();
  },
} as const;

/** The bench's gas tap: a pillar with an outlet towards -x. Its lever is a part of its own (`gasLever`). */
export const gasTap = (): Shape => ({
  solid: [cyl(0.026, 0.034, 0.012, 0, 0, 0, 0xc49a2a, 14), cyl(0.013, 0.013, 0.075, 0, 0.012, 0, 0xd8a31c, 12), tint(new THREE.SphereGeometry(0.02, 12, 8).translate(0, 0.092, 0), 0xd8a31c), tint(rod([0, 0.092, 0], [-0.06, 0.092, 0], 0.009, 8, 0.007), 0xd8a31c)],
});
/** The lever, upright (shut) about its own middle; turned to lie along the outlet it is open. */
export const gasLever = (): Shape => ({ solid: [box(0.022, 0.13, 0.014, 0, 0, 0.026, 0xf2c230), tint(place(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 12), 0, 0, 0.018, Math.PI / 2), 0xc49a2a)] });
/** height of the lever's pin above the bench */
export const TAP_PIN = 0.092;

/** What a vessel tipped by `lean` radians holds below a level surface at height h above its origin, in m³. */
export function tippedVolume(v: Vessel, lean: number, h: number): number {
  const [s, c] = [Math.max(1e-3, Math.abs(Math.sin(lean))), Math.cos(lean)];
  const n = 32;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const y = v.floor + ((v.rim - v.floor) * (i + 0.5)) / n;
    const r = v.radius(y);
    const q = Math.min(1, Math.max(-1, -(h - y * c) / (s * r)));
    sum += r * r * (Math.acos(q) - q * Math.sqrt(1 - q * q));
  }
  return (sum * (v.rim - v.floor)) / n;
}
/** The height of the lowest point of its rim, above its origin, when it is tipped by `lean`. */
export const lipOf = (v: Vessel, lean: number): number => v.rim * Math.cos(lean) - v.radius(v.rim) * Math.abs(Math.sin(lean));
/** The level at which it holds a volume in m³ while it is tipped by `lean`. */
export function tippedLevel(v: Vessel, lean: number, volume: number): number {
  let [low, high] = [-0.6, 0.6];
  for (let i = 0; i < 18; i++) {
    const mid = (low + high) / 2;
    if (tippedVolume(v, lean, mid) < volume) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

/* ------------------------------------------------------------------ the separating funnel */

/** A pear-shaped separating funnel. Its origin is the middle of its tap; the stem hangs below it. */
export const SEPARATOR: Vessel & { stem: number; top: number } = {
  floor: 0.018,
  rim: 0.4,
  stem: 0.14,
  top: 0.42,
  radius: (y) => ramp(y, [[0.0095, 0.018], [0.014, 0.045], [0.098, 0.205], [0.108, 0.245], [0.1, 0.285], [0.034, 0.355], [0.026, 0.4]]),
};
export function separatingFunnel(): Shape {
  const S = SEPARATOR;
  return {
    solid: [tint(place(new THREE.CylinderGeometry(0.0135, 0.0135, 0.05, 14), 0, 0, 0, Math.PI / 2), 0xe9eef1)],
    clear: [
      glassy(lathe([[0.0105, -S.stem], [0.0105, -0.012]], 12)),
      glassy(lathe([[0.0125, 0.012], [0.017, 0.045], [0.102, 0.205], [0.1125, 0.245], [0.104, 0.287], [0.037, 0.357], [0.029, 0.375], [0.029, S.top - 0.008], [0.034, S.top]], 26)),
      glassy(place(new THREE.CylinderGeometry(0.019, 0.019, 0.036, 14, 1, true), 0, 0, 0, Math.PI / 2)),
    ],
  };
}
/** The key of its tap, lying across the stem (shut) about its own middle. Turned upright, along the stem, it is open. */
export const tapKey = (): Shape => ({ solid: [box(0.085, 0.019, 0.013, 0, 0, 0.036, 0x2e6fd0), tint(place(new THREE.CylinderGeometry(0.0145, 0.0145, 0.02, 14), 0, 0, 0.03, Math.PI / 2), 0x255bb0)] });
/** The funnel's stopper. Its origin is the level of the neck's rim. */
export const glassStopper = (): Shape => ({ solid: [cyl(0.0265, 0.023, 0.04, 0, -0.036, 0, 0xd9e6ec, 16), cyl(0.034, 0.034, 0.012, 0, 0.003, 0, 0x2e6fd0, 16), cyl(0.013, 0.02, 0.018, 0, 0.015, 0, 0x2e6fd0, 12)] });

/* ------------------------------------------------------------------ for the distillations */

/** A glass tube along a bent line. */
export const glassPipe = (points: V3[], r: number): THREE.BufferGeometry => {
  const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.4);
  return glassy(new THREE.TubeGeometry(path, (points.length - 1) * 6, r, 9, false));
};

/**
 * A Liebig condenser with its delivery bend. Its origin is the middle of its upper end and it lies along +x: turn it
 * by `-slope` about z to hang it. Lengths along it are from its upper end.
 */
export const CONDENSER = { length: 0.74, tube: 0.013, jacket: { r: 0.036, from: 0.075, to: 0.615 }, lowAt: 0.55, highAt: 0.14, nipple: 0.078 } as const;
/** Once it hangs at a slope: where a point along it (and off its axis) is, across and up from its upper end. */
export const hang = (slope: number, along: number, off = 0): [number, number] => [along * Math.cos(slope) + off * Math.sin(slope), -along * Math.sin(slope) + off * Math.cos(slope)];
/** The tips of its two water inlets, and where the drops fall from. */
export const hung = (slope: number) => ({ slope, low: hang(slope, CONDENSER.lowAt, -CONDENSER.nipple), high: hang(slope, CONDENSER.highAt, CONDENSER.nipple), tip: hang(slope, CONDENSER.length + 0.05, -0.1) });
export function condenser(): Shape {
  const C = CONDENSER;
  const along = (g: THREE.BufferGeometry) => g.rotateZ(-Math.PI / 2);
  const j = C.jacket;
  return {
    clear: [
      glassy(along(lathe([[C.tube, 0], [C.tube, C.length - 0.02]], 14))),
      glassy(along(lathe([[C.tube, j.from], [j.r * 0.8, j.from + 0.006], [j.r, j.from + 0.022], [j.r, j.to - 0.022], [j.r * 0.8, j.to - 0.006], [C.tube, j.to]], 20))),
      glassy(rod([C.highAt, j.r - 0.004, 0], [C.highAt, C.nipple, 0], 0.009, 10)),
      glassy(rod([C.lowAt, -j.r + 0.004, 0], [C.lowAt, -C.nipple, 0], 0.009, 10)),
      glassPipe([[C.length - 0.025, 0, 0], [C.length + 0.02, -0.006, 0], [C.length + 0.034, -0.045, 0], [C.length + 0.05, -0.1, 0]], C.tube),
    ],
  };
}

/** The side arm of a distilling flask or still head: from a neck's wall down a slope to where a condenser begins. */
export const sideArm = (from: V3, to: V3): Shape => ({ clear: [glassy(rod(from, to, 0.0145, 12))] });

/** A thermometer. Its origin is the middle of its bulb. The thread is drawn by a `Stream` between `zero` and `top`. */
export const THERMOMETER = { length: 0.4, zero: 0.055, top: 0.365, max: 110 } as const;
export const threadAt = (celsius: number): number => THERMOMETER.zero + ((THERMOMETER.top - THERMOMETER.zero) * Math.min(THERMOMETER.max, Math.max(0, celsius))) / THERMOMETER.max;
export function thermometer(): Shape {
  const T = THERMOMETER;
  const marks: THREE.BufferGeometry[] = [];
  for (let c = 0; c <= T.max; c += 10) marks.push(box(c % 50 ? 0.006 : 0.011, 0.0022, 0.0015, c % 50 ? 0.005 : 0.0025, threadAt(c), 0.0088, 0x14213a));
  return {
    solid: [tint(new THREE.SphereGeometry(0.0125, 14, 10), 0xc4202c), tint(rod([0, 0.008, 0], [0, T.zero, 0], 0.0035, 6), 0xc4202c), ...marks],
    clear: [glassy(lathe([[0, -0.016], [0.0145, -0.004], [0.0145, 0.008], [0.0088, 0.022], [0.0088, T.length - 0.006], [0, T.length]], 12), 0xdfeaf0, 0.32)],
  };
}
/** A rubber stopper that a thermometer goes through. Its origin is the level of the neck's rim. */
export const stopper = (r: number): Shape => ({ solid: [cyl(r * 1.18, r * 0.94, 0.05, 0, -0.028, 0, 0x8c4a35, 16)] });

/**
 * A fractionating column packed with glass beads, with its head: a neck for the thermometer and a side arm down to
 * the condenser. Its origin is where it sits on the flask's rim. `out` is where the condenser begins.
 */
export const COLUMN = (() => {
  const slope = Math.PI / 6;
  return { slope, r: 0.044, from: 0.045, to: 0.315, arm: 0.4, rim: 0.47, neck: 0.028, out: [0.16, 0.4 - 0.16 * Math.tan(slope)] as [number, number] } as const;
})();
export function column(): Shape {
  const C = COLUMN;
  const beads: THREE.BufferGeometry[] = [];
  let k = 0;
  for (let y = C.from + 0.012; y < C.to - 0.004; y += 0.0195, k++)
    for (let i = 0; i < 8; i++) {
      const w = (i / 7) * Math.PI * 2 + k * 0.45;
      const q = i === 7 ? 0 : 0.03;
      beads.push(glassy(place(new THREE.IcosahedronGeometry(0.0125, 0), Math.cos(w) * q, y, Math.sin(w) * q), 0xc4dde8, 0.3));
    }
  return {
    clear: [
      glassy(lathe([[0.019, -0.045], [0.022, 0], [0.024, 0.02], [C.r, C.from], [C.r, C.to], [C.neck, C.to + 0.03], [C.neck, C.rim - 0.01], [C.neck + 0.005, C.rim]], 22)),
      glassy(rod([C.neck * 0.8, C.arm + 0.002 - C.neck * 0.45, 0], [C.out[0] + 0.012, C.out[1] - 0.007, 0], 0.0145, 12)),
      ...beads,
    ],
  };
}

/** The collar of a burner's air hole. Turned to `COLLAR_SHUT` about y it covers the hole; its little lever shows where it is. */
export const COLLAR_SHUT = -1.35;
export const airCollar = (): Shape => ({
  solid: [tint(place(new THREE.CylinderGeometry(0.0225, 0.0225, 0.034, 18, 1, true, 0.52, Math.PI * 2 - 1.04), 0, BURNER.hole, 0), 0x6d7681), tint(rod([0.021, BURNER.hole, 0], [0.066, BURNER.hole, 0], 0.0055, 8), 0xd6d9dd), tint(place(new THREE.SphereGeometry(0.0105, 10, 8), 0.068, BURNER.hole, 0), 0x2b3037)],
});

/** A hose from one end to the other that can be moved about while it runs. */
export class Hose {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private readonly seg = 7;
  private readonly was = new Float32Array(12).fill(NaN);
  private readonly p = new THREE.Vector3();
  private readonly t = new THREE.Vector3();
  private readonly u = new THREE.Vector3();
  private readonly v = new THREE.Vector3();

  constructor(private readonly r: number, colour: THREE.ColorRepresentation, private readonly n = 22) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * (this.seg + 1) * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((n + 1) * (this.seg + 1) * 3), 3));
    const index: number[] = [];
    const at = (i: number, k: number) => i * (this.seg + 1) + k;
    for (let i = 0; i < n; i++) for (let k = 0; k < this.seg; k++) index.push(at(i, k), at(i, k + 1), at(i + 1, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k));
    g.setIndex(index);
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: colour, roughness: 0.6, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false;
  }

  /** A smooth curve that leaves `a` towards `a2` and arrives at `b` from `b2`. */
  set(a: THREE.Vector3, a2: THREE.Vector3, b2: THREE.Vector3, b: THREE.Vector3): void {
    const now = [a.x, a.y, a.z, a2.x, a2.y, a2.z, b2.x, b2.y, b2.z, b.x, b.y, b.z];
    if (now.every((x, i) => Math.abs(x - this.was[i]) < 1e-5)) return;
    this.was.set(now);
    const pos = this.mesh.geometry.attributes.position as THREE.BufferAttribute;
    const nor = this.mesh.geometry.attributes.normal as THREE.BufferAttribute;
    let k = 0;
    for (let i = 0; i <= this.n; i++) {
      const f = i / this.n;
      const e = 1 - f;
      this.p.set(0, 0, 0).addScaledVector(a, e * e * e).addScaledVector(a2, 3 * e * e * f).addScaledVector(b2, 3 * e * f * f).addScaledVector(b, f * f * f);
      this.t.set(0, 0, 0).addScaledVector(a, -3 * e * e).addScaledVector(a2, 3 * e * e - 6 * e * f).addScaledVector(b2, 6 * e * f - 3 * f * f).addScaledVector(b, 3 * f * f).normalize();
      this.u.set(0, 0, 1).cross(this.t);
      if (this.u.lengthSq() < 1e-4) this.u.set(1, 0, 0).cross(this.t);
      this.u.normalize();
      this.v.copy(this.t).cross(this.u);
      for (let j = 0; j <= this.seg; j++) {
        const w = (j / this.seg) * Math.PI * 2;
        const [c, d] = [Math.cos(w), Math.sin(w)];
        const [x, y, z] = [this.u.x * c + this.v.x * d, this.u.y * c + this.v.y * d, this.u.z * c + this.v.z * d];
        nor.setXYZ(k, x, y, z);
        pos.setXYZ(k++, this.p.x + x * this.r, this.p.y + y * this.r, this.p.z + z * this.r);
      }
    }
    pos.needsUpdate = nor.needsUpdate = true;
    this.mesh.geometry.computeBoundingBox();
    this.mesh.geometry.computeBoundingSphere();
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** Water that fills a condenser's jacket: all of it, or only a thin run along its lower side. In the condenser's space. */
export class Jacket {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private full = 0;

  constructor(colour: THREE.ColorRepresentation) {
    const j = CONDENSER.jacket;
    const g = new THREE.CylinderGeometry(1, 1, j.to - j.from - 0.03, 18, 1).rotateZ(-Math.PI / 2);
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: colour, transparent: true, opacity: 0.5, roughness: 0.15, depthWrite: false }));
    this.mesh.position.x = (j.from + j.to) / 2;
    this.mesh.renderOrder = 2;
    this.mesh.visible = false;
  }

  /** share of the jacket that is full, 0 to 1; it moves there smoothly */
  set(share: number, dt: number): void {
    this.full += (share - this.full) * (1 - Math.exp(-3 * dt));
    this.mesh.visible = this.full > 0.02;
    const r = CONDENSER.jacket.r * 0.94;
    this.mesh.scale.set(1, r * Math.max(0.05, this.full), r * (0.6 + 0.4 * this.full));
    this.mesh.position.y = -r * (1 - this.full);
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** Put the solid pieces of a part into one of the hall's batches (for what never moves). Each piece keeps its colour. */
export function intoBatch(batch: { add(g: THREE.BufferGeometry, colour: THREE.ColorRepresentation): unknown }, w: Shape): void {
  const c = new THREE.Color();
  for (const g of w.solid ?? []) {
    const a = g.attributes.color;
    c.setRGB(a.getX(0), a.getY(0), a.getZ(0));
    g.deleteAttribute('color');
    batch.add(g, c.clone());
    g.dispose();
  }
}
