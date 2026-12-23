// The moving parts of an exhibit that nobody is using. While a station runs, each part is a mesh of its own; the rest
// of the time they are drawn together, as one mesh in one draw call. And from most of the hotel they cannot be seen at all.
import * as THREE from 'three';
import { merge } from '../../../../core/geo';
import { LOBBY, ROOMS } from '../../../hotel/layout';

export class Resting {
  private still: THREE.Mesh | null = null;

  /** The parts share one material with vertex colours, and hang under `root` (or under each other). */
  constructor(private readonly root: THREE.Object3D, private readonly parts: THREE.Mesh[], private readonly material: THREE.Material) {}

  /** Draw all the parts as one, each where it is now. */
  rest(): void {
    this.wake();
    this.root.updateWorldMatrix(true, true);
    const back = new THREE.Matrix4().copy(this.root.matrixWorld).invert();
    const m = new THREE.Matrix4();
    const list = this.parts.map((p) => {
      const g = new THREE.BufferGeometry();
      const src = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry;
      for (const name of ['position', 'normal', 'color']) g.setAttribute(name, src.attributes[name].clone());
      return g.applyMatrix4(m.multiplyMatrices(back, p.matrixWorld));
    });
    this.still = new THREE.Mesh(merge(list), this.material);
    this.still.name = 'at rest';
    this.root.add(this.still);
    for (const p of this.parts) p.visible = false;
  }

  /** Every part on its own again, so that it can be moved. */
  wake(): void {
    this.still?.removeFromParent();
    this.still?.geometry.dispose();
    this.still = null;
    for (const p of this.parts) p.visible = true;
  }
}

/** Does the line from the eye to a spot pass through an opening from `from` to `to` in a wall? `wall` and the opening are on the map. */
const through = (eye: number, at: number, eyeAlong: number, atAlong: number, wall: number, from: number, to: number): boolean => {
  const u = eyeAlong + ((atAlong - eyeAlong) * (wall - eye)) / (at - eye);
  return u > from && u < to;
};

/** Can an exhibit 3 m wide in the pantry or the laundry be seen from here? From the lobby only through their arch. */
export function seenAtTheBack(eye: THREE.Vector3, x: number, z: number): boolean {
  if (eye.x > LOBBY.maxX) return eye.z < ROOMS.service.maxZ + 0.3;
  const a = LOBBY.serviceArch;
  return through(eye.x, x, eye.z, z, LOBBY.maxX, a.from - 1.7, a.to + 1.7);
}

/** The same for one in the lounge: through its arch, or through the windows of the front. */
export function seenInTheLounge(eye: THREE.Vector3, x: number, z: number): boolean {
  if (eye.z > LOBBY.maxZ) return eye.x < ROOMS.lounge.maxX + 0.3;
  if (eye.x < LOBBY.minX) return true;
  const a = LOBBY.loungeArch;
  return through(eye.z, z, eye.x, x, LOBBY.maxZ, a.from - 1.7, a.to + 1.7);
}
