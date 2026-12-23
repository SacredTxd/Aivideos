// Many small moving things drawn as one: each part of an exhibit keeps its own place, colour and visibility, and
// all of them together are a single draw call (a BatchedMesh). The hands-on tools find a part by a ghost box.
import * as THREE from 'three';
import { merge, tint } from '../../core/geo';

export type Piece = [THREE.BufferGeometry, THREE.ColorRepresentation];

/** One shape from tinted pieces, ready for `Parts`. */
export function shape(pieces: Piece[]): THREE.BufferGeometry {
  const list = pieces.map(([g, c]) => tint(g.index ? g.toNonIndexed() : g, c));
  const out = merge(list);
  for (const g of list) g.dispose();
  for (const [g] of pieces) g.dispose();
  return out;
}

const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _e = new THREE.Euler();
const _c = new THREE.Color();

export class Parts<K extends string> {
  readonly mesh: THREE.BatchedMesh;
  private ids = {} as Record<K, number>;

  /** `parts` names each part and gives its shape; the same shape may be given to several parts. */
  constructor(name: string, parts: Record<K, THREE.BufferGeometry>, readonly material: THREE.Material) {
    const keys = Object.keys(parts) as K[];
    const shapes = [...new Set(keys.map((k) => parts[k]))];
    this.mesh = new THREE.BatchedMesh(keys.length, shapes.reduce((n, g) => n + g.attributes.position.count, 0), 0, material);
    this.mesh.name = name;
    const at = new Map(shapes.map((g) => [g, this.mesh.addGeometry(g)]));
    for (const k of keys) {
      this.ids[k] = this.mesh.addInstance(at.get(parts[k])!);
      this.mesh.setMatrixAt(this.ids[k], _m.identity());
      this.mesh.setColorAt(this.ids[k], _c.setHex(0xffffff));
    }
    for (const g of shapes) g.dispose();
    this.mesh.frustumCulled = false;
    this.mesh.perObjectFrustumCulled = false;
    this.mesh.sortObjects = false;
    this.mesh.receiveShadow = true;
  }

  /** place, turn (XYZ Euler angles) and size of a part */
  pose(k: K, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s: number | [number, number, number] = 1): void {
    if (Array.isArray(s)) _s.set(s[0], s[1], s[2]);
    else _s.setScalar(s);
    this.mesh.setMatrixAt(this.ids[k], _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s));
  }
  put(k: K, m: THREE.Matrix4): void {
    this.mesh.setMatrixAt(this.ids[k], m);
  }
  show(k: K, on: boolean): void {
    this.mesh.setVisibleAt(this.ids[k], on);
  }
  colour(k: K, c: THREE.ColorRepresentation): void {
    this.mesh.setColorAt(this.ids[k], _c.set(c));
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.dispose();
    this.material.dispose();
  }
}

/** Of several things that can be taken hold of, the one whose middle lies nearest to the pointer's ray: a finger covers more than one of them on a small screen. */
export function nearest<K extends string | number>(ray: THREE.Ray, things: readonly (readonly [K, THREE.Object3D])[]): K | null {
  const at = new THREE.Vector3();
  let best: K | null = null;
  let d = Infinity;
  for (const [k, o] of things) {
    const far = ray.distanceToPoint(o.getWorldPosition(at));
    if (far < d) {
      d = far;
      best = k;
    }
  }
  return best;
}
