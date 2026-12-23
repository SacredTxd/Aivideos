// The loose things of an exhibit (strips, tongs, jugs, arrows that turn) drawn as ONE mesh. Each part is a run
// of the mesh's vertices that is moved on the CPU when the part moves, so a bench with a dozen things to pick
// up still costs one draw call. Parts are small (a few hundred vertices each).
import * as THREE from 'three';

export type Piece = [THREE.BufferGeometry, THREE.ColorRepresentation];

export class Loose {
  readonly mesh: THREE.Mesh;
  private readonly from: number[] = [];
  private readonly base: Float32Array;
  private readonly baseN: Float32Array;
  private readonly last: Float32Array;
  private readonly pos: THREE.BufferAttribute;
  private readonly nor: THREE.BufferAttribute;
  private readonly m = new THREE.Matrix4();
  private readonly n = new THREE.Matrix3();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly v = new THREE.Vector3();
  private readonly s = new THREE.Vector3();

  /** Each part is a list of pieces built around the part's own origin. The pieces' geometries are freed. */
  constructor(parts: Piece[][], material: THREE.Material) {
    const p: number[] = [];
    const n: number[] = [];
    const c: number[] = [];
    const colour = new THREE.Color();
    for (const part of parts) {
      this.from.push(p.length / 3);
      for (const [geo, tint] of part) {
        const g = geo.index ? geo.toNonIndexed() : geo;
        const gp = g.attributes.position;
        const gn = g.attributes.normal;
        colour.set(tint);
        for (let i = 0; i < gp.count; i++) {
          p.push(gp.getX(i), gp.getY(i), gp.getZ(i));
          n.push(gn.getX(i), gn.getY(i), gn.getZ(i));
          c.push(colour.r, colour.g, colour.b);
        }
        if (g !== geo) g.dispose();
        geo.dispose();
      }
    }
    this.from.push(p.length / 3);
    this.base = new Float32Array(p);
    this.baseN = new Float32Array(n);
    this.last = new Float32Array(parts.length * 16).fill(NaN);
    const geometry = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(p), 3);
    this.nor = new THREE.BufferAttribute(new Float32Array(n), 3);
    geometry.setAttribute('position', this.pos);
    geometry.setAttribute('normal', this.nor);
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c), 3));
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    for (let i = 0; i < parts.length; i++) this.put(i, 0, 0, 0);
  }

  /** Move part i: where its origin goes, its turn about x, y and z, and its scale. Costs nothing if it has not moved. */
  put(i: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx): void {
    const m = this.m.compose(this.v.set(x, y, z), this.q.setFromEuler(this.e.set(rx, ry, rz)), this.s.set(sx, sy, sz));
    const te = m.elements;
    let same = true;
    for (let k = 0; k < 16; k++) {
      if (this.last[i * 16 + k] !== te[k]) same = false;
      this.last[i * 16 + k] = te[k];
    }
    if (same) return;
    const nm = this.n.getNormalMatrix(m).elements;
    const P = this.pos.array as Float32Array;
    const N = this.nor.array as Float32Array;
    for (let a = this.from[i] * 3, end = this.from[i + 1] * 3; a < end; a += 3) {
      const bx = this.base[a];
      const by = this.base[a + 1];
      const bz = this.base[a + 2];
      P[a] = te[0] * bx + te[4] * by + te[8] * bz + te[12];
      P[a + 1] = te[1] * bx + te[5] * by + te[9] * bz + te[13];
      P[a + 2] = te[2] * bx + te[6] * by + te[10] * bz + te[14];
      const ax = this.baseN[a];
      const ay = this.baseN[a + 1];
      const az = this.baseN[a + 2];
      const nx = nm[0] * ax + nm[3] * ay + nm[6] * az;
      const ny = nm[1] * ax + nm[4] * ay + nm[7] * az;
      const nz = nm[2] * ax + nm[5] * ay + nm[8] * az;
      const l = Math.hypot(nx, ny, nz) || 1;
      N[a] = nx / l;
      N[a + 1] = ny / l;
      N[a + 2] = nz / l;
    }
    this.pos.needsUpdate = true;
    this.nor.needsUpdate = true;
  }

  /** Draw only the first n parts: for parts that are out of sight at first, which are then listed last. */
  first(n: number): void {
    this.mesh.geometry.setDrawRange(0, this.from[Math.min(n, this.from.length - 1)]);
  }

  /** Frees the mesh's geometry. The material belongs to whoever made it. */
  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
  }
}
