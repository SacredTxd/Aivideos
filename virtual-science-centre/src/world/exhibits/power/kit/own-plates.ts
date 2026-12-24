// Printed plates on a small texture that belongs to one exhibit.
// The power hall's shared plate texture was already nearly full with the hall's own signs and the first three
// exhibits, so the four stations along its walls each bring a texture of their own. It is used like the hall's
// plates: add each plate, then build() once and add the mesh to the exhibit's own object. It costs one draw
// call, and only while the exhibit is in view.
import * as THREE from 'three';
import { Plates } from '../../../plates';

export class OwnPlates extends Plates {
  private mesh: THREE.Mesh | null = null;

  constructor(name: string, width = 1024) {
    super(name, width, 300);
  }

  /** The plates as one mesh, to be added to the exhibit. Null if there are none. */
  override build(): THREE.Mesh | null {
    this.mesh = super.build();
    if (this.mesh) this.mesh.receiveShadow = false;
    return this.mesh;
  }

  dispose(): void {
    if (!this.mesh) return;
    this.mesh.geometry.dispose();
    const material = this.mesh.material as THREE.MeshStandardMaterial;
    material.map?.dispose();
    material.dispose();
    this.mesh = null;
  }
}
