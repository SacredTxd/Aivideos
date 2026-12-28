// One mesh with many moving parts, for the exhibits inside the body: the handles, levers and gauges of an exhibit are
// drawn in a single draw call, and each part is moved by hand here instead of being a mesh of its own.
import * as THREE from 'three';
import { tint } from '../../core/geo';

/** what a part is made of: geometries written about the part's own origin, each with its colour */
export type Piece = [geometry: THREE.BufferGeometry, colour: THREE.ColorRepresentation];

const NONE = new THREE.Matrix4().makeScale(0, 0, 0);

export class Puppet {
  readonly mesh: THREE.Mesh;
  private readonly from = new Map<string, { start: number; count: number }>();
  private readonly base: Float32Array;
  private readonly baseNormals: Float32Array;
  /** the colours as they were built, once a part has been given another */
  private colours: Float32Array | null = null;
  private readonly shade = new THREE.Color();
  private readonly normal = new THREE.Matrix3();
  private readonly v = new THREE.Vector3();
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3();

  constructor(name: string, parts: Record<string, Piece[]>, private material: THREE.Material) {
    const pos: number[] = [];
    const nor: number[] = [];
    const col: number[] = [];
    for (const [id, pieces] of Object.entries(parts)) {
      const start = pos.length / 3;
      for (const [geometry, colour] of pieces) {
        const g = geometry.index ? geometry.toNonIndexed() : geometry;
        if (!g.attributes.normal) g.computeVertexNormals();
        if (!g.attributes.color) tint(g, colour);
        // (one by one: a long list handed to push() at once can overflow the stack)
        for (const [list, attribute] of [[pos, g.attributes.position], [nor, g.attributes.normal], [col, g.attributes.color]] as const) for (const x of attribute.array as Float32Array) list.push(x);
        g.dispose();
        geometry.dispose();
      }
      this.from.set(id, { start, count: pos.length / 3 - start });
    }
    this.base = Float32Array.from(pos);
    this.baseNormals = Float32Array.from(nor);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.name = name;
    // the parts move, so its bounds are not kept: the exhibit is switched off as a whole when it is far away
    this.mesh.frustumCulled = false;
  }

  private range(id: string): { start: number; count: number } {
    const r = this.from.get(id);
    if (!r) throw new Error(`The puppet ${this.mesh.name} has no part called ${id}`);
    return r;
  }

  private touch(): void {
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.normal.needsUpdate = true;
  }

  /** Stand a part where a matrix puts it. */
  place(id: string, matrix: THREE.Matrix4): void {
    const { start, count } = this.range(id);
    const pos = this.mesh.geometry.attributes.position.array as Float32Array;
    const nor = this.mesh.geometry.attributes.normal.array as Float32Array;
    this.normal.getNormalMatrix(matrix);
    for (let i = start * 3; i < (start + count) * 3; i += 3) {
      this.v.fromArray(this.base, i).applyMatrix4(matrix).toArray(pos, i);
      this.v.fromArray(this.baseNormals, i).applyMatrix3(this.normal).normalize().toArray(nor, i);
    }
    this.touch();
  }

  /** Stand a part somewhere, turned by angles in radians and scaled. */
  at(id: string, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx): void {
    this.place(id, this.m.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e.set(rx, ry, rz)), this.s.set(sx, sy, sz)));
  }

  hide(id: string): void {
    this.place(id, NONE);
  }

  /** Move every point of a part by a rule of its own. `point` gets the point as it was built, and changes it (and its normal) in place. */
  bend(id: string, point: (p: THREE.Vector3, n: THREE.Vector3) => void): void {
    const { start, count } = this.range(id);
    const pos = this.mesh.geometry.attributes.position.array as Float32Array;
    const nor = this.mesh.geometry.attributes.normal.array as Float32Array;
    for (let i = start * 3; i < (start + count) * 3; i += 3) {
      this.v.fromArray(this.base, i);
      this.p.fromArray(this.baseNormals, i);
      point(this.v, this.p);
      this.v.toArray(pos, i);
      this.p.toArray(nor, i);
    }
    this.touch();
  }

  /** Give a part another colour: every colour it was built with is multiplied by this one. */
  tint(id: string, colour: THREE.ColorRepresentation): void {
    const { start, count } = this.range(id);
    const now = this.mesh.geometry.attributes.color as THREE.BufferAttribute;
    const col = now.array as Float32Array;
    this.colours ??= col.slice();
    this.shade.set(colour);
    for (let i = start * 3; i < (start + count) * 3; i += 3) {
      col[i] = this.colours[i] * this.shade.r;
      col[i + 1] = this.colours[i + 1] * this.shade.g;
      col[i + 2] = this.colours[i + 2] * this.shade.b;
    }
    now.needsUpdate = true;
  }

  get triangles(): number {
    return this.base.length / 9;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}

/** An unseen box that follows a part, for the hand to find. It is never drawn. */
export function grip(w: number, h: number, d: number): THREE.Mesh {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }));
}
