// Pieces the three adaptation benches share: the bench itself with its rails, bent tubes for roots and stems, and
// the look of their screens.
import * as THREE from 'three';
import { boxCollider } from '../../core/geo';
import type { Handle, Hands } from '../../stations/hands';
import type { V } from './creatures';
import type { ExhibitKit } from '../hall';
import { line, type Align } from './signs';

export const TIMBER = { top: 0x8a7352, leg: 0x6b583f, rail: 0x7b674b } as const;

/** A timber bench w wide and d deep, its back edge at z = back, with the boardwalk's rail carried on to either side of it. */
export function bench(kit: ExhibitKit, w: number, d: number, top: number, back: number): void {
  const z = back + d / 2;
  kit.timber.box(w, 0.06, d, 0, top - 0.03, z, TIMBER.top);
  for (const x of [-w / 2 + 0.07, w / 2 - 0.07]) for (const e of [back + 0.08, back + d - 0.08]) kit.timber.box(0.09, top - 0.06, 0.09, x, (top - 0.06) / 2, e, TIMBER.leg);
  kit.timber.box(w - 0.14, 0.2, 0.04, 0, top - 0.17, back + d - 0.05, TIMBER.leg);
  kit.timber.box(w - 0.14, 0.04, d - 0.2, 0, 0.28, z, TIMBER.leg);
  kit.colliders.push(boxCollider(0, 0.75, z, w + 0.04, 1.5, d + 0.02));
  // the bay is 3.7 m wide where the rail stops for the exhibit
  const end = 1.82;
  const from = w / 2 - 0.02;
  if (end - from > 0.06)
    for (const k of [-1, 1]) {
      kit.timber.box(0.1, 1.1, 0.1, k * end, 0.55, back + 0.04, TIMBER.rail);
      kit.timber.box(end - from + 0.04, 0.06, 0.14, (k * (end + from)) / 2, 1.12, back + 0.04, TIMBER.top);
      for (const y of [0.74, 0.36]) kit.timber.box(end - from, 0.07, 0.05, (k * (end + from)) / 2, y, back + 0.04, TIMBER.rail);
    }
  kit.colliders.push(boxCollider(0, 0.75, back + 0.04, 3.86, 1.5, 0.16));
}

/** A bent tube through these points, r0 thick at its start and r1 at its end. */
export function tube(points: V[], r0: number, r1: number, sides = 6, steps = points.length * 2): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const g = new THREE.TubeGeometry(curve, steps, 1, sides, false);
  const p = g.attributes.position;
  const at = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    curve.getPointAt(i / steps, at);
    // the ends are drawn to a point, so nobody looks into an open tube
    const r = (r0 + ((r1 - r0) * i) / steps) * (i === steps ? 0.05 : 1);
    for (let k = 0; k <= sides; k++) {
      const n = i * (sides + 1) + k;
      p.setXYZ(n, at.x + (p.getX(n) - at.x) * r, at.y + (p.getY(n) - at.y) * r, at.z + (p.getZ(n) - at.z) * r);
    }
  }
  g.computeVertexNormals();
  return g;
}

/** A leaf blade lying in the xy plane, its stalk at the origin and its tip along +y, slightly folded along the midrib. */
export function leafBlade(long: number, wide: number, fold = 0.18): THREE.BufferGeometry {
  const pos: number[] = [];
  const N = 9;
  const half = (t: number): number => (wide / 2) * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(t, 0.82))), 0.72);
  for (let i = 0; i < N; i++) {
    const a = i / N;
    const b = (i + 1) / N;
    for (const s of [-1, 1]) {
      const [xa, xb] = [half(a) * s, half(b) * s];
      const [za, zb] = [Math.abs(xa) * fold, Math.abs(xb) * fold];
      const q: V[] = [[0, a * long, 0], [xa, a * long, za], [xb, b * long, zb], [0, b * long, 0]];
      const order = s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (const k of order) pos.push(...q[k]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

/** Something to push, slide or carry in the exhibit's own space: the pointer's ray brought into it. */
export class LocalRay {
  private readonly inverse = new THREE.Matrix4();
  private readonly ray = new THREE.Ray();
  private readonly plane = new THREE.Plane();
  private readonly hit = new THREE.Vector3();
  constructor(private readonly root: THREE.Object3D) {}
  /** where the pointer is on the upright plane at this z, in the exhibit's space */
  onZ(world: THREE.Ray, z: number): THREE.Vector3 | null {
    this.root.updateWorldMatrix(true, false);
    this.ray.copy(world).applyMatrix4(this.inverse.copy(this.root.matrixWorld).invert());
    this.plane.set(new THREE.Vector3(0, 0, 1), -z);
    return this.ray.intersectPlane(this.plane, this.hit);
  }
}

/* ---- screens ---- */
export const SCREEN = { back: '#10201a', panel: '#1b3229', paper: '#f4efdf', ink: '#1f2a1c', soft: '#9fc0b1', lit: '#7fe0a0', gold: '#ffd66b', red: '#ff8f7a', blue: '#7fc4ff' } as const;
type C = CanvasRenderingContext2D;
/** one line of text on a screen, made smaller if it would not fit */
export const text = (c: C, s: string, x: number, y: number, size: number, max: number, colour: string, o: { align?: Align; weight?: number; title?: boolean } = {}): number => line(c, s, x, y, { size, max, colour, ...o });

/** Take the glowing ring off a handle once the thing has been used, by hand or by its button. */
export function unhint(hands: Hands, handle: Handle): Handle {
  if (!handle.hint) return handle;
  hands.remove(handle);
  return hands.add({ ...handle, hint: false });
}
