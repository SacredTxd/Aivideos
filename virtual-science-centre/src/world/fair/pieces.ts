// The moving bits of the fair's exhibits. An exhibit's small moving parts (a lever, a pair of balls, a flag,
// the dots of a graph) are drawn as instances of one shape, so that all of them together cost one draw call.
import * as THREE from 'three';

const m = new THREE.Matrix4();
const q = new THREE.Quaternion();
const p = new THREE.Vector3();
const s = new THREE.Vector3();
const e = new THREE.Euler();
const c = new THREE.Color();

export class Pieces {
  readonly mesh: THREE.InstancedMesh;

  /**
   * `count` copies of a shape one unit across. `centre` and `radius` say where they can ever be, in the
   * exhibit's own space, so that the mesh is not drawn when the exhibit is off the screen.
   */
  constructor(geometry: THREE.BufferGeometry, material: THREE.Material, count: number, centre: [number, number, number], radius: number) {
    this.mesh = new THREE.InstancedMesh(geometry, material, count);
    // (small parts: they cast no shadow, which would cost a draw call for each exhibit near the student)
    this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(...centre), radius);
    for (let i = 0; i < count; i++) {
      this.hide(i);
      this.mesh.setColorAt(i, c.set(0xffffff));
    }
  }

  /** Put piece `i` at a place, with a size along each of its own axes and a turn about each axis. */
  set(i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, rx = 0, ry = 0, rz = 0): void {
    this.mesh.setMatrixAt(i, m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(sx, sy, sz)));
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  colour(i: number, hex: number): void {
    this.mesh.setColorAt(i, c.set(hex));
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  hide(i: number): void {
    this.mesh.setMatrixAt(i, m.makeScale(0, 0, 0));
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.dispose();
  }
}

/** A box nobody sees, for a hand to take hold of. */
export function grip(material: THREE.Material, w: number, h: number, d: number, x = 0, y = 0, z = 0): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}
